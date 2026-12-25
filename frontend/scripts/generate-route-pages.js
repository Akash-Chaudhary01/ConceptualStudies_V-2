const fs = require("fs");
const http = require("http");
const path = require("path");
let puppeteer;
try {
  puppeteer = require("puppeteer");
} catch (error) {
  if (error.code !== "MODULE_NOT_FOUND") throw error;
  console.warn("Puppeteer is not installed; generating route shells only.");
}

const buildDir = path.resolve(__dirname, "..", "build");
const staticRoutes = [
  "/", "/about-mentor", "/accountancy", "/economics", "/business-studies",
  "/crash-courses", "/cuet-preparation", "/reviews", "/results", "/contact",
  "/blog", "/cities/delhi", "/cities/gurgaon", "/cities/noida",
  "/cities/mumbai", "/cities/bangalore", "/cities/hyderabad",
];

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const xmlEscape = (value) => String(value).replace(/[<>&"']/g, (char) => ({
  "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;",
}[char]));

async function fetchPublishedPosts() {
  const backend = (process.env.REACT_APP_BACKEND_URL || "https://conceptualstudies-v-2.onrender.com").replace(/\/+$/, "");
  const endpoint = `${backend}/api/blog`;
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      console.log(`Fetching published blog posts (attempt ${attempt}/3): ${endpoint}`);
      const response = await fetch(endpoint, { signal: AbortSignal.timeout(90000) });
      if (!response.ok) throw new Error(`Blog API returned HTTP ${response.status}`);
      const posts = await response.json();
      if (!Array.isArray(posts)) throw new Error("Blog API response was not a list.");
      const validPosts = posts.filter((post) =>
        post && typeof post.slug === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug)
      );
      if (validPosts.length !== posts.length) {
        throw new Error("One or more published blog posts have a missing or invalid slug.");
      }
      console.log(`Found ${validPosts.length} published blog posts.`);
      return validPosts;
    } catch (error) {
      lastError = error;
      console.warn(`Could not fetch blog posts: ${error.message}`);
      if (attempt < 3) await sleep(5000);
    }
  }
  throw new Error(`Unable to fetch published blog posts; refusing to publish incomplete SEO pages. ${lastError?.message || ""}`);
}

function addBlogPostsToSitemap(posts) {
  const sitemapPath = path.join(buildDir, "sitemap.xml");
  if (!fs.existsSync(sitemapPath)) throw new Error("Built sitemap.xml was not found.");
  let sitemap = fs.readFileSync(sitemapPath, "utf8");
  sitemap = sitemap.replace(/<url>\s*<loc>https:\/\/conceptualstudies\.in\/blog<\/loc>[\s\S]*?<\/url>/, (match) => match);
  const blogUrls = posts.map((post) => {
    const lastmod = post.updated_at || post.created_at;
    const lastmodTag = lastmod && !Number.isNaN(Date.parse(lastmod))
      ? `<lastmod>${new Date(lastmod).toISOString().slice(0, 10)}</lastmod>`
      : "";
    return `  <url><loc>https://conceptualstudies.in/blog/${xmlEscape(post.slug)}</loc>${lastmodTag}<changefreq>monthly</changefreq><priority>0.7</priority></url>`;
  }).join("\n");
  if (blogUrls) {
    sitemap = sitemap.replace("</urlset>", `${blogUrls}\n</urlset>`);
  }
  fs.writeFileSync(sitemapPath, sitemap);
  console.log(`Added ${posts.length} individual blog URLs to sitemap.xml.`);
}

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((request, response) => {
      const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
      const requested = path.resolve(buildDir, "." + pathname);
      if (!requested.startsWith(buildDir)) {
        response.writeHead(403).end("Forbidden");
        return;
      }

      let filePath = requested;
      try {
        if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
          filePath = path.join(filePath, "index.html");
        }
        if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
          filePath = path.join(buildDir, "index.html");
        }
        response.writeHead(200, {
          "Content-Type": mimeTypes[path.extname(filePath)] || "application/octet-stream",
        });
        fs.createReadStream(filePath).pipe(response);
      } catch (error) {
        response.writeHead(500).end(error.message);
      }
    });
    server.listen(0, "127.0.0.1", () => {
      resolve({ server, port: server.address().port });
    });
  });
}

async function main() {
  const rootIndex = path.join(buildDir, "index.html");
  if (!fs.existsSync(rootIndex)) {
    throw new Error(`CRA build output not found: ${rootIndex}`);
  }

  // Use the live public API as the source of truth: only published posts are
  // turned into static routes and sitemap entries.
  const posts = await fetchPublishedPosts();
  const routes = [
    ...staticRoutes,
    ...posts.map((post) => `/blog/${post.slug}`),
  ];
  addBlogPostsToSitemap(posts);

  if (!puppeteer) {
    const html = fs.readFileSync(rootIndex, "utf8");
    for (const route of routes.filter((item) => item !== "/")) {
      const outputPath = path.join(buildDir, route.slice(1), "index.html");
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.writeFileSync(outputPath, html);
    }
    console.log("Generated route entry points without prerendering.");
    return;
  }

  const { server, port } = await startServer();
  let browser;
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    const page = await browser.newPage();
    page.setDefaultNavigationTimeout(60000);

    // Use the public API data fetched at build time. This avoids browser CORS
    // differences between localhost prerendering and the live website origin.
    await page.setRequestInterception(true);
    page.on("request", async (request) => {
      const requestUrl = new URL(request.url());
      const apiOrigin = (process.env.REACT_APP_BACKEND_URL || "https://conceptualstudies-v-2.onrender.com").replace(/\\/+$/, "");
      if (requestUrl.origin === new URL(apiOrigin).origin && requestUrl.pathname.startsWith("/api/blog")) {
        const origin = request.headers().origin || `http://127.0.0.1:${port}`;
        let payload;
        if (requestUrl.pathname === "/api/blog") {
          payload = posts;
        } else {
          const slug = decodeURIComponent(requestUrl.pathname.slice("/api/blog/".length));
          payload = posts.find((item) => item.slug === slug) || { detail: "Blog post not found" };
        }
        await request.respond({
          status: payload && payload.detail ? 404 : 200,
          contentType: "application/json",
          headers: {
            "access-control-allow-origin": origin,
            "access-control-allow-credentials": "true",
            "access-control-allow-methods": "GET, OPTIONS",
            "access-control-allow-headers": "content-type",
            vary: "Origin",
          },
          body: JSON.stringify(payload),
        });
        return;
      }
      await request.continue();
    });

    for (const route of routes) {
      const url = `http://127.0.0.1:${port}${route}`;
      await page.goto(url, { waitUntil: "networkidle2", timeout: 60000 }).catch(async () => {
        console.warn(`Navigation timed out for ${route}; waiting for route-specific content.`);
      });

      await page.waitForSelector("#root");
      if (route === "/blog") {
        await page.waitForFunction(() =>
          document.querySelector('[data-testid="blog-empty-state"]') ||
          document.querySelectorAll('[data-testid^="blog-card-"]').length > 0,
        { timeout: 60000 });
      } else if (route.startsWith("/blog/")) {
        await page.waitForFunction(() => {
          const content = document.querySelector('[data-testid="blog-post-content"]');
          const heading = document.querySelector('[data-testid="blog-post"] h1');
          return content && content.innerText.trim().length > 100 && heading && heading.innerText.trim().length > 5;
        }, { timeout: 60000 });
        await page.waitForFunction(() => {
          const canonical = document.querySelector('link[rel="canonical"]');
          return canonical && canonical.href.includes("/blog/");
        }, { timeout: 15000 });
      } else {
        await page.waitForFunction(() => {
          const root = document.getElementById("root");
          return root && root.innerText.trim().length > 80;
        }, { timeout: 15000 }).catch(() => {
          console.warn(`Rendered content check timed out for ${route}; saving available page output.`);
        });
      }

      const html = await page.content();
      const outputPath = route === "/"
        ? rootIndex
        : path.join(buildDir, route.slice(1), "index.html");
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.writeFileSync(outputPath, html);
      console.log(`Prerendered ${route} -> ${path.relative(buildDir, outputPath)}`);
    }
  } finally {
    if (browser) await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((error) => {
  console.error("Prerendering failed:", error);
  process.exit(1);
});

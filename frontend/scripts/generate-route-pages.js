const fs = require("fs");
const http = require("http");
const path = require("path");
const puppeteer = require("puppeteer");

const buildDir = path.resolve(__dirname, "..", "build");
const rootIndex = path.join(buildDir, "index.html");
const appShell = fs.existsSync(rootIndex) ? fs.readFileSync(rootIndex, "utf8") : "";
const siteUrl = (process.env.REACT_APP_SITE_URL || "https://conceptualstudies.in").replace(/\/$/, "");
const port = Number(process.env.PRERENDER_PORT || 4179);

const staticRoutes = [
  "/", "/about-mentor", "/accountancy", "/economics", "/business-studies",
  "/crash-courses", "/cuet-preparation", "/results", "/contact",
  "/cities/delhi", "/cities/gurgaon", "/cities/noida",
  "/cities/mumbai", "/cities/bangalore", "/cities/hyderabad"
];

// API-backed routes keep direct-entry shells until their data can be safely hydrated.
const entryOnlyRoutes = ["/blog", "/reviews"];

function routeFile(route) {
  const clean = route.replace(/^\/+|\/+$/g, "");
  return clean ? path.join(buildDir, clean, "index.html") : rootIndex;
}

function ensureRouteShell(route) {
  const file = routeFile(route);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (!fs.existsSync(file)) fs.writeFileSync(file, appShell, "utf8");
}

function mimeType(file) {
  const ext = path.extname(file).toLowerCase();
  return ({
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".xml": "application/xml; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".woff": "font/woff",
    ".woff2": "font/woff2"
  })[ext] || "application/octet-stream";
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      let pathname;
      try { pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname); }
      catch { res.writeHead(400).end("Bad request"); return; }

      const safePath = path.resolve(buildDir, "." + pathname);
      if (safePath !== buildDir && !safePath.startsWith(buildDir + path.sep)) {
        res.writeHead(403).end("Forbidden"); return;
      }

      let file = safePath;
      try {
        if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
        if (!fs.existsSync(file) || !fs.statSync(file).isFile()) file = rootIndex;
      } catch { file = rootIndex; }

      res.writeHead(200, { "Content-Type": mimeType(file), "Cache-Control": "no-store" });
      fs.createReadStream(file).pipe(res);
    });
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}

function escapeXml(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

async function main() {
  if (!fs.existsSync(rootIndex)) throw new Error(`CRA build output not found: ${rootIndex}`);
  [...staticRoutes, ...entryOnlyRoutes].forEach(ensureRouteShell);

  const server = await startStaticServer();
  let browser;
  try {
    browser = await puppeteer.launch({ headless: true, args: ["--no-sandbox", "--disable-setuid-sandbox"] });
    const page = await browser.newPage();
    const browserDiagnostics = { pageErrors: [], consoleErrors: [], failedRequests: [], badResponses: [] };
    page.on("pageerror", error => browserDiagnostics.pageErrors.push(error.message));
    page.on("console", message => {
      if (message.type() === "error") browserDiagnostics.consoleErrors.push(message.text());
    });
    page.on("requestfailed", request => browserDiagnostics.failedRequests.push({
      url: request.url(), error: request.failure()?.errorText || "unknown"
    }));
    page.on("response", response => {
      if (response.status() >= 400) browserDiagnostics.badResponses.push({
        url: response.url(), status: response.status()
      });
    });
    // Keep browser networking enabled: the built app may load assets from its configured public origin.
    page.setDefaultNavigationTimeout(45000);
    page.setDefaultTimeout(30000);
    await page.setViewport({ width: 1365, height: 900 });

    const routes = [...staticRoutes];
    const prerendered = new Set();

    async function renderRoute(route, isBlogPost = false) {
      if (prerendered.has(route)) return;
      ensureRouteShell(route);
      const response = await page.goto(`http://127.0.0.1:${port}${route}`, { waitUntil: "domcontentloaded" });
      if (response && response.status() >= 400) throw new Error(`Route ${route} returned HTTP ${response.status()}`);

      // Wait for the React app to mount and expose page content. Some routes render
      // their semantic main wrapper after client-side route initialization.
      await page.waitForSelector("#root", { timeout: 15000 });
      await page.waitForFunction(() => {
        const root = document.querySelector("#root");
        return root && root.querySelector("h1") && root.innerText.trim().length > 40;
      }, { timeout: 45000 }).catch(async error => {
        const pageState = await page.evaluate(() => ({
          url: location.href,
          title: document.title,
          rootHtml: document.querySelector("#root")?.innerHTML.slice(0, 1500) || "",
          bodyText: document.body?.innerText.slice(0, 1200) || "",
          scripts: Array.from(document.scripts).map(script => ({
            src: script.src || "[inline]", type: script.type || "classic"
          })),
          resources: performance.getEntriesByType("resource")
            .filter(entry => /\\.js(?:\\?|$)/i.test(entry.name))
            .map(entry => ({ name: entry.name, duration: Math.round(entry.duration), transferSize: entry.transferSize }))
        }));
        throw new Error(`React content did not render for ${route}: ${JSON.stringify({
          ...pageState, browserDiagnostics
        })}; ${error.message}`);
      });
      if (isBlogPost) {
        await page.waitForFunction(() => {
          const root = document.querySelector("#root");
          return root && !root.innerText.includes("Loading...");
        }, { timeout: 30000 }).catch(() => {});
      }
      await new Promise(resolve => setTimeout(resolve, 900));

      const html = await page.content();
      const title = await page.title();
      if (!title || title.includes("Strong Concepts. Confident Results") && route !== "/") {
        throw new Error(`Page-specific title was not rendered for ${route}: ${title}`);
      }
      fs.writeFileSync(routeFile(route), html, "utf8");
      prerendered.add(route);
      console.log(`Prerendered ${route} — ${title}`);
    }

    for (const route of staticRoutes) await renderRoute(route);

    // Blog and reviews use API-backed state; keep their entry shells until data hydration is implemented.
    const allRoutes = [...staticRoutes, ...entryOnlyRoutes];

    const today = new Date().toISOString().slice(0, 10);
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...allRoutes.map(route => {
        const priority = route === "/" ? "1.0" : route.startsWith("/cities/") ? "0.7" : route.startsWith("/blog/") ? "0.6" : "0.8";
        const frequency = route === "/" || route === "/blog" ? "weekly" : "monthly";
        return `  <url><loc>${escapeXml(siteUrl + route)}</loc><lastmod>${today}</lastmod><changefreq>${frequency}</changefreq><priority>${priority}</priority></url>`;
      }),
      '</urlset>',
      ''
    ].join("\n");
    fs.writeFileSync(path.join(buildDir, "sitemap.xml"), xml, "utf8");

    // Fail the build if key routes were not emitted as real, content-bearing HTML.
    for (const route of ["/", "/accountancy", "/economics", "/business-studies", "/cities/delhi", "/cities/gurgaon"]) {
      const html = fs.readFileSync(routeFile(route), "utf8");
      if (!html.includes("<h1")) {
        throw new Error(`Prerender verification failed for ${route}`);
      }
    }

    console.log(`Prerender complete: ${prerendered.size} routes. Sitemap contains ${allRoutes.length} URLs.`);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

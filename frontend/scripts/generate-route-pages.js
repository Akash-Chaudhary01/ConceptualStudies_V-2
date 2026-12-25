const fs = require("fs");
const http = require("http");
const path = require("path");
let puppeteer;
try {
  puppeteer = require("puppeteer");
} catch (error) {
  if (error.code !== "MODULE_NOT_FOUND") throw error;
  console.warn("Puppeteer is not installed in this validation environment; generating route shells only.");
}

const buildDir = path.resolve(__dirname, "..", "build");
const routes = [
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
    page.setDefaultNavigationTimeout(45000);

    for (const route of routes) {
      const url = `http://127.0.0.1:${port}${route}`;
      await page.goto(url, { waitUntil: "networkidle2", timeout: 45000 }).catch(async () => {
        console.warn(`Navigation timed out for ${route}; capturing rendered content after a short wait.`);
        await page.waitForTimeout(2000);
      });

      await page.waitForSelector("#root");
      await page.waitForFunction(() => {
        const root = document.getElementById("root");
        return root && root.innerText.trim().length > 80;
      }, { timeout: 15000 }).catch(() => {
        console.warn(`Rendered content check timed out for ${route}; saving available page output.`);
      });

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

const fs = require("fs");
const path = require("path");

// GitHub Pages serves real files before falling back to 404.html.
// Create an index.html entry point for every known public React route so
// direct visits and crawler requests receive HTTP 200 instead of a 404.
const buildDir = path.resolve(__dirname, "..", "build");

const routes = [
  "about-mentor",
  "accountancy",
  "economics",
  "business-studies",
  "crash-courses",
  "cuet-preparation",
  "reviews",
  "results",
  "contact",
  "blog",
  "cities/delhi",
  "cities/gurgaon",
  "cities/noida",
  "cities/mumbai",
  "cities/bangalore",
  "cities/hyderabad",
];

const rootIndex = path.join(buildDir, "index.html");
if (!fs.existsSync(rootIndex)) {
  throw new Error(`CRA build output not found: ${rootIndex}`);
}

const html = fs.readFileSync(rootIndex, "utf8");

for (const route of routes) {
  const routeDir = path.join(buildDir, route);
  fs.mkdirSync(routeDir, { recursive: true });
  fs.writeFileSync(path.join(routeDir, "index.html"), html);
}

console.log(`Generated ${routes.length} route entry points for GitHub Pages.`);

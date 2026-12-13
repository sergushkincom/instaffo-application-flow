import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";

const port = Number(process.argv[2] || process.env.PORT || 3000);
const root = resolve(process.argv[3] || "out");
const rootWithSep = root.endsWith(sep) ? root : root + sep;

const types = {
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
};

if (!existsSync(root)) {
  console.error(`missing static output: ${root}`);
  process.exit(1);
}

function fileFor(urlPath) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(urlPath, "http://127.0.0.1").pathname);
  } catch {
    return null;
  }
  const relative = normalize(pathname.replace(/^\/+/, ""));
  if (relative === ".." || relative.startsWith(`..${sep}`)) return null;
  const full = join(root, relative);
  if (full !== root && !full.startsWith(rootWithSep)) return null;

  if (existsSync(full) && statSync(full).isDirectory()) {
    const index = join(full, "index.html");
    return existsSync(index) ? index : null;
  }
  if (existsSync(full) && statSync(full).isFile()) return full;
  if (!extname(full)) {
    const html = `${full}.html`;
    if (existsSync(html)) return html;
  }
  return null;
}

const server = createServer((req, res) => {
  const path = fileFor(req.url || "/");
  if (!path) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("not found");
    return;
  }
  res.writeHead(200, { "content-type": types[extname(path)] || "application/octet-stream" });
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  createReadStream(path).pipe(res);
});

server.on("error", (error) => {
  console.error(error.message);
  process.exit(1);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`http://127.0.0.1:${port}`);
});

/* Minimal static server for previewing dist/ with clean URLs.  node serve.js [port] */
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "dist");
let PORT = Number(process.argv[2]) || 8080;
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml",
  ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain", ".json": "application/json" };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  let file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    if (!p.endsWith("/")) { res.writeHead(301, { Location: p + "/" }); return res.end(); }
    file = path.join(file, "index.html");
  }
  if (!fs.existsSync(file)) {
    res.writeHead(404, { "Content-Type": TYPES[".html"] });
    return fs.createReadStream(path.join(ROOT, "404.html")).pipe(res);
  }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});

// If the port is taken (e.g. another preview is already running), try the next one.
server.on("error", err => {
  if (err.code === "EADDRINUSE" && PORT < 8100) {
    console.log(`Port ${PORT} is busy, trying ${PORT + 1}...`);
    server.listen(++PORT);
  } else {
    console.error(err.message);
    process.exit(1);
  }
});
server.on("listening", () => console.log(`Affisys preview: http://localhost:${PORT}/  (Ctrl+C to stop)`));
server.listen(PORT);

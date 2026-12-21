// Minimal zero-dependency static server for local development and Paseo service scripts.
// Listens on Paseo's assigned port (PASEO_PORT) when launched from a workspace service,
// otherwise falls back to PORT or 4173 on localhost.
import http from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HOST = process.env.HOST || "127.0.0.1";
const PORT = Number(process.env.PASEO_PORT || process.env.PORT || 4173);

const CONTENT_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json; charset=utf-8",
};

function sendText(res, status, body) {
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    sendText(res, 405, "Method Not Allowed");
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  } catch {
    sendText(res, 400, "Bad Request");
    return;
  }

  const relative = pathname.endsWith("/") ? `${pathname}index.html` : pathname;
  const filePath = path.resolve(ROOT, `.${relative}`);
  if (filePath !== ROOT && !filePath.startsWith(`${ROOT}${path.sep}`)) {
    sendText(res, 403, "Forbidden");
    return;
  }

  let target = filePath;
  try {
    let info = await stat(target);
    if (info.isDirectory()) {
      target = path.join(target, "index.html");
      info = await stat(target);
    }
    if (!info.isFile()) throw new Error("not a file");

    res.writeHead(200, {
      "Content-Type": CONTENT_TYPES[path.extname(target).toLowerCase()] || "application/octet-stream",
      "Content-Length": info.size,
      "Cache-Control": "no-store",
    });
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    createReadStream(target)
      .on("error", () => res.destroy())
      .pipe(res);
  } catch {
    sendText(res, 404, "Not Found");
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Agent Planner dev server: http://${HOST === "0.0.0.0" ? "localhost" : HOST}:${PORT}/`);
});

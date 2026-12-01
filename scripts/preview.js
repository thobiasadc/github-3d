import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { exec } from "node:child_process";

const PORT = 3000;
const ROOT = process.cwd();
const EP = process.argv[2] || "ep01";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".png": "image/png"
};

const server = http.createServer((req, res) => {
  const urlLimpa = (req.url || "/").split("?")[0];
  let rel = urlLimpa === "/" ? "/engine/palco.html" : urlLimpa;
  const filePath = path.join(ROOT, rel);

  if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, () => {
  const url = `http://localhost:${PORT}/?ep=${EP}`;
  console.log(`Preview rodando em: ${url}`);
  const cmd = process.platform === "win32" ? `start "" "${url}"` : `xdg-open "${url}"`;
  exec(cmd);
});
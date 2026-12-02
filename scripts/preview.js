import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { exec } from "node:child_process";

const PORT = 3000;
const ROOT = process.cwd();
const arg = process.argv[2] || "acude_pt1";
const ehEstudio = arg === "--estudio" || arg === "estudio";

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

  // __SERVE_ASSETS_AUDIO__: garante entrega direta de /assets/ (wav, mp3, glb, etc.)
  const urlLimpa = decodeURIComponent((req.url || "/").split("?")[0]);
  if (urlLimpa.startsWith("/assets/")) {
    const arqAsset = path.join(process.cwd(), urlLimpa.replace(/^\//, ""));
    if (fs.existsSync(arqAsset) && fs.statSync(arqAsset).isFile()) {
      const ext = path.extname(arqAsset).toLowerCase();
      const mimes = {
        ".wav": "audio/wav",
        ".mp3": "audio/mpeg",
        ".ogg": "audio/ogg",
        ".glb": "model/gltf-binary",
        ".json": "application/json",
        ".png": "image/png",
        ".jpg": "image/jpeg"
      };
      res.writeHead(200, {
        "Content-Type": mimes[ext] || "application/octet-stream",
        "Accept-Ranges": "bytes",
        "Cache-Control": "no-cache"
      });
      fs.createReadStream(arqAsset).pipe(res);
      return;
    }
  }

  const urlLimpa = (req.url || "/").split("?")[0];
  let rel = urlLimpa === "/" ? (ehEstudio ? "/engine/estudio.html" : "/engine/palco.html") : urlLimpa;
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
  const url = ehEstudio ? `http://localhost:${PORT}/engine/estudio.html` : `http://localhost:${PORT}/?ep=${arg}`;
  console.log(`Servidor rodando em: ${url}`);
  const cmd = process.platform === "win32" ? `start "" "${url}"` : `xdg-open "${url}"`;
  exec(cmd);
});

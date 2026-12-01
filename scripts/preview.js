import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { exec } from "node:child_process";

const episodio = process.argv[2] || "ep01";
const raiz = process.cwd();
const porta = 3000;

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8"
};

const server = http.createServer((req, res) => {
  const urlLimpa = (req.url || "/").split("?")[0];
  const filePath = path.join(raiz, urlLimpa === "/" ? "engine/palco.html" : urlLimpa);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { "Content-Type": mimeTypes[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(porta, "127.0.0.1", () => {
  const url = `http://localhost:${porta}/?ep=${episodio}`;
  console.log(`Preview 3D rodando em: ${url}`);
  console.log("Pressione Ctrl+C no terminal para encerrar.");
  exec(`start "" "${url}"`);
});
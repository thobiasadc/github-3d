const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");

(async () => {
  const mime = {
    ".html": "text/html",
    ".js": "application/javascript",
    ".json": "application/json",
    ".glb": "model/gltf-binary"
  };

  const srv = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(req.url.split("?")[0]);
    const filePath = path.join(process.cwd(), urlPath === "/" ? "engine/estudio.html" : urlPath);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      res.writeHead(200, { "Content-Type": mime[path.extname(filePath)] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    } else {
      res.writeHead(404);
      res.end("Not found");
    }
  });

  await new Promise((r) => srv.listen(0, r));
  const port = srv.address().port;

  const browser = await chromium.launch({
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl"]
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 } });
  await page.goto(`http://localhost:${port}/engine/estudio.html`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.__ESTUDIO_PRONTO__ === true, { timeout: 20000 });

  fs.mkdirSync("out", { recursive: true });

  const tomadas = [
    { arquivo: "out/estudio-todos-frente.jpg", cfg: { foco: "todos", cam: "corpo", pose: "parado", rotacao: 0.0, tempo: 0.2 } },
    { arquivo: "out/estudio-todos-acao.jpg", cfg: { foco: "todos", cam: "corpo", pose: "agachada", rotacao: 0.35, tempo: 0.5 } },
    { arquivo: "out/estudio-close-protag.jpg", cfg: { foco: "protag", cam: "close", pose: "parado", rotacao: 0.0, tempo: 0.2 } },
    { arquivo: "out/estudio-close-mulher.jpg", cfg: { foco: "mulher", cam: "close", pose: "parado", rotacao: 0.0, tempo: 0.2 } },
    { arquivo: "out/estudio-close-criatura.jpg", cfg: { foco: "criatura", cam: "close", pose: "parado", rotacao: 0.0, tempo: 0.2 } }
  ];

  for (const t of tomadas) {
    const dataUrl = await page.evaluate((cfg) => window.renderizarEstudio(cfg), t.cfg);
    const base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, "");
    fs.writeFileSync(t.arquivo, Buffer.from(base64, "base64"));
    console.log("Gerado:", t.arquivo);
  }

  await browser.close();
  srv.close();
})();
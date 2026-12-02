import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import puppeteer from "puppeteer";

const episodio = process.argv[2] || "acude_pt1";
const raiz = process.cwd();
const caminhoRoteiro = path.join(raiz, "roteiros", `${episodio}.json`);

if (!fs.existsSync(caminhoRoteiro)) {
  throw new Error(`Roteiro nao encontrado: ${caminhoRoteiro}`);
}

const roteiro = JSON.parse(fs.readFileSync(caminhoRoteiro, "utf8"));
const tmpDir = path.join(raiz, "out", `tmp_folha_${episodio}`);
fs.mkdirSync(tmpDir, { recursive: true });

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

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();

const browser = await puppeteer.launch({
  headless: "new",
  args: [
    "--no-sandbox",
    "--disable-setuid-sandbox",
    "--disable-dev-shm-usage",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-webgl",
    "--ignore-gpu-blocklist"
  ]
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 540, height: 960, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:${port}/engine/palco.html`, { waitUntil: "networkidle0" });
  await page.waitForFunction(() => window.motorPronto === true);
  await page.evaluate(async (dados) => await window.carregarRoteiro(dados), roteiro);

  let indice = 1;
  for (const cena of roteiro.cenas) {
    const dur = cena.fim - cena.inicio;
    const pontos = [
      cena.inicio + dur * 0.15,
      cena.inicio + dur * 0.5,
      cena.inicio + dur * 0.85
    ];

    for (const tempo of pontos) {
      await page.evaluate(async (t) => await window.renderizarInstante(t), tempo);
      const nomeFrame = `frame_${String(indice).padStart(3, "0")}.png`;
      await page.screenshot({ path: path.join(tmpDir, nomeFrame) });
      indice++;
    }
  }

  const saidaFolha = path.join(raiz, "out", `${episodio}-folha.png`);
  execFileSync("ffmpeg", [
    "-y",
    "-i", path.join(tmpDir, "frame_%03d.png"),
    "-vf", `tile=3x${roteiro.cenas.length}`,
    saidaFolha
  ], { stdio: "inherit" });

  console.log(`Folha de contato gerada com sucesso: ${saidaFolha}`);
} finally {
  await browser.close();
  server.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
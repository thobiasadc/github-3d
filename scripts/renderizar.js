import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import puppeteer from "puppeteer";

const episodio = process.argv[2] || "ep01";
const raiz = process.cwd();
const caminhoRoteiro = path.join(raiz, "roteiros", `${episodio}.json`);

if (!fs.existsSync(caminhoRoteiro)) {
  throw new Error(`Roteiro nao encontrado: ${caminhoRoteiro}`);
}

const roteiro = JSON.parse(fs.readFileSync(caminhoRoteiro, "utf8"));
const fps = roteiro.fps || 30;
const totalFrames = Math.ceil(roteiro.duracaoTotal * fps);
const tmpDir = path.join(raiz, "out", `tmp_render_${episodio}`);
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
  await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:${port}/engine/palco.html`, { waitUntil: "networkidle0" });
  await page.waitForFunction(() => window.motorPronto === true);
  await page.evaluate((dados) => window.carregarRoteiro(dados), roteiro);

  for (let f = 0; f < totalFrames; f++) {
    const tempo = f / fps;
    await page.evaluate((t) => window.renderizarInstante(t), tempo);
    const nomeFrame = `frame_${String(f).padStart(5, "0")}.png`;
    await page.screenshot({ path: path.join(tmpDir, nomeFrame) });
  }

  const saidaMp4 = path.join(raiz, "out", `${episodio}.mp4`);
  const audioMp3 = path.join(raiz, "audio", `${episodio}.mp3`);
  const audioWav = path.join(raiz, "audio", `${episodio}.wav`);
  const audioEncontrado = fs.existsSync(audioMp3) ? audioMp3 : (fs.existsSync(audioWav) ? audioWav : null);

  const argsFfmpeg = [
    "-y",
    "-framerate", String(fps),
    "-i", path.join(tmpDir, "frame_%05d.png")
  ];

  if (audioEncontrado) {
    argsFfmpeg.push("-i", audioEncontrado, "-c:a", "aac", "-shortest");
  }

  argsFfmpeg.push("-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", saidaMp4);
  execFileSync("ffmpeg", argsFfmpeg, { stdio: "inherit" });

  console.log(`Video renderizado com sucesso: ${saidaMp4}`);
} finally {
  await browser.close();
  server.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
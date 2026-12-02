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

const roteiro = JSON.parse(fs.readFileSync(caminhoRoteiro, "utf8").replace(/^\uFEFF/, ""));
const fps = roteiro.fps || 30;
const duracaoTotal = Number(roteiro.duracao || roteiro.duracaoTotal || 78);
const totalFrames = Math.ceil(duracaoTotal * fps);

const tmpDir = path.join(raiz, "out", `tmp_render_${episodio}`);
fs.rmSync(tmpDir, { recursive: true, force: true });
fs.mkdirSync(tmpDir, { recursive: true });

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".png": "image/png",
  ".jpg": "image/jpeg"
};

const server = http.createServer((req, res) => {
  const urlLimpa = decodeURIComponent((req.url || "/").split("?")[0]);
  const filePath = path.join(raiz, urlLimpa === "/" ? "engine/palco.html" : urlLimpa.replace(/^\//, ""));
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "Content-Type": mimeTypes[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();

console.log(`Iniciando renderizacao de ${episodio} (${duracaoTotal}s @ ${fps}fps = ${totalFrames} frames)...`);

const browser = await puppeteer.launch({
  headless: "new",
  args: [
    "--no-sandbox",
    "--disable-setuid-sandbox",
    "--disable-dev-shm-usage",
    "--ignore-gpu-blocklist", "--enable-gpu-rasterization",
    "--enable-webgl",
    "--ignore-gpu-blocklist"
  ]
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  await page.setRequestInterception(true);
  page.on("request", (req) => {
    if (/\.(wav|mp3|ogg|m4a)(\?|$)/i.test(req.url())) {
      req.abort();
    } else {
      req.continue();
    }
  });
  await page.goto(`http://127.0.0.1:${port}/engine/palco.html?ep=${episodio}&render=1`, {
    waitUntil: "domcontentloaded",
    timeout: 0
  });
  await page.waitForFunction(() => window.motorPronto === true);
  await page.evaluate(async (dados) => await window.carregarRoteiro(dados), { ...roteiro, duracaoTotal });

  for (let f = 0; f < totalFrames; f++) {
    const tempo = f / fps;
    await page.evaluate(async (t) => await window.renderizarInstante(t), tempo);
    const nomeFrame = `frame_${String(f).padStart(5, "0")}.jpg`;
    await page.screenshot({ path: path.join(tmpDir, nomeFrame), type: "jpeg", quality: 95 });
    if (f % 30 === 0 || f === totalFrames - 1) {
      const pct = Math.round(((f + 1) / totalFrames) * 100);
      console.log(`Renderizando frames: ${pct}% (${f + 1}/${totalFrames})`);
    }
  }

  const saidaMp4 = path.join(raiz, "out", `${episodio}.mp4`);
  const argsFfmpeg = [
    "-y",
    "-framerate", String(fps),
    "-i", path.join(tmpDir, "frame_%05d.jpg")
  ];

  const filtros = [];
  const canaisMix = [];
  let inputIdx = 1;

  const narracaoPath = roteiro.narracao ? path.join(raiz, roteiro.narracao.replace(/^\//, "")) : null;
  if (narracaoPath && fs.existsSync(narracaoPath)) {
    argsFfmpeg.push("-i", narracaoPath);
    filtros.push(`[${inputIdx}:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=1.18[narr]`);
    canaisMix.push("[narr]");
    inputIdx++;
  }

  const sfxPath = roteiro.sfx ? path.join(raiz, roteiro.sfx.replace(/^\//, "")) : null;
  if (sfxPath && fs.existsSync(sfxPath)) {
    argsFfmpeg.push("-i", sfxPath);
    filtros.push(`[${inputIdx}:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=1.0[cama]`);
    canaisMix.push("[cama]");
    inputIdx++;
  }

  if (canaisMix.length > 0) {
    filtros.push(`${canaisMix.join("")}amix=inputs=${canaisMix.length}:duration=longest:normalize=0,apad,atrim=0:${duracaoTotal}[aout]`);
    argsFfmpeg.push(
      "-filter_complex", filtros.join(";"),
      "-map", "0:v",
      "-map", "[aout]",
      "-c:v", "libx264",
      "-preset", "medium",
      "-crf", "18",
      "-pix_fmt", "yuv420p",
      "-c:a", "aac",
      "-b:a", "192k",
      "-movflags", "+faststart",
      saidaMp4
    );
  } else {
    argsFfmpeg.push("-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", saidaMp4);
  }

  console.log("Codificando MP4 final com FFmpeg...");
  execFileSync("ffmpeg", argsFfmpeg, { stdio: "inherit" });
  execFileSync("node", [path.join(raiz, "scripts", "queimar-legenda.js"), episodio], { stdio: "inherit" });
  console.log(`\nVIDEO PRONTO PARA POSTAR: ${saidaMp4}`);
} finally {
  await browser.close();
  server.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
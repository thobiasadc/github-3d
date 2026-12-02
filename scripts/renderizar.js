import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import puppeteer from "puppeteer";
import { garantirSonsBase } from "./gerar-sfx-base.js";

const episodio = process.argv[2] || "ep01";
const raiz = process.cwd();
const caminhoRoteiro = path.join(raiz, "roteiros", `${episodio}.json`);

if (!fs.existsSync(caminhoRoteiro)) {
  throw new Error(`Roteiro nao encontrado: ${caminhoRoteiro}`);
}

garantirSonsBase(raiz);

const roteiro = JSON.parse(fs.readFileSync(caminhoRoteiro, "utf8"));
const fps = roteiro.fps || 30;

let duracaoTotal = roteiro.duracaoTotal || 12;
const caminhoTimestamps = path.join(raiz, "audio", `${episodio}.timestamps.json`);
if (fs.existsSync(caminhoTimestamps)) {
  const ts = JSON.parse(fs.readFileSync(caminhoTimestamps, "utf8"));
  if (Array.isArray(ts) && ts.length > 0) {
    const ultimoFim = ts[ts.length - 1].end || ts[ts.length - 1].fim;
    if (ultimoFim && ultimoFim > duracaoTotal) {
      duracaoTotal = Math.ceil(ultimoFim + 0.8);
    }
  }
}

const totalFrames = Math.ceil(duracaoTotal * fps);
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
  await page.evaluate(async (dados) => await window.carregarRoteiro(dados), { ...roteiro, duracaoTotal });

  for (let f = 0; f < totalFrames; f++) {
    const tempo = f / fps;
    await page.evaluate(async (t) => await window.renderizarInstante(t), tempo);
    const nomeFrame = `frame_${String(f).padStart(5, "0")}.png`;
    await page.screenshot({ path: path.join(tmpDir, nomeFrame) });
  }

  const saidaMp4 = path.join(raiz, "out", `${episodio}.mp4`);
  const argsFfmpeg = [
    "-y",
    "-framerate", String(fps),
    "-i", path.join(tmpDir, "frame_%05d.png")
  ];

  const filtros = [];
  const canaisMix = [];
  let inputIdx = 1;

  const audioMp3 = path.join(raiz, "audio", `${episodio}.mp3`);
  const audioWav = path.join(raiz, "audio", `${episodio}.wav`);
  const narracaoRoteiro = roteiro.narracao ? path.join(raiz, roteiro.narracao.replace(/^\//, "")) : null;
  const narracao = (narracaoRoteiro && fs.existsSync(narracaoRoteiro)) ? narracaoRoteiro : (fs.existsSync(audioMp3) ? audioMp3 : (fs.existsSync(audioWav) ? audioWav : null));

  if (narracao) {
    argsFfmpeg.push("-i", narracao);
    filtros.push(`[${inputIdx}:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=1.15,asplit=2[narr][narr_sc]`);
    canaisMix.push("[narr]");
    inputIdx++;
  }

  const nomeTrilha = roteiro.trilha || "trilha.mp3";
  const sfxRoteiro = roteiro.sfx ? path.join(raiz, roteiro.sfx.replace(/^\//, "")) : null;
  const caminhoTrilha = (sfxRoteiro && fs.existsSync(sfxRoteiro)) ? sfxRoteiro : path.join(raiz, "audio", nomeTrilha);
  if (fs.existsSync(caminhoTrilha)) {
    argsFfmpeg.push("-stream_loop", "-1", "-i", caminhoTrilha);
    const fadeInicio = Math.max(0, duracaoTotal - 1.5).toFixed(2);
    if (narracao) {
      filtros.push(`[${inputIdx}:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=0.32,afade=t=out:st=${fadeInicio}:d=1.5[trilha_raw]`);
      filtros.push(`[trilha_raw][narr_sc]sidechaincompress=threshold=0.03:ratio=6:attack=40:release=350[trilha]`);
    } else {
      filtros.push(`[${inputIdx}:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=0.38,afade=t=out:st=${fadeInicio}:d=1.5[trilha]`);
    }
    canaisMix.push("[trilha]");
    inputIdx++;
  }

  // Coleta gatilhos manuais de SFX das cenas
  const listaSfx = [];
  for (const cena of (roteiro.cenas || [])) {
    for (const item of (cena.sfx || [])) {
      const arquivoSfx = path.join(raiz, "audio", "sfx", item.som);
      if (fs.existsSync(arquivoSfx)) {
        listaSfx.push({
          arquivo: arquivoSfx,
          delayMs: Math.max(0, Math.round((item.em ?? cena.inicio) * 1000)),
          volume: item.volume ?? 0.9
        });
      }
    }
  }

  // Gera automaticamente os passos sincronizados com o ciclo de caminhada
  const configPassos = roteiro.passos || {};
  if (configPassos.ativo !== false) {
    const freq = configPassos.frequencia || 6.5;
    const tInicio = configPassos.inicio ?? 0;
    const tFim = configPassos.fim ?? Math.min(duracaoTotal, (1.5 - (-15.49)) / 1.45);
    const volPasso = configPassos.volume ?? 0.42;

    for (let k = 0; ; k++) {
      const tPasso = (Math.PI / 2 + k * Math.PI) / freq;
      if (tPasso > tFim) break;
      if (tPasso < tInicio) continue;

      const cenaNoInstante = (roteiro.cenas || []).find(c => tPasso >= c.inicio && tPasso < c.fim);
      if (cenaNoInstante && cenaNoInstante.andando === false) continue;

      const arquivoPasso = path.join(raiz, "audio", "sfx", k % 2 === 0 ? "passo_terra_1.wav" : "passo_terra_2.wav");
      if (fs.existsSync(arquivoPasso)) {
        listaSfx.push({
          arquivo: arquivoPasso,
          delayMs: Math.round(tPasso * 1000),
          volume: volPasso
        });
      }
    }
  }

  listaSfx.forEach((sfx, idxSfx) => {
    argsFfmpeg.push("-i", sfx.arquivo);
    const label = `sfx_${idxSfx}`;
    filtros.push(`[${inputIdx}:a]aformat=sample_rates=44100:channel_layouts=stereo,adelay=${sfx.delayMs}|${sfx.delayMs},volume=${sfx.volume}[${label}]`);
    canaisMix.push(`[${label}]`);
    inputIdx++;
  });

  if (canaisMix.length > 0) {
    if (canaisMix.length === 1) {
      const unica = canaisMix[0].replace("[", "").replace("]", "");
      filtros.push(`[${unica}]apad,atrim=0:${duracaoTotal}[aout]`);
    } else {
      filtros.push(`${canaisMix.join("")}amix=inputs=${canaisMix.length}:duration=longest:normalize=0,apad,atrim=0:${duracaoTotal}[aout]`);
    }
    argsFfmpeg.push(
      "-filter_complex", filtros.join(";"),
      "-map", "0:v",
      "-map", "[aout]",
      "-c:v", "libx264",
      "-pix_fmt", "yuv420p",
      "-c:a", "aac",
      "-b:a", "192k",
      "-movflags", "+faststart",
      saidaMp4
    );
  } else {
    argsFfmpeg.push("-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", saidaMp4);
  }

  execFileSync("ffmpeg", argsFfmpeg, { stdio: "inherit" });
  console.log(`Video renderizado com audio mixado e passos sincronizados: ${saidaMp4}`);
} finally {
  await browser.close();
  server.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
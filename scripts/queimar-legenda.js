import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

const episodio = process.argv[2] || "acude_pt1";
const raiz = process.cwd();
const roteiroPath = path.join(raiz, "roteiros", `${episodio}.json`);
const videoIn = path.join(raiz, "out", `${episodio}.mp4`);
const videoTmp = path.join(raiz, "out", `${episodio}_sem_legenda.mp4`);
const assPath = path.join(raiz, "out", `${episodio}_dinamica.ass`);

const roteiro = JSON.parse(fs.readFileSync(roteiroPath, "utf8").replace(/^\uFEFF/, ""));
const blocos = roteiro.legendasDinamicas || [];

if (blocos.length === 0) {
  throw new Error("legendasDinamicas vazio no roteiro.");
}

function fmtAssTime(sec) {
  const s = Math.max(0, sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const seg = Math.floor(s % 60);
  const cs = Math.round((s - Math.floor(s)) * 100);
  return `${h}:${String(m).padStart(2, "0")}:${String(seg).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

// Cabecalho ASS 1080x1920 com fonte limpa original (Segoe UI Bold), texto branco (&H00FFFFFF) e destaque amarelo (&H0015CCFA = #FACC15 em BGR)
const header = `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Dinamica,Segoe UI,54,&H00FFFFFF,&H00FFFFFF,&H0005070D,&H96000000,-1,0,0,0,100,100,0.5,0,1,4.5,2.5,2,60,60,305,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

const eventos = [];

// Para cada palavra ativa dentro de cada bloco de 1 linha, gera o instante exato com a palavra falada em amarelo (#FACC15 -> &H0015CCFA&)
for (const bloco of blocos) {
  const pals = bloco.palavras || [];
  for (let i = 0; i < pals.length; i++) {
    const ini = i === 0 ? bloco.inicio : pals[i].inicio;
    const fim = i === pals.length - 1 ? bloco.fim : pals[i + 1].inicio;
    if (fim <= ini) continue;

    const linhaFormatada = pals.map((pw, idx) => {
      const txt = String(pw.palavra || "").toUpperCase();
      if (idx === i) {
        return `{\\c&H0015CCFA&}${txt}{\\c&H00FFFFFF&}`;
      }
      return txt;
    }).join(" ");

    eventos.push(`Dialogue: 0,${fmtAssTime(ini)},${fmtAssTime(fim)},Dinamica,,0,0,0,,${linhaFormatada}`);
  }
}

fs.writeFileSync(assPath, header + eventos.join("\n") + "\n", "utf8");

if (!fs.existsSync(videoIn)) {
  throw new Error(`Video nao encontrado: ${videoIn}`);
}

fs.copyFileSync(videoIn, videoTmp);

// Caminho escapado para filtro subtitles/ass do FFmpeg no Windows
const assEscapado = assPath.replace(/\\/g, "/").replace(/^([A-Za-z]):/, "$1\\:");

console.log("Gravando legenda dinamica em 1 linha no MP4 final...");
execFileSync("ffmpeg", [
  "-y",
  "-i", videoTmp,
  "-vf", `ass='${assEscapado}'`,
  "-c:v", "libx264",
  "-preset", "fast",
  "-crf", "18",
  "-pix_fmt", "yuv420p",
  "-c:a", "copy",
  "-movflags", "+faststart",
  videoIn
], { stdio: "inherit" });

fs.rmSync(videoTmp, { force: true });
console.log(`\nLEGENDA DINAMICA GRAVADA COM SUCESSO EM: ${videoIn}`);
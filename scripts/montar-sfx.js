import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

const pastaLib = path.resolve("assets/sfx_biblioteca");
const roteiroPath = path.resolve("roteiros/acude_pt1.json");
const saidaSfx = path.resolve("assets/audio/acude_pt1_sfx.wav");
const narracaoPath = path.resolve("assets/audio/narracao_pt1_acude.wav");
const EXTS = new Set([".wav", ".mp3", ".ogg", ".m4a", ".flac", ".aac"]);

const normalizar = (str) =>
  str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[_\-\.\/\\]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const mapaPastas = new Map();
const catalogo = [];

function varrer(dir) {
  if (!fs.existsSync(dir)) return;
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) {
      varrer(full);
    } else if (EXTS.has(path.extname(item.name).toLowerCase())) {
      const rel = path.relative(pastaLib, full);
      const pastaRel = path.dirname(rel) === "." ? "(raiz)" : path.dirname(rel);
      mapaPastas.set(pastaRel, (mapaPastas.get(pastaRel) || 0) + 1);
      catalogo.push({
        full,
        rel,
        nome: item.name,
        tokens: normalizar(rel)
      });
    }
  }
}

varrer(pastaLib);

console.log("=========================================================");
console.log(`RAIO-X DA BIBLIOTECA SFX: ${catalogo.length} ARQUIVOS EM ${mapaPastas.size} PASTAS`);
console.log("=========================================================");
for (const [pasta, qtd] of [...mapaPastas.entries()].sort((a, b) => b[1] - a[1])) {
  console.log(`  [${qtd.toString().padStart(4, " ")} arqs] ${pasta}`);
}

if (catalogo.length === 0) {
  console.log("\n[AVISO] Nenhum arquivo de audio encontrado dentro de assets/sfx_biblioteca/.");
  process.exit(0);
}

// Salva indice completo em JSON leve para reuso instantaneo nos proximos episodios
fs.writeFileSync(
  path.resolve("assets/catalogo-sfx.json"),
  JSON.stringify({ total: catalogo.length, pastas: Object.fromEntries(mapaPastas), arquivos: catalogo.map(c => c.rel) }, null, 2),
  "utf8"
);

function ranquearCandidatos(palavrasChave, excluir = [], limite = 3) {
  const rank = [];
  for (const arq of catalogo) {
    if (excluir.some((ex) => arq.tokens.includes(ex))) continue;
    let score = 0;
    for (const kw of palavrasChave) {
      const kNorm = normalizar(kw);
      if (arq.tokens.includes(kNorm)) {
        score += kNorm.length * 2;
        if (normalizar(arq.nome).includes(kNorm)) score += 4;
      }
    }
    if (score > 0) rank.push({ arq, score });
  }
  rank.sort((a, b) => b.score - a.score);
  return rank.slice(0, limite).map((r) => r.arq);
}

// Eventos amarrados aos timestamps exatos do Whisper (78.0s)
const eventos = [
  {
    nome: "Moto rodando na picarra",
    inicio: 0.0,
    duracao: 48.5,
    volume: 0.32,
    loop: true,
    candidatos: ranquearCandidatos(["motorcycle", "motorbike", "moto", "engine", "motor", "dirt bike", "scooter"], ["horn", "crash", "car"])
  },
  {
    nome: "Grilos da noite antes da curva do sangradouro",
    inicio: 0.0,
    duracao: 23.06,
    volume: 0.26,
    loop: true,
    candidatos: ranquearCandidatos(["cricket", "grilo", "cicada", "night", "noite", "insect", "forest night"])
  },
  {
    nome: "Vento frio e atmosfera sombria apos o ar esfriar",
    inicio: 23.06,
    duracao: 54.9,
    volume: 0.28,
    loop: true,
    candidatos: ranquearCandidatos(["wind", "vento", "dark ambient", "drone", "eerie", "atmosphere", "suspense"])
  },
  {
    nome: "Freada da moto na terra/cascalho",
    inicio: 47.4,
    duracao: 2.8,
    volume: 0.55,
    loop: false,
    candidatos: ranquearCandidatos(["skid", "brake", "freio", "gravel", "slide", "tire", "stop"])
  },
  {
    nome: "Choro feminino baixo perto da cerca",
    inicio: 33.0,
    duracao: 22.78,
    volume: 0.40,
    loop: true,
    candidatos: ranquearCandidatos(["woman cry", "female cry", "crying", "sobbing", "choro", "weep", "girl cry", "sob"], ["baby", "bebe", "laugh"])
  },
  {
    nome: "Dois passos na poeira chamando por ajuda",
    inicio: 52.2,
    duracao: 3.5,
    volume: 0.65,
    loop: false,
    candidatos: ranquearCandidatos(["footstep", "passos", "dirt", "gravel", "walking", "step"])
  },
  {
    nome: "Corte seco + impacto grave (radio fora da tomada)",
    inicio: 55.78,
    duracao: 5.5,
    volume: 0.72,
    loop: false,
    candidatos: ranquearCandidatos(["boom", "impact", "stinger", "hit", "sub", "punch", "horror"])
  },
  {
    nome: "Tensao final ao levantar e virar a cabeca para o farol",
    inicio: 68.22,
    duracao: 9.5,
    volume: 0.75,
    loop: false,
    candidatos: ranquearCandidatos(["riser", "terror", "scary", "tension", "horror", "stinger", "scream", "drone"])
  }
];

console.log("\n=========================================================");
console.log("MAPEAMENTO AUTOMATICO POR TIMESTAMP (ACUDE_PT1 - 78.0s)");
console.log("=========================================================");
for (const ev of eventos) {
  const escolhido = ev.candidatos[0];
  console.log(`\n[${ev.inicio.toFixed(2)}s -> ${(ev.inicio + ev.duracao).toFixed(2)}s] ${ev.nome}`);
  if (escolhido) {
    console.log(`  ESCOLHIDO : ${escolhido.rel}`);
    if (ev.candidatos.length > 1) {
      console.log(`  ALTERNAT. : ${ev.candidatos.slice(1).map((c) => c.rel).join(" | ")}`);
    }
  } else {
    console.log("  ESCOLHIDO : (nenhum correspondente direto)");
  }
}

const validos = eventos.filter((e) => e.candidatos.length > 0);
if (validos.length === 0) {
  console.log("\n[AVISO] Nenhum arquivo correspondeu as palavras-chave. Veja a lista de pastas acima.");
  process.exit(0);
}

const args = ["-y"];
const filtros = [];
const labels = [];

validos.forEach((ev, idx) => {
  const arq = ev.candidatos[0];
  if (ev.loop) args.push("-stream_loop", "-1");
  args.push("-i", arq.full);

  const delayMs = Math.round(ev.inicio * 1000);
  const fadeOutStart = Math.max(0.1, ev.duracao - 0.35);
  const label = `s${idx}`;
  filtros.push(
    `[${idx}:a]atrim=0:${ev.duracao},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.15,afade=t=out:st=${fadeOutStart}:d=0.35,volume=${ev.volume},adelay=${delayMs}|${delayMs}[${label}]`
  );
  labels.push(`[${label}]`);
});

const mixInputIdx = validos.length;
let filterComplex = filtros.join(";") + `;${labels.join("")}amix=inputs=${validos.length}:duration=longest:normalize=0[sfxraw]`;

if (fs.existsSync(narracaoPath)) {
  args.push("-i", narracaoPath);
  filterComplex += `;[sfxraw][${mixInputIdx}:a]sidechaincompress=threshold=0.03:ratio=3:attack=25:release=250[sfxout]`;
} else {
  filterComplex += `;[sfxraw]anull[sfxout]`;
}

args.push("-filter_complex", filterComplex, "-map", "[sfxout]", "-t", "78.0", "-ar", "44100", "-ac", "2", saidaSfx);

console.log("\nGerando mixagem masterizada com FFmpeg...");
execFileSync("ffmpeg", args, { stdio: "inherit" });

const roteiro = JSON.parse(fs.readFileSync(roteiroPath, "utf8"));
roteiro.sfx = "/assets/audio/acude_pt1_sfx.wav";
fs.writeFileSync(roteiroPath, JSON.stringify(roteiro, null, 2), "utf8");
console.log("CONCLUIDO: assets/audio/acude_pt1_sfx.wav gerado e conectado ao roteiros/acude_pt1.json!");
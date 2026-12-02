import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

const pastaLib = path.resolve("assets/sfx_biblioteca");
const roteiroPath = path.resolve("roteiros/acude_pt1.json");
const saidaSfx = path.resolve("assets/audio/acude_pt1_sfx.wav");
const narracaoPath = path.resolve("assets/audio/narracao_pt1_acude.wav");

const EXTS = new Set([".wav", ".mp3", ".ogg", ".m4a", ".flac"]);

function listarAudios(dir) {
  let lista = [];
  if (!fs.existsSync(dir)) return lista;
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) {
      lista = lista.concat(listarAudios(full));
    } else if (EXTS.has(path.extname(item.name).toLowerCase())) {
      const rel = path.relative(pastaLib, full).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      lista.push({ full, rel, nome: item.name });
    }
  }
  return lista;
}

const catalogo = listarAudios(pastaLib);
console.log(`Catalogo SFX: ${catalogo.length} arquivos encontrados em assets/sfx_biblioteca/`);

if (catalogo.length === 0) {
  console.log("AVISO: Coloque suas pastas de efeitos dentro de assets/sfx_biblioteca/ e rode: node scripts/montar-sfx.js");
  process.exit(0);
}

function buscarMelhor(palavrasChave, excluir = []) {
  let melhor = null;
  let melhorScore = 0;
  for (const arq of catalogo) {
    if (excluir.some((ex) => arq.rel.includes(ex))) continue;
    let score = 0;
    for (const kw of palavrasChave) {
      if (arq.rel.includes(kw)) score += kw.length;
    }
    if (score > melhorScore) {
      melhorScore = score;
      melhor = arq;
    }
  }
  return melhor;
}

// Eventos sonoros amarrados aos timestamps exatos do Whisper (78.0s)
const eventos = [
  {
    nome: "Moto andando na picarra (0s - 48s)",
    inicio: 0.0,
    duracao: 48.5,
    volume: 0.34,
    loop: true,
    arq: buscarMelhor(["motorcycle", "motorbike", "moto", "engine idle", "motor", "dirt bike"], ["horn", "crash"])
  },
  {
    nome: "Grilos da noite antes do sangradouro (0s - 23.06s)",
    inicio: 0.0,
    duracao: 23.06,
    volume: 0.28,
    loop: true,
    arq: buscarMelhor(["cricket", "grilo", "night ambience", "noite", "cicada"])
  },
  {
    nome: "Vento frio noturno no paredao (23.06s - 78.0s)",
    inicio: 23.06,
    duracao: 54.9,
    volume: 0.30,
    loop: true,
    arq: buscarMelhor(["wind", "vento", "eerie", "atmosphere", "drone", "dark ambient"])
  },
  {
    nome: "Freada da moto na terra/cascalho (47.5s)",
    inicio: 47.5,
    duracao: 2.8,
    volume: 0.55,
    loop: false,
    arq: buscarMelhor(["skid", "brake", "freio", "gravel stop", "tire dirt", "slide"])
  },
  {
    nome: "Choro feminino baixo perto da cerca (33.0s - 55.78s)",
    inicio: 33.0,
    duracao: 22.78,
    volume: 0.42,
    loop: true,
    arq: buscarMelhor(["woman cry", "female cry", "crying", "sobbing", "choro", "weep", "girl cry"], ["baby", "bebe"])
  },
  {
    nome: "Dois passos na poeira (52.2s - 55.7s)",
    inicio: 52.2,
    duracao: 3.5,
    volume: 0.65,
    loop: false,
    arq: buscarMelhor(["footstep", "passos", "dirt walk", "gravel step", "walking dirt"])
  },
  {
    nome: "Corte seco + impacto grave de tensao (55.78s)",
    inicio: 55.78,
    duracao: 5.5,
    volume: 0.72,
    loop: false,
    arq: buscarMelhor(["boom", "impact", "stinger", "hit", "suspense", "horror", "sub drop"])
  },
  {
    nome: "Subida de terror ao virar a cabeca para o farol (68.22s)",
    inicio: 68.22,
    duracao: 9.5,
    volume: 0.75,
    loop: false,
    arq: buscarMelhor(["riser", "terror", "scary", "tension", "horror", "stinger", "dark hit"])
  }
];

const validos = eventos.filter((e) => e.arq);
console.log("\n=== EFEITOS SELECIONADOS DA SUA BIBLIOTECA ===");
for (const e of eventos) {
  console.log(`- [${e.inicio}s] ${e.nome}: ${e.arq ? e.arq.rel : "(nenhum correspondente encontrado)"}`);
}

if (validos.length === 0) {
  console.log("Nenhum arquivo bateu com as palavras-chave. Me envie a lista de pastas para ajustar.");
  process.exit(0);
}

const args = ["-y"];
const filtros = [];
const labels = [];

validos.forEach((ev, idx) => {
  if (ev.loop) args.push("-stream_loop", "-1");
  args.push("-i", ev.arq.full);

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

// Se existir narracao, aplica sidechaincompress para abaixar levemente os SFX enquanto voce fala
if (fs.existsSync(narracaoPath)) {
  args.push("-i", narracaoPath);
  filterComplex += `;[sfxraw][${mixInputIdx}:a]sidechaincompress=threshold=0.03:ratio=3:attack=25:release=250[sfxout]`;
} else {
  filterComplex += `;[sfxraw]anull[sfxout]`;
}

args.push("-filter_complex", filterComplex, "-map", "[sfxout]", "-t", "78.0", "-ar", "44100", "-ac", "2", saidaSfx);

execFileSync("ffmpeg", args, { stdio: "inherit" });

const roteiro = JSON.parse(fs.readFileSync(roteiroPath, "utf8"));
roteiro.sfx = "/assets/audio/acude_pt1_sfx.wav";
fs.writeFileSync(roteiroPath, JSON.stringify(roteiro, null, 2), "utf8");
console.log("\nMixagem final salva em assets/audio/acude_pt1_sfx.wav e vinculada ao roteiro!");
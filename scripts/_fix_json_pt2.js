import fs from "fs";
import path from "path";

const raiz = process.cwd();
const p = path.join(raiz, "roteiros", "acude_pt2.json");
const dados = JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
const dur = Number(dados.duracaoTotal || dados.duracao || 58);

const t1 = Number((dur * 0.16).toFixed(2));
const t2 = Number((dur * 0.34).toFixed(2));
const t3 = Number((dur * 0.50).toFixed(2));
const t4 = Number((dur * 0.68).toFixed(2));
const t5 = Number((dur * 0.83).toFixed(2));

dados.cenario = "paredao_acude";
dados.duracao = dur;
dados.duracaoTotal = dur;
dados.narracao = "/assets/audio/narracao_pt2_acude.wav";
dados.sfx = "/assets/audio/acude_pt2_sfx.wav";
dados.cenas = [
  { inicio: 0,  fim: t1,  camera: "close",         modo_pt2: "rosto_palido",           placa: "PAREDAO DO ACUDE - 02:02", legenda: "", destaques: [] },
  { inicio: t1, fim: t2,  camera: "plano_medio",   modo_pt2: "passos_arrastados",      legenda: "", destaques: [] },
  { inicio: t2, fim: t3,  camera: "lateral_moto",  modo_pt2: "derrapagem_fuga",        legenda: "", destaques: [] },
  { inicio: t3, fim: t4,  camera: "over_shoulder", modo_pt2: "perseguicao_retrovisor", legenda: "", destaques: [] },
  { inicio: t4, fim: t5,  camera: "pov_maos",      modo_pt2: "mao_ombro",              legenda: "", destaques: [] },
  { inicio: t5, fim: dur, camera: "close",         modo_pt2: "oficina_retrovisor",     placa: "OFICINA - DIA SEGUINTE",   legenda: "", destaques: [] }
];

fs.writeFileSync(p, JSON.stringify(dados, null, 2), "utf8");
console.log("roteiros/acude_pt2.json verificado e salvo com sucesso!");
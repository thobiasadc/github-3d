import fs from "fs";
import path from "path";

const raiz = process.cwd();
const pt1 = JSON.parse(fs.readFileSync(path.join(raiz, "roteiros", "acude_pt1.json"), "utf8").replace(/^\uFEFF/, ""));
const pt2Antigo = JSON.parse(fs.readFileSync(path.join(raiz, "roteiros", "acude_pt2.json"), "utf8").replace(/^\uFEFF/, ""));
const dur = pt2Antigo.duracaoTotal || 65;

// Divide a duracao exata da narracao nas cenas narrativas da Parte 2
const t1 = Number((dur * 0.16).toFixed(2)); // Close rosto palido / olhos refletindo farol
const t2 = Number((dur * 0.34).toFixed(2)); // Boca abre sem som / passos arrastando na picarra
const t3 = Number((dur * 0.50).toFixed(2)); // Embreagem / pneu patinando na poeira
const t4 = Number((dur * 0.68).toFixed(2)); // Retrovisor esquerdo mostrando ela correndo atras
const t5 = Number((dur * 0.83).toFixed(2)); // Subida do paredao / mao gelada raspando no ombro

const roteiroPt2Nativo = {
  titulo: "O Paredao do Acude - Parte 2",
  cenario: "paredao_acude",
  estilo: "vhs",
  voz: "pt-BR-AntonioNeural",
  rate: "+5%",
  duracaoTotal: dur,
  duracao: dur,
  narracao: "/assets/audio/narracao_pt2_acude.wav",
  sfx: "/assets/audio/acude_pt2_sfx.wav",
  passos: {
    ativo: true,
    frequencia: 4.5,
    inicio: t1,
    fim: t2,
    volume: 0.45
  },
  cenas: [
    {
      inicio: 0,
      fim: t1,
      camera: "close",
      modo_pt2: "rosto_palido",
      placa: "PAREDAO DO ACUDE - 02:02",
      legenda: "",
      destaques: []
    },
    {
      inicio: t1,
      fim: t2,
      camera: "plano_medio",
      modo_pt2: "passos_arrastados",
      legenda: "",
      destaques: []
    },
    {
      inicio: t2,
      fim: t3,
      camera: "lateral_moto",
      modo_pt2: "derrapagem_fuga",
      legenda: "",
      destaques: []
    },
    {
      inicio: t3,
      fim: t4,
      camera: "over_shoulder",
      modo_pt2: "perseguicao_retrovisor",
      legenda: "",
      destaques: []
    },
    {
      inicio: t4,
      fim: t5,
      camera: "pov_maos",
      modo_pt2: "mao_ombro",
      legenda: "",
      destaques: []
    },
    {
      inicio: t5,
      fim: dur,
      camera: "close",
      modo_pt2: "oficina_retrovisor",
      placa: "OFICINA - DIA SEGUINTE",
      legenda: "",
      destaques: []
    }
  ],
  legendasDinamicas: pt2Antigo.legendasDinamicas
};

fs.writeFileSync(path.join(raiz, "roteiros", "acude_pt2.json"), JSON.stringify(roteiroPt2Nativo, null, 2), "utf8");
console.log("roteiros/acude_pt2.json reescrito no formato nativo do motor com 6 cenas sincronizadas!");
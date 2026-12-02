import fs from "fs";

const roteiroPath = "roteiros/acude_pt1.json";
const whisperPath = "roteiros/acude_pt1_whisper.json";

const lerJson = (p) => JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
const roteiro = lerJson(roteiroPath);
const wData = lerJson(whisperPath);

// Texto oficial do roteiro (escapes Unicode garantem acentuacao 100% perfeita sem virar '?')
const frasesOficiais = [
  "E se voc\u00ea passasse pelo pared\u00e3o do a\u00e7ude depois das duas da manh\u00e3 e visse algu\u00e9m de",
  "c\u00f3coras chorando na beira da cerca, n\u00e3o freie a moto.",
  "Eu freei.",
  "Eram quase duas da madrugada, de uma quinta-feira seca, quando peguei o atalho de pi\u00e7arra",
  "voltando de um turno dobrado na oficina.",
  "Pouco antes da curva do sangradouro, os grilos pararam de cantar de uma vez e o ar esfriou.",
  "Perto da \u00e1gua parada, quando o farol amarelo bateu na reta de pedra, iluminou uma figura",
  "magra encolhida no ch\u00e3o, abra\u00e7ando os joelhos com as duas m\u00e3os cobrindo o rosto e os ombros",
  "sacudindo num choro baixo.",
  "Achei que fosse acidente ou algu\u00e9m da regi\u00e3o passando mal.",
  "Parei a moto a quatro metros, deixei o motor ligado e dei dois passos na poeira, chamando",
  "por ajuda.",
  "Naquele exato segundo, o choro cortou seco, como quem arranca um r\u00e1dio da tomada.",
  "A pessoa levantou o corpo devagar demais, sem apoiar as m\u00e3os na terra, abaixou os bra\u00e7os",
  "mole ao lado do corpo e virou a cabe\u00e7a direto para a luz do farol.",
  "Comenta a\u00e7ude se voc\u00ea teria acelerado na hora, a parte dois j\u00e1 vai sair."
];

const segsWhisper = (wData.transcription || []).map((item) => ({
  inicio: Number(((item.offsets?.from ?? 0) / 1000).toFixed(2)),
  fim: Number(((item.offsets?.to ?? 0) / 1000).toFixed(2))
}));

const trechosConfrontados = frasesOficiais.map((texto, i) => ({
  inicio: segsWhisper[i] ? segsWhisper[i].inicio : 0,
  fim: segsWhisper[i] ? segsWhisper[i].fim : 0,
  texto
}));

const linhasDinamicas = [];

for (const seg of trechosConfrontados) {
  const palavras = seg.texto.split(/\s+/).filter(Boolean);
  const pesos = palavras.map((p) => Math.max(2, p.replace(/[^\p{L}\p{N}]/gu, "").length));
  const somaPesos = pesos.reduce((a, b) => a + b, 0);
  const durSeg = Math.max(0.2, seg.fim - seg.inicio);

  let cursor = seg.inicio;
  const timedWords = palavras.map((palavra, idx) => {
    const durPalavra = (pesos[idx] / somaPesos) * durSeg;
    const ini = cursor;
    const fim = idx === palavras.length - 1 ? seg.fim : cursor + durPalavra;
    cursor = fim;
    return {
      palavra,
      inicio: Number(ini.toFixed(2)),
      fim: Number(fim.toFixed(2))
    };
  });

  // Agrupa em linhas curtas de ate 4 palavras (max 28 chars)
  let grupo = [];
  let chars = 0;
  for (const item of timedWords) {
    if (grupo.length > 0 && (grupo.length >= 4 || chars + item.palavra.length + 1 > 28)) {
      linhasDinamicas.push({
        inicio: grupo[0].inicio,
        fim: grupo[grupo.length - 1].fim,
        palavras: grupo
      });
      grupo = [];
      chars = 0;
    }
    grupo.push(item);
    chars += item.palavra.length + 1;
  }
  if (grupo.length > 0) {
    if (grupo.length === 1 && linhasDinamicas.length > 0 && linhasDinamicas[linhasDinamicas.length - 1].palavras.length <= 3) {
      const ant = linhasDinamicas[linhasDinamicas.length - 1];
      ant.palavras.push(grupo[0]);
      ant.fim = grupo[0].fim;
    } else {
      linhasDinamicas.push({
        inicio: grupo[0].inicio,
        fim: grupo[grupo.length - 1].fim,
        palavras: grupo
      });
    }
  }
}

roteiro.legendasDinamicas = linhasDinamicas;
roteiro.legendas = trechosConfrontados;
fs.writeFileSync(roteiroPath, JSON.stringify(roteiro, null, 2), "utf8");
console.log("Confronto Whisper x Roteiro salvo em UTF-8 puro: " + linhasDinamicas.length + " linhas.");
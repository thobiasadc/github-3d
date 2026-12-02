import fs from "fs";

// ============================================================================
// 1. EXPOE retrovisorEsq e retrovisorDir REAIS EM engine/veiculos.js (SEM CAIXA EXTRA)
// ============================================================================
const pVeiculos = "engine/veiculos.js";
let codeV = fs.readFileSync(pVeiculos, "utf8");

if (!codeV.includes("retrovisorEsq:")) {
  codeV = codeV.replace(
    /\/\/ __DOIS_RETROVISORES__[\s\S]*?return\s*\{/,
    `// __DOIS_RETROVISORES__ - Dois retrovisores identicos ancorados no guidao
  let retrovisorEsq = null;
  let retrovisorDir = null;
  if (conjuntoGuidao) {
    const matHasteRetro = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.3 });
    const matCarcacaRetro = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, flatShading: true });
    const matEspelhoRetro = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.12 });

    [-1, 1].forEach((lado) => {
      const grpRetro = new THREE.Group();
      grpRetro.position.set(lado * 0.40, 0.24, 0.02);
      grpRetro.rotation.y = -lado * 0.18;

      const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.22, 6), matHasteRetro);
      haste.position.set(-lado * 0.06, -0.10, 0);
      haste.rotation.z = -lado * 0.28;

      const carcaca = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.09, 0.022), matCarcacaRetro);
      const espelho = new THREE.Mesh(new THREE.PlaneGeometry(0.132, 0.074), matEspelhoRetro);
      espelho.position.set(0, 0, 0.012);

      grpRetro.add(haste, carcaca, espelho);
      conjuntoGuidao.add(grpRetro);

      if (lado === -1) retrovisorEsq = grpRetro;
      if (lado === 1) retrovisorDir = grpRetro;
    });
  }
  return {`
  );

  // Salva referencia de retrovisorEsq dentro de moto.userData.ancoras
  codeV = codeV.replace(
    "conjuntoGuidao,",
    "conjuntoGuidao, retrovisorEsq, retrovisorDir,"
  );
  fs.writeFileSync(pVeiculos, codeV, "utf8");
  console.log("Retrovisores esquerdo e direito identicos ancorados em engine/veiculos.js!");
}

// ============================================================================
// 2. CORRIGE POSICAO DA BOCA NO ROSTO + MANCHAS PEQUENAS NO RETROVISOR ESQUERDO REAL
// ============================================================================
const pCenario = "cenarios/paredao_acude.js";
let codeC = fs.readFileSync(pCenario, "utf8");

// 2.1 Substitui a caixa grande retrovisorOficina por apenas as 5 manchas pequenas de barro no espelho esquerdo real
codeC = codeC.replace(
  /\/\/ Retrovisor esquerdo dedicado[\s\S]*?grupo\.add\(retrovisorOficina\);/,
  `// 5 marcas pequenas de dedos de barro seco coladas diretamente no espelho esquerdo real da moto
  const marcasBarroEsq = new THREE.Group();
  const matBarro = new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.96 });
  for (let i = 0; i < 5; i++) {
    const dedo = new THREE.Mesh(
      new THREE.BoxGeometry(0.011, 0.038 + (i === 2 ? 0.009 : 0), 0.004),
      matBarro
    );
    dedo.position.set(-0.032 + i * 0.016, -0.002 + Math.sin(i * 1.4) * 0.004, 0.014);
    dedo.rotation.z = -0.18 + i * 0.07;
    marcasBarroEsq.add(dedo);
  }
  marcasBarroEsq.visible = false;
  if (moto.userData.ancoras && moto.userData.ancoras.retrovisorEsq) {
    moto.userData.ancoras.retrovisorEsq.add(marcasBarroEsq);
  } else {
    grupo.add(marcasBarroEsq);
  }`
);

// 2.2 Sobe a boca do pescoco (y = -0.048) para o rosto (y = +0.092, z = -0.116)
codeC = codeC.replace(
  /bocaMulher\.position\.set\([^)]+\);/,
  "bocaMulher.position.set(0, 0.092, -0.116);"
);

// 2.3 Atualiza o bloco da Parte 2 para usar marcasBarroEsq + modo dedicado "boca_abrindo" nela
const inicioBloco = "// FLUXO EXCLUSIVO DA PARTE 2 (quando cena.modo_pt2 esta definido)";
const fimBloco = "// FLUXO ORIGINAL DA PARTE 1 (100% preservado)";
const idxIni = codeC.indexOf(inicioBloco);
const idxFim = codeC.indexOf(fimBloco);

if (idxIni !== -1 && idxFim !== -1) {
  let trechoPt2 = codeC.slice(idxIni, idxFim);

  // Troca visibilidade de retrovisorOficina por marcasBarroEsq
  trechoPt2 = trechoPt2.replace(/retrovisorOficina\.visible\s*=\s*false;/g, "marcasBarroEsq.visible = false;");
  trechoPt2 = trechoPt2.replace(
    /retrovisorOficina\.visible\s*=\s*true;[\s\S]*?retrovisorOficina\.rotation\.set\([^)]+\);/g,
    `marcasBarroEsq.visible = true;`
  );

  // Na cena oficina_moto_geral e oficina_close_retrovisor, aponta camera direto para o retrovisor esquerdo real
  trechoPt2 = trechoPt2.replace(
    /camX = lerp\(-1\.55[\s\S]*?fov = 40;/,
    `const _posRetroMundo = new THREE.Vector3();
        if (moto.userData.ancoras && moto.userData.ancoras.retrovisorEsq) {
          moto.userData.ancoras.retrovisorEsq.getWorldPosition(_posRetroMundo);
        } else {
          _posRetroMundo.set(_posGuidaoMundo.x - 0.40, _posGuidaoMundo.y + 0.24, _posGuidaoMundo.z + 0.02);
        }
        camX = lerp(-1.45, -1.15, pSmooth);
        camY = 1.38;
        camZ = lerp(-9.3, -9.7, pSmooth);
        alvoX = 0.22;
        alvoY = 0.92;
        alvoZ = -11.5;
        nivelTremor = 0.002;
        fov = 40;`
  );

  trechoPt2 = trechoPt2.replace(
    /const distEsp = lerp\(0\.72[\s\S]*?fov = 34;/,
    `const _posRetroClose = new THREE.Vector3();
        if (moto.userData.ancoras && moto.userData.ancoras.retrovisorEsq) {
          moto.userData.ancoras.retrovisorEsq.getWorldPosition(_posRetroClose);
        } else {
          _posRetroClose.set(_posGuidaoMundo.x - 0.40, _posGuidaoMundo.y + 0.24, _posGuidaoMundo.z + 0.02);
        }
        const distEsp = lerp(0.56, 0.38, pSmooth);
        camX = _posRetroClose.x + 0.04;
        camY = _posRetroClose.y + 0.01;
        camZ = _posRetroClose.z + distEsp;
        alvoX = _posRetroClose.x;
        alvoY = _posRetroClose.y;
        alvoZ = _posRetroClose.z;
        nivelTremor = 0.001;
        fov = 32;`
  );

  // Garante que em close_rosto_palido a boca abre bem visivel no rosto dela
  trechoPt2 = trechoPt2.replace(
    /const aberturaBoca = lerp\([^)]+\);/,
    "const aberturaBoca = lerp(0.18, 1.35, easeInOutCubic(pSmooth));"
  );

  codeC = codeC.slice(0, idxIni) + trechoPt2 + codeC.slice(idxFim);
}

fs.writeFileSync(pCenario, codeC, "utf8");
console.log("Boca posicionada no rosto (y=0.092) e 5 manchas pequenas aplicadas no retrovisor esquerdo real!");

// ============================================================================
// 3. CORRIGE OS CORTES EM roteiros/acude_pt2.json PARA MOSTRAR ELA ABRINDO A BOCA
//    QUANDO A NARRACAO DIZ "a boca dela abriu sem fazer um unico som"
// ============================================================================
const pRoteiro = "roteiros/acude_pt2.json";
const rot = JSON.parse(fs.readFileSync(pRoteiro, "utf8").replace(/^\uFEFF/, ""));
const dur = Number(rot.duracaoTotal || 58);

const todasPalavras = [];
for (const bl of (rot.legendasDinamicas || [])) {
  for (const pw of (bl.palavras || [])) todasPalavras.push(pw);
}

function acharTempo(palavraChave, ocorrencia, fallbackFrac) {
  let count = 0;
  for (const pw of todasPalavras) {
    const limpa = String(pw.palavra || "").toLowerCase().replace(/[^a-záéíóúâêôãõç]/g, "");
    if (limpa === palavraChave) {
      count++;
      if (count === ocorrencia) return Number(pw.inicio.toFixed(2));
    }
  }
  return Number((dur * fallbackFrac).toFixed(2));
}

const tAntes = acharTempo("antes", 1, 0.15);   // "Antes que eu conseguisse engatar a primeira marcha..." -> rapido no rapaz
const tBoca  = acharTempo("boca", 1, 0.22);    // "...a boca dela abriu sem fazer um unico som" -> CLOSE NELA abrindo a boca!
const tPasso = acharTempo("ela", 3, 0.34);     // "Ela deu o primeiro passo para frente..." -> passos dela
const tFuga  = acharTempo("eu", 2, 0.43);      // "Eu soltei a embreagem..." -> fuga aberta com terra voando
const tRetro = acharTempo("pelo", 1, 0.54);    // "Pelo retrovisor esquerdo..." -> perseguicao
const tMao   = acharTempo("quando", 1, 0.68);  // "Quando a moto finalmente pegou tracao..." -> mao no ombro
const tOfic  = acharTempo("não", 2, 0.79);     // "Nao olhei para tras... oficina" -> moto inteira na oficina
const t5Ded  = acharTempo("havia", 1, 0.89);   // "...havia cinco marcas de dedos de barro seco" -> close retrovisor esquerdo

const pontos = [
  { t: 0,      modo: "encarando_farol",          cam: "over_shoulder", placa: "PAREDAO DO ACUDE - 02:02" },
  { t: tAntes, modo: "close_piloto_tensao",      cam: "close" },
  { t: tBoca,  modo: "close_rosto_palido",       cam: "close_mulher" },
  { t: tPasso, modo: "passos_arrastados",        cam: "plano_medio" },
  { t: tFuga,  modo: "arrancada_derrapagem",     cam: "lateral_moto" },
  { t: tRetro, modo: "retrovisor_perseguicao",   cam: "over_shoulder" },
  { t: tMao,   modo: "mao_ombro_pov",            cam: "pov_maos" },
  { t: tOfic,  modo: "oficina_moto_geral",       cam: "plano_medio",   placa: "OFICINA - DIA SEGUINTE" },
  { t: t5Ded,  modo: "oficina_close_retrovisor", cam: "close" }
];

const cenas = [];
for (let i = 0; i < pontos.length; i++) {
  const ini = i === 0 ? 0 : Math.max(cenas[cenas.length - 1].inicio + 1.8, pontos[i].t);
  const fim = i < pontos.length - 1 ? Math.max(ini + 1.8, pontos[i + 1].t) : dur;
  if (ini < dur - 0.5) {
    cenas.push({
      inicio: Number(ini.toFixed(2)),
      fim: Number(Math.min(dur, fim).toFixed(2)),
      camera: pontos[i].cam,
      modo_pt2: pontos[i].modo,
      ...(pontos[i].placa ? { placa: pontos[i].placa } : {}),
      legenda: "",
      destaques: []
    });
  }
}
if (cenas.length > 0) cenas[cenas.length - 1].fim = dur;

rot.cenas = cenas;
fs.writeFileSync(pRoteiro, JSON.stringify(rot, null, 2), "utf8");
console.log("Roteiro acude_pt2.json atualizado: corte nela abrindo a boca sincronizado com a fala!");
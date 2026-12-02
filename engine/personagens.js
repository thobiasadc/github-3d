import * as THREE from "/node_modules/three/build/three.module.js";

function matEstilizado(cor, roughness = 0.75, metalness = 0.04) {
  return new THREE.MeshStandardMaterial({
    color: cor,
    roughness,
    metalness,
    flatShading: false
  });
}

// Textura facial 256x256 pintada (sem cabelo invadindo a testa, rosto limpo e expressivo)
function criarTexturaRostoPintado({
  tipo = "humano",
  expressao = "neutro",
  falando = false,
  corPeleHex = "#e0ac8b",
  corCabeloHex = "#1e1612",
  bigodeBranco = false,
  rugas = false
} = {}) {
  const w = 256;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (tipo === "criatura") {
    ctx.fillStyle = "#06080d";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#ff2424";
    ctx.beginPath();
    ctx.ellipse(112, 122, 8, 3.2, -0.15, 0, Math.PI * 2);
    ctx.ellipse(144, 122, 8, 3.2, 0.15, 0, Math.PI * 2);
    ctx.fill();
  } else if (tipo === "mulher") {
    // Rosto oval branco/palido 100% VAZIO (sem olhos, nariz ou boca)
    ctx.fillStyle = "#f4f6f9";
    ctx.fillRect(0, 0, w, h);
    const grad = ctx.createRadialGradient(128, 126, 16, 128, 126, 78);
    grad.addColorStop(0, "rgba(255,255,255,0.35)");
    grad.addColorStop(1, "rgba(148,163,184,0.22)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else {
    // Pele uniforme estilo canal de animacao
    ctx.fillStyle = corPeleHex;
    ctx.fillRect(0, 0, w, h);

    const sombraRosto = ctx.createRadialGradient(128, 126, 20, 128, 130, 80);
    sombraRosto.addColorStop(0, "rgba(255,240,225,0.14)");
    sombraRosto.addColorStop(1, "rgba(65,35,22,0.22)");
    ctx.fillStyle = sombraRosto;
    ctx.fillRect(0, 0, w, h);

    // Laterais do rosto 100% limpas sem costeletas soltas

    if (rugas) {
      ctx.strokeStyle = "rgba(70, 40, 28, 0.35)";
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(108, 94); ctx.lineTo(148, 94); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(112, 136); ctx.lineTo(105, 156); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(144, 136); ctx.lineTo(151, 156); ctx.stroke();
    }

    // Olhos estilizados expressivos
    const abertura = expressao === "assustado" ? 6.2 : expressao === "tenso" ? 3.8 : 5.0;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(112, 120, 8.0, abertura, 0, 0, Math.PI * 2);
    ctx.ellipse(144, 120, 8.0, abertura, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#181512";
    ctx.beginPath();
    ctx.arc(112, 120, expressao === "assustado" ? 3.0 : 3.9, 0, Math.PI * 2);
    ctx.arc(144, 120, expressao === "assustado" ? 3.0 : 3.9, 0, Math.PI * 2);
    ctx.fill();

    // Brilho nos olhos
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(110.5, 118.5, 1.3, 0, Math.PI * 2);
    ctx.arc(142.5, 118.5, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Sobrancelhas
    ctx.strokeStyle = corCabeloHex;
    ctx.lineWidth = rugas ? 4.4 : 3.6;
    ctx.lineCap = "round";
    if (expressao === "assustado") {
      ctx.beginPath(); ctx.moveTo(103, 108); ctx.lineTo(120, 103); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(136, 103); ctx.lineTo(153, 108); ctx.stroke();
    } else if (expressao === "tenso") {
      ctx.beginPath(); ctx.moveTo(103, 106); ctx.lineTo(120, 111); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(136, 111); ctx.lineTo(153, 106); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(103, 107); ctx.lineTo(120, 106); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(136, 106); ctx.lineTo(153, 107); ctx.stroke();
    }

    // Traco estilizado do nariz
    ctx.strokeStyle = "rgba(105, 60, 40, 0.42)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(128, 122);
    ctx.lineTo(131, 137);
    ctx.lineTo(125, 139);
    ctx.stroke();

    if (bigodeBranco) {
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.ellipse(128, 146, 19, 6.0, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const yBoca = bigodeBranco ? 157 : 154;
    if (falando) {
      ctx.fillStyle = "#3d1a19";
      ctx.beginPath();
      ctx.ellipse(128, yBoca, 8.5, 5.0, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (expressao === "assustado") {
      ctx.fillStyle = "#4a2220";
      ctx.beginPath();
      ctx.ellipse(128, yBoca + 1, 7.0, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = "#6e3b34";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(118, yBoca);
      ctx.quadraticCurveTo(128, expressao === "tenso" ? yBoca - 2 : yBoca + 2, 138, yBoca);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function criarMembroEstilizado(rTopo, rBase, altura, material, achatarZ = 1.0, segs = 12) {
  const grupo = new THREE.Group();
  const geo = new THREE.CylinderGeometry(rTopo, rBase, altura, segs, 1);
  geo.scale(1, 1, achatarZ);
  const tronco = new THREE.Mesh(geo, material);
  tronco.position.y = -altura * 0.5;
  tronco.castShadow = true;
  tronco.receiveShadow = true;
  grupo.add(tronco);

  const calotaTopo = new THREE.Mesh(new THREE.SphereGeometry(rTopo * 1.01, segs, 6), material);
  calotaTopo.scale.set(1, 0.88, achatarZ);
  calotaTopo.castShadow = true;
  grupo.add(calotaTopo);

  const calotaBase = new THREE.Mesh(new THREE.SphereGeometry(rBase * 0.99, segs, 6), material);
  calotaBase.scale.set(1, 0.85, achatarZ);
  calotaBase.position.y = -altura;
  calotaBase.castShadow = true;
  grupo.add(calotaBase);

  return grupo;
}

function criarTorsoEstilizado(altura, largOmbro, largCintura, profTorax, material, ehMulher = false) {
  const pontos = [
    new THREE.Vector2(largCintura * 0.45, 0.0),
    new THREE.Vector2(largCintura * 0.47, altura * 0.18),
    new THREE.Vector2(ehMulher ? largCintura * 0.42 : largCintura * 0.49, altura * 0.40),
    new THREE.Vector2(ehMulher ? largOmbro * 0.48 : largOmbro * 0.50, altura * 0.70),
    new THREE.Vector2(largOmbro * 0.52, altura * 0.88),
    new THREE.Vector2(largOmbro * 0.36, altura * 0.98),
    new THREE.Vector2(largOmbro * 0.22, altura)
  ];
  const geo = new THREE.LatheGeometry(pontos, 14);
  const escalaZ = profTorax / (largOmbro || 0.35);
  geo.scale(1, 1, Math.max(0.56, Math.min(0.76, escalaZ)));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// IK analitico de 2 ossos com cotovelo apontando sempre para TRAS (+Z) e para fora
const _alvoLocal = new THREE.Vector3();
const _dirOmbroMao = new THREE.Vector3();
const _eixoCotovelo = new THREE.Vector3();
const _dirPlano = new THREE.Vector3();
const _dirBraco = new THREE.Vector3();
const _poleVec = new THREE.Vector3();
const _eixoY = new THREE.Vector3();
const _eixoZ = new THREE.Vector3();
const _eixoX = new THREE.Vector3();
const _mRot = new THREE.Matrix4();

export function resolverIKMembroExato(raizMembro, juntaMeio, alvoMundo, L1, L2, poleVecLocal) {
  if (!raizMembro || !juntaMeio || !raizMembro.parent || !alvoMundo) return;

  raizMembro.parent.updateMatrixWorld(true);
  _alvoLocal.copy(alvoMundo);
  raizMembro.parent.worldToLocal(_alvoLocal);

  _dirOmbroMao.subVectors(_alvoLocal, raizMembro.position);
  const distBruta = _dirOmbroMao.length();
  if (distBruta < 1e-4) return;

  const maxAlcance = (L1 + L2) * 0.995;
  const minAlcance = Math.abs(L1 - L2) + 0.02;
  const D = Math.max(minAlcance, Math.min(maxAlcance, distBruta));
  _dirOmbroMao.normalize();

  const cosAlpha = THREE.MathUtils.clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1);
  const alpha = Math.acos(cosAlpha);

  const cosBeta = THREE.MathUtils.clamp((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1);
  const dobra = Math.PI - Math.acos(cosBeta);

  _poleVec.copy(poleVecLocal).normalize();

  _eixoCotovelo.crossVectors(_dirOmbroMao, _poleVec);
  if (_eixoCotovelo.lengthSq() < 1e-5) {
    _eixoCotovelo.set(1, 0, 0);
  }
  _eixoCotovelo.normalize();

  _dirPlano.crossVectors(_eixoCotovelo, _dirOmbroMao).normalize();

  _dirBraco
    .copy(_dirOmbroMao)
    .multiplyScalar(Math.cos(alpha))
    .addScaledVector(_dirPlano, Math.sin(alpha))
    .normalize();

  _eixoY.copy(_dirBraco).negate();
  _eixoZ.crossVectors(_eixoCotovelo, _eixoY).normalize();
  _eixoX.crossVectors(_eixoY, _eixoZ).normalize();

  _mRot.makeBasis(_eixoX, _eixoY, _eixoZ);
  raizMembro.quaternion.setFromRotationMatrix(_mRot);
  juntaMeio.rotation.set(-dobra, 0, 0);
}

export function resolverIKBracoExato(ombro, cotovelo, alvoMundo, L1, L2, lado = 1) {
  resolverIKMembroExato(ombro, cotovelo, alvoMundo, L1, L2, new THREE.Vector3(lado * 0.55, -0.45, 0.85));
}

// Proporcoes estilizadas estilo canal de animacao (mais compactas e carismaticas)
export const CATALOGO_PERSONAGENS = {
  protagonista: {
    nome: "Protagonista (Jovem Trabalhador)",
    tipo: "humano",
    altura: 1.56,
    corPele: 0xe0ac8b,
    corCasaco: 0x2c3b4f,
    corCalca: 0x1b2330,
    corCabelo: 0x1c1410
  },
  mulher: {
    nome: "Mulher (Figura do Acude)",
    tipo: "mulher",
    altura: 1.48,
    corPele: 0xf4f6f9,
    corCasaco: 0x334155,
    corCalca: 0x1e293b,
    corCabelo: 0x110c0a
  },
  criatura: {
    nome: "Criatura (Vulto do Sertao)",
    tipo: "criatura",
    altura: 1.98,
    corPele: 0x06080d,
    corCasaco: 0x080a10,
    corCalca: 0x06080d,
    corCabelo: 0x050609
  },
  velho_barraca: {
    nome: "Velho da Barraca",
    tipo: "velho_barraca",
    altura: 1.50,
    corPele: 0xc98e67,
    corCasaco: 0x785a3c,
    corCalca: 0x3b2f26,
    corCabelo: 0xe2e8f0
  },
  frentista: {
    nome: "Frentista de Posto",
    tipo: "frentista",
    altura: 1.55,
    corPele: 0xd49d78,
    corCasaco: 0x1d4ed8,
    corCalca: 0x1e293b,
    corCabelo: 0x1f1916
  }
};

export const LISTA_ANIMACOES = [
  { id: "parado", nome: "Parado (Idle Respirando)" },
  { id: "andando", nome: "Andando (Caminhada)" },
  { id: "correndo", nome: "Correndo (Fuga / Perseguicao)" },
  { id: "pilotando_moto", nome: "Pilotando Moto (Maos e Pes Ancorados)" },
  { id: "dirigindo", nome: "Dirigindo (Maos no Volante)" },
  { id: "cocoras_chorando", nome: "De Cocoras (Maos na Cabeca)" },
  { id: "levantando", nome: "Levantando Devagar (Cocoras -> Pe)" },
  { id: "apontando", nome: "Gesto: Apontando a Frente" },
  { id: "assustado", nome: "Gesto: Assustado / Recuando" },
  { id: "olhando_redor", nome: "Gesto: Olhando ao Redor" },
  { id: "atendendo_balcao", nome: "Gesto: Atendendo / Conversando" }
];

export function criarPersonagem({
  tipo = "humano",
  corPele = null,
  corCasaco = null,
  corCalca = null,
  corCabelo = null,
  corRoupa = null,
  comLanterna = false,
  comMochila = false,
  alturaCustom = null,
  scene = null
} = {}) {
  const preset = CATALOGO_PERSONAGENS[tipo] || CATALOGO_PERSONAGENS.protagonista;
  const ehCriatura = tipo === "criatura";
  const ehMulher = tipo === "mulher";
  const ehVelho = tipo === "velho_barraca";
  const ehFrentista = tipo === "frentista";

  const H = alturaCustom || preset.altura;
  const corPeleFinal = corPele ?? preset.corPele;
  const corCamisaFinal = corRoupa ?? corCasaco ?? preset.corCasaco;
  const corCalcaFinal = corCalca ?? preset.corCalca;
  const corCabeloFinal = corCabelo ?? preset.corCabelo;

  // Proporcoes estilizadas de animacao (~6 cabecas: cabeca oval ~16% da altura)
  const altPe = H * 0.048;
  const L_canela = H * 0.228;
  const L_coxa = H * 0.228;
  const altQuadril = altPe + L_canela + L_coxa;
  const L_tronco = H * 0.285;
  const L_pescoco = H * 0.042;
  const H_cabeca = H * 0.162;

  const largOmbroTotal = ehCriatura ? H * 0.25 : ehMulher ? H * 0.215 : ehVelho ? H * 0.250 : H * 0.265;
  const largCinturaTotal = ehCriatura ? H * 0.16 : ehMulher ? H * 0.165 : ehVelho ? H * 0.230 : H * 0.210;
  const largQuadrilEixo = ehMulher ? H * 0.060 : H * 0.064;
  const xOmbro = largOmbroTotal * 0.50;

  const L_braco = H * 0.165;
  const L_antebraco = H * 0.155;
  const L_mao = H * 0.058;

  const corPeleHex = "#" + new THREE.Color(corPeleFinal).getHexString();
  const corCabeloHex = "#" + new THREE.Color(corCabeloFinal).getHexString();

  const matPele = matEstilizado(corPeleFinal, 0.74, 0.02);
  const matRoupa = matEstilizado(corCamisaFinal, 0.84, 0.04);
  const matCalca = matEstilizado(corCalcaFinal, 0.88, 0.03);
  const matBota = matEstilizado(ehCriatura ? 0x050609 : ehVelho ? 0x3b2314 : 0x14171c, 0.80, 0.10);
  const matCabelo = matEstilizado(corCabeloFinal, 0.90, 0.02);

  const texturasRosto = {
    neutro: criarTexturaRostoPintado({ tipo, expressao: "neutro", falando: false, corPeleHex, corCabeloHex, bigodeBranco: ehVelho, rugas: ehVelho }),
    tenso: criarTexturaRostoPintado({ tipo, expressao: "tenso", falando: false, corPeleHex, corCabeloHex, bigodeBranco: ehVelho, rugas: ehVelho }),
    assustado: criarTexturaRostoPintado({ tipo, expressao: "assustado", falando: false, corPeleHex, corCabeloHex, bigodeBranco: ehVelho, rugas: ehVelho }),
    falando: criarTexturaRostoPintado({ tipo, expressao: "tenso", falando: true, corPeleHex, corCabeloHex, bigodeBranco: ehVelho, rugas: ehVelho })
  };

  const matCabeca = new THREE.MeshStandardMaterial({
    map: texturasRosto.neutro,
    roughness: ehMulher ? 0.82 : 0.70,
    metalness: 0.02
  });

  const raiz = new THREE.Group();

  // 1. QUADRIL (sem bloco rigido de saia na mulher — calca ajustada + blusa alongada)
  const quadril = new THREE.Group();
  quadril.position.set(0, altQuadril, 0);
  raiz.add(quadril);

  const geoPelvis = new THREE.SphereGeometry(largCinturaTotal * 0.54, 14, 10);
  geoPelvis.scale(1.0, 0.68, 0.68);
  const pelvisMesh = new THREE.Mesh(geoPelvis, matCalca);
  pelvisMesh.position.y = -H * 0.012;
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  quadril.add(pelvisMesh);

  // 2. TRONCO
  const tronco = new THREE.Group();
  tronco.position.set(0, H * 0.015, 0);
  quadril.add(tronco);

  const torsoMesh = criarTorsoEstilizado(
    L_tronco,
    largOmbroTotal,
    largCinturaTotal,
    ehMulher ? H * 0.135 : ehVelho ? H * 0.175 : H * 0.160,
    matRoupa,
    ehMulher
  );
  tronco.add(torsoMesh);

  // Barra curta da blusa da mulher acompanhando o tronco (nunca vira bloco ao agachar)
  if (ehMulher) {
    const barraBlusa = new THREE.Mesh(
      new THREE.CylinderGeometry(largCinturaTotal * 0.46, largCinturaTotal * 0.54, H * 0.065, 14),
      matRoupa
    );
    barraBlusa.scale.set(1, 1, 0.68);
    barraBlusa.position.y = -H * 0.015;
    barraBlusa.castShadow = true;
    tronco.add(barraBlusa);
  }

  if (ehFrentista) {
    const faixa = new THREE.Mesh(
      new THREE.CylinderGeometry(largOmbroTotal * 0.495, largOmbroTotal * 0.495, H * 0.028, 14),
      matEstilizado(0xfacc15, 0.45, 0.2)
    );
    faixa.scale.set(1, 1, 0.65);
    faixa.position.y = L_tronco * 0.54;
    tronco.add(faixa);

    const cracha = new THREE.Mesh(
      new THREE.BoxGeometry(H * 0.036, H * 0.024, 0.01),
      matEstilizado(0xf8fafc, 0.6)
    );
    cracha.position.set(-largOmbroTotal * 0.22, L_tronco * 0.74, -H * 0.092);
    tronco.add(cracha);
  } else if (ehVelho) {
    const colete = criarTorsoEstilizado(
      L_tronco * 0.92,
      largOmbroTotal * 1.03,
      largCinturaTotal * 1.03,
      H * 0.180,
      matEstilizado(0x4a3525, 0.92, 0.02),
      false
    );
    tronco.add(colete);
  }

  if (!ehCriatura) {
    const gola = new THREE.Mesh(
      new THREE.CylinderGeometry(H * 0.048, H * 0.060, H * 0.032, 12),
      matRoupa
    );
    gola.position.y = L_tronco - 0.005;
    tronco.add(gola);
  }

  if (comMochila) {
    const mochila = new THREE.Mesh(
      new THREE.BoxGeometry(H * 0.18, H * 0.22, H * 0.12),
      matEstilizado(0x991b1b, 0.82, 0.08)
    );
    mochila.position.set(0, L_tronco * 0.56, H * 0.11);
    mochila.castShadow = true;
    tronco.add(mochila);
  }

  // 3. PESCOCO E CABECA OVAL ESTILIZADA (rosto aberto + cabelo 3D em relevo no topo/tras)
  const pescoco = new THREE.Group();
  pescoco.position.set(0, L_tronco - 0.01, 0);
  tronco.add(pescoco);

  const pescocoMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(H * 0.034, H * 0.040, L_pescoco + 0.025, 12),
    matPele
  );
  pescocoMesh.position.y = L_pescoco * 0.5;
  pescocoMesh.castShadow = true;
  pescoco.add(pescocoMesh);

  const cabeca = new THREE.Group();
  cabeca.position.set(0, L_pescoco + 0.004, 0);
  pescoco.add(cabeca);

  // Cabeca em formato OVAL limpo
  const rCab = H_cabeca * 0.48;
  const cranio = new THREE.Mesh(new THREE.SphereGeometry(rCab, 20, 16), matCabeca);
  cranio.scale.set(0.88, 1.14, 0.86);
  cranio.position.set(0, H_cabeca * 0.52, 0);
  cranio.rotation.y = Math.PI / 2;
  cranio.castShadow = true;
  cranio.receiveShadow = true;
  cabeca.add(cranio);

  // Cabelos em relevo posicionados apenas no topo e atras (sem cobrir o rosto oval!)
  if (ehMulher) {
    // Topo do cabelo recuado para deixar toda a frente do rosto oval branco livre
    const topoCabelo = new THREE.Mesh(
      new THREE.SphereGeometry(rCab * 1.04, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.44),
      matCabelo
    );
    topoCabelo.scale.set(0.90, 1.12, 0.92);
    topoCabelo.position.set(0, H_cabeca * 0.56, rCab * 0.14);
    topoCabelo.rotation.x = -0.22;
    topoCabelo.castShadow = true;
    cabeca.add(topoCabelo);

    // Cabelo longo caindo pelas costas
    const cabeloTras = new THREE.Mesh(
      new THREE.CylinderGeometry(rCab * 0.84, rCab * 1.06, H * 0.23, 12, 1, false, -Math.PI * 0.52, Math.PI * 1.04),
      matCabelo
    );
    cabeloTras.position.set(0, H_cabeca * 0.04, rCab * 0.14);
    cabeloTras.castShadow = true;
    cabeca.add(cabeloTras);

    // Mechas finas atras das orelhas (nao invadem o rosto)
    [-1, 1].forEach((lado) => {
      const mecha = new THREE.Mesh(new THREE.CapsuleGeometry(rCab * 0.18, H * 0.16, 4, 8), matCabelo);
      mecha.position.set(lado * rCab * 0.82, H_cabeca * 0.12, rCab * 0.08);
      mecha.rotation.z = lado * 0.06;
      mecha.castShadow = true;
      cabeca.add(mecha);
    });
  } else if (ehVelho) {
    const matPalha = matEstilizado(0xc29b61, 0.90, 0.02);
    const abaChapeu = new THREE.Mesh(new THREE.CylinderGeometry(rCab * 1.95, rCab * 2.05, 0.016, 18), matPalha);
    abaChapeu.position.set(0, H_cabeca * 0.86, 0.02);
    abaChapeu.rotation.x = -0.10;
    abaChapeu.castShadow = true;

    const copaChapeu = new THREE.Mesh(new THREE.CylinderGeometry(rCab * 0.82, rCab * 1.02, H_cabeca * 0.46, 14), matPalha);
    copaChapeu.position.set(0, H_cabeca * 1.08, 0.03);
    copaChapeu.rotation.x = -0.10;
    copaChapeu.castShadow = true;

    const fitaChapeu = new THREE.Mesh(new THREE.CylinderGeometry(rCab * 1.03, rCab * 1.03, 0.022, 14), matEstilizado(0x3b2314, 0.8));
    fitaChapeu.position.set(0, H_cabeca * 0.89, 0.025);
    fitaChapeu.rotation.x = -0.10;

    cabeca.add(abaChapeu, copaChapeu, fitaChapeu);
  } else if (ehFrentista) {
    // Cabelo curto apenas na nuca e laterais inferiores (testa e sobrancelhas 100% livres)
    const cabeloNuca = new THREE.Mesh(
      new THREE.SphereGeometry(rCab * 1.018, 20, 12, -0.06, Math.PI + 0.12, Math.PI * 0.30, Math.PI * 0.42),
      matCabelo
    );
    cabeloNuca.scale.set(0.89, 1.14, 0.87);
    cabeloNuca.position.set(0, H_cabeca * 0.52, 0);
    cabeca.add(cabeloNuca);

    // Bone completo do frentista posicionado mais alto (mostrando toda a testa e as sobrancelhas)
    const boneGrupo = new THREE.Group();
    boneGrupo.position.set(0, H_cabeca * 0.62, 0);
    boneGrupo.rotation.x = 0.08; // Leve inclinacao para tras deixando a testa livre

    const matBone = matEstilizado(0x1e40af, 0.72, 0.06);
    const matAba = matEstilizado(0x172554, 0.76, 0.08);
    const matDetalhe = matEstilizado(0xfacc15, 0.50, 0.15);

    // Copa estruturada do bone (thetaLength reduzido para 0.36*PI -> fica acima das sobrancelhas)
    const copaBone = new THREE.Mesh(
      new THREE.SphereGeometry(rCab * 1.05, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.36),
      matBone
    );
    copaBone.scale.set(0.92, 1.12, 0.92);
    copaBone.castShadow = true;

    // Pino / botao no topo do bone
    const pinoTopo = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), matAba);
    pinoTopo.position.set(0, rCab * 1.12 * 1.05, 0);

    // Emblema frontal amarelo no bone
    const emblema = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.022, 0.012), matDetalhe);
    emblema.position.set(0, rCab * 0.62, -rCab * 0.86);
    emblema.rotation.x = -0.35;

    // Tira de ajuste na parte de tras do bone (+Z)
    const tiraTras = new THREE.Mesh(
      new THREE.TorusGeometry(rCab * 0.84, 0.008, 6, 14, Math.PI * 0.55),
      matAba
    );
    tiraTras.rotation.x = Math.PI / 2;
    tiraTras.rotation.z = Math.PI * 0.225;
    tiraTras.position.set(0, rCab * 0.44, 0);

    // Aba frontal curva apontando claramente para frente (-Z) acima das sobrancelhas
    const yBordaBone = rCab * 1.12 * 1.05 * Math.cos(Math.PI * 0.36);
    const abaCurva = new THREE.Mesh(
      new THREE.CylinderGeometry(rCab * 0.96, rCab * 1.04, 0.014, 20, 1, false, Math.PI * 0.62, Math.PI * 0.76),
      matAba
    );
    abaCurva.scale.set(0.96, 1.0, 1.38);
    abaCurva.position.set(0, yBordaBone - 0.004, -rCab * 0.36);
    abaCurva.rotation.x = 0.12;
    abaCurva.castShadow = true;

    boneGrupo.add(copaBone, pinoTopo, emblema, tiraTras, abaCurva);
    cabeca.add(boneGrupo);
  } else if (!ehCriatura) {
    // Corte militar alto: linha frontal elevada (theta = 0.33*PI) deixando testa e sobrancelhas 100% visiveis
    const topoMilitar = new THREE.Mesh(
      new THREE.SphereGeometry(rCab * 1.032, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.33),
      matCabelo
    );
    topoMilitar.scale.set(0.90, 1.15, 0.88);
    topoMilitar.position.set(0, H_cabeca * 0.55, 0.005);
    topoMilitar.rotation.x = 0.14;
    topoMilitar.castShadow = true;

    const nucaMilitar = new THREE.Mesh(
      new THREE.SphereGeometry(rCab * 1.030, 24, 14, -0.04, Math.PI + 0.08, Math.PI * 0.24, Math.PI * 0.46),
      matCabelo
    );
    nucaMilitar.scale.set(0.90, 1.15, 0.88);
    nucaMilitar.position.set(0, H_cabeca * 0.53, 0);
    nucaMilitar.castShadow = true;

    cabeca.add(topoMilitar, nucaMilitar);
  }

  // 4. BRACOS CONTINUOS
  const matManga = matRoupa;
  const matAntebraco = (ehFrentista || ehVelho) ? matPele : matRoupa;

  function criarBraco(lado) {
    const ombro = new THREE.Group();
    ombro.position.set(lado * xOmbro, L_tronco * 0.86, 0);
    tronco.add(ombro);

    const rOmbro = ehMulher ? H * 0.032 : H * 0.039;
    const rCotovelo = ehMulher ? H * 0.026 : H * 0.032;
    const rPunho = ehMulher ? H * 0.020 : H * 0.024;

    const bracoSup = criarMembroEstilizado(rOmbro, rCotovelo, L_braco, matManga, 0.95, 12);
    ombro.add(bracoSup);

    const cotovelo = new THREE.Group();
    cotovelo.position.set(0, -L_braco, 0);
    ombro.add(cotovelo);

    const antebraco = criarMembroEstilizado(rCotovelo * 0.94, rPunho, L_antebraco, matAntebraco, 0.92, 12);
    cotovelo.add(antebraco);

    const punho = new THREE.Group();
    punho.position.set(0, -L_antebraco, 0);
    cotovelo.add(punho);

    const palma = new THREE.Mesh(new THREE.CapsuleGeometry(rPunho * 0.92, L_mao * 0.60, 4, 8), matPele);
    palma.scale.set(0.75, 1.0, 1.15);
    palma.position.y = -L_mao * 0.45;
    palma.castShadow = true;
    punho.add(palma);

    return { ombro, cotovelo, punho, palma };
  }

  const bracoE = criarBraco(-1);
  const bracoD = criarBraco(1);

  let lanterna = null;
  let alvoLanterna = null;
  let grupoLanterna = null;
  if (comLanterna) {
    grupoLanterna = new THREE.Group();
    grupoLanterna.position.set(0, -L_mao * 0.50, -0.04);
    const corpoLant = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.016, 0.15, 8), matEstilizado(0x1e293b, 0.5, 0.7));
    corpoLant.rotation.x = Math.PI / 2;
    grupoLanterna.add(corpoLant);

    lanterna = new THREE.SpotLight(0xe0f2fe, 80, 36, Math.PI / 4.8, 0.45, 1.0);
    lanterna.position.set(0, 0, -0.08);
    alvoLanterna = new THREE.Object3D();
    if (scene) scene.add(alvoLanterna);
    lanterna.target = alvoLanterna;
    grupoLanterna.add(lanterna);
    bracoD.punho.add(grupoLanterna);
  }

  // 5. PERNAS CONTINUAS
  function criarPerna(lado) {
    const coxa = new THREE.Group();
    coxa.position.set(lado * largQuadrilEixo, 0, 0);
    quadril.add(coxa);

    const rCoxa = ehMulher ? H * 0.042 : H * 0.048;
    const rJoelho = ehMulher ? H * 0.032 : H * 0.036;
    const rTornozelo = ehMulher ? H * 0.024 : H * 0.027;

    const coxaMesh = criarMembroEstilizado(rCoxa, rJoelho, L_coxa, matCalca, 1.04, 12);
    coxa.add(coxaMesh);

    const joelho = new THREE.Group();
    joelho.position.set(0, -L_coxa, 0);
    coxa.add(joelho);

    const canelaMesh = criarMembroEstilizado(rJoelho * 0.96, rTornozelo, L_canela, matCalca, 1.02, 12);
    joelho.add(canelaMesh);

    const tornozelo = new THREE.Group();
    tornozelo.position.set(0, -L_canela, 0);
    joelho.add(tornozelo);

    const pe = new THREE.Mesh(new THREE.CapsuleGeometry(H * 0.024, H * 0.075, 4, 8), matBota);
    pe.rotation.x = Math.PI / 2;
    pe.scale.set(1.05, 1.0, 0.85);
    pe.position.set(0, -altPe * 0.55, -H * 0.030);
    pe.castShadow = true;
    pe.receiveShadow = true;
    tornozelo.add(pe);

    return { coxa, joelho, tornozelo };
  }

  const pernaE = criarPerna(-1);
  const pernaD = criarPerna(1);

  const personagem = {
    tipo,
    ehCriatura,
    ehMulher,
    ehVelho,
    ehFrentista,
    raiz,
    quadril,
    tronco,
    pescoco,
    cabeca,
    matCabeca,
    texturasRosto,
    expressaoAtual: "neutro",
    bracoE,
    bracoD,
    pernaE,
    pernaD,
    grupoLanterna,
    lanterna,
    alvoLanterna,
    comLanterna,
    alturaAlvo: H,
    medidas: {
      altPe,
      L_canela,
      L_coxa,
      altQuadril,
      L_tronco,
      L_pescoco,
      H_cabeca,
      L_braco,
      L_antebraco,
      L_mao
    },
    pronto: Promise.resolve(true)
  };

  aplicarPosturaParada(personagem, 0);
  return personagem;
}

export function obterPosicaoCabecaMundo(p, destino = new THREE.Vector3()) {
  p.raiz.updateMatrixWorld(true);
  p.cabeca.getWorldPosition(destino);
  destino.y += p.medidas.H_cabeca * 0.50;
  return destino;
}

export function aplicarExpressao(p, expressao = "neutro", t = 0, falando = false) {
  if (!p.matCabeca || !p.texturasRosto || p.ehMulher || p.ehCriatura) return;
  const bocaAberta = falando && Math.sin(t * 18) > 0;
  const chave = bocaAberta ? "falando" : (p.texturasRosto[expressao] ? expressao : "neutro");
  if (p.expressaoAtual !== chave) {
    p.matCabeca.map = p.texturasRosto[chave];
    p.matCabeca.needsUpdate = true;
    p.expressaoAtual = chave;
  }
}

// Regra da mao direita no eixo X:
//  +rx dobra o antebraco para FRENTE (-Z), fazendo o COTOVELO apontar para TRAS (+Z)!
export function aplicarPosturaParada(p, t = 0) {
  const { altQuadril } = p.medidas;
  const resp = Math.sin(t * 2.4) * 0.014;
  const curvaturaVelho = p.ehVelho ? -0.14 : 0;

  p.quadril.position.set(0, altQuadril + Math.sin(t * 2.4) * 0.004, 0);
  p.quadril.rotation.set(0, 0, 0);

  p.tronco.rotation.set(curvaturaVelho + resp, 0, 0);
  p.pescoco.rotation.set(-curvaturaVelho * 0.7, 0, 0);

  p.bracoE.ombro.rotation.set(0.03 - curvaturaVelho * 0.5, 0, -0.07 - resp * 0.4);
  p.bracoE.cotovelo.rotation.set(p.ehVelho ? 0.24 : 0.14, 0, 0);
  p.bracoE.punho.rotation.set(0, 0, 0);

  p.bracoD.ombro.rotation.set(p.comLanterna ? 0.55 : (0.03 - curvaturaVelho * 0.5), 0, 0.07 + resp * 0.4);
  p.bracoD.cotovelo.rotation.set(p.comLanterna ? 0.45 : (p.ehVelho ? 0.24 : 0.14), 0, 0);
  p.bracoD.punho.rotation.set(0, 0, 0);

  p.pernaE.coxa.rotation.set(0, 0, 0.02);
  p.pernaE.joelho.rotation.set(0, 0, 0);
  p.pernaE.tornozelo.rotation.set(0, 0, -0.02);

  p.pernaD.coxa.rotation.set(0, 0, -0.02);
  p.pernaD.joelho.rotation.set(0, 0, 0);
  p.pernaD.tornozelo.rotation.set(0, 0, 0.02);

  if (p.comLanterna && p.grupoLanterna && p.alvoLanterna) {
    p.raiz.updateMatrixWorld(true);
    p.grupoLanterna.lookAt(p.alvoLanterna.position);
  }
}

// Mulher de cocoras chorando com maos na cabeca e cotovelos apontando para tras/baixo
export function animarFiguraAgachada(p, t, progressoLevantar = 0) {
  const { altPe, L_canela, L_coxa } = p.medidas;
  const u = Math.max(0, Math.min(1, progressoLevantar));
  const s = u * u * (3 - 2 * u);
  const agachado = 1 - s;

  const rxCoxa = agachado * 1.96;
  const rxJoelho = -agachado * 2.46;
  const rxTornozelo = -(rxCoxa + rxJoelho);

  const yQuadril = altPe + L_canela * Math.cos(rxCoxa + rxJoelho) + L_coxa * Math.cos(rxCoxa);
  const zQuadril = agachado * 0.14;

  p.quadril.position.set(0, yQuadril, zQuadril);
  p.quadril.rotation.set(0, 0, 0);

  p.pernaE.coxa.rotation.set(rxCoxa, agachado * 0.20, 0.03);
  p.pernaE.joelho.rotation.set(rxJoelho, 0, 0);
  p.pernaE.tornozelo.rotation.set(rxTornozelo, 0, -0.03);

  p.pernaD.coxa.rotation.set(rxCoxa, -agachado * 0.20, -0.03);
  p.pernaD.joelho.rotation.set(rxJoelho, 0, 0);
  p.pernaD.tornozelo.rotation.set(rxTornozelo, 0, 0.03);

  const choro = agachado * Math.sin(t * 15) * 0.042;
  const resp = s * Math.sin(t * 2.4) * 0.012;
  p.tronco.rotation.set(-agachado * 0.48 + choro + resp, 0, 0);
  p.pescoco.rotation.set(-agachado * 0.15, 0, 0);

  // Cotovelos dobram para cima/frente (+rx) com a ponta do cotovelo voltada para baixo/tras
  const ombroRx = THREE.MathUtils.lerp(1.15, 0.03, s);
  const ombroRy = THREE.MathUtils.lerp(-0.24, 0.0, s);
  const ombroRz = THREE.MathUtils.lerp(0.14, -0.06, s);
  const cotoveloRx = THREE.MathUtils.lerp(1.92, 0.12, s);
  const punhoRx = THREE.MathUtils.lerp(0.25, 0.0, s);

  p.bracoE.ombro.rotation.set(ombroRx, ombroRy, ombroRz);
  p.bracoE.cotovelo.rotation.set(cotoveloRx, 0, 0);
  p.bracoE.punho.rotation.set(punhoRx, 0, -agachado * 0.20);

  p.bracoD.ombro.rotation.set(ombroRx, -ombroRy, -ombroRz);
  p.bracoD.cotovelo.rotation.set(cotoveloRx, 0, 0);
  p.bracoD.punho.rotation.set(punhoRx, 0, agachado * 0.20);
}

const _volanteEsq = new THREE.Vector3();
const _volanteDir = new THREE.Vector3();

const _manoplaEsq = new THREE.Vector3();
const _manoplaDir = new THREE.Vector3();
const _pedaleiraEsq = new THREE.Vector3();
const _pedaleiraDir = new THREE.Vector3();
const _assentoMoto = new THREE.Vector3();

// Piloto sentado na moto: quadril apoiado no banco, pernas flexionadas com pes nas pedaleiras e maos estendidas no guidao
export function animarPilotoMoto(p, t, moto = null) {
  const { L_braco, L_antebraco, L_coxa, L_canela, altPe } = p.medidas;
  const vib = Math.sin(t * 42) * 0.003;

  if (moto && moto.userData.ancoras) {
    moto.updateMatrixWorld(true);
    moto.userData.ancoras.assento.getWorldPosition(_assentoMoto);
    p.raiz.worldToLocal(_assentoMoto);
    p.quadril.position.set(_assentoMoto.x, _assentoMoto.y + vib, _assentoMoto.z);
  } else {
    p.quadril.position.set(0, 0.65 + vib, 0.10);
  }
  p.quadril.rotation.set(0, 0, 0);

  // Tronco inclinado naturalmente para frente em direcao ao tanque/guidao
  p.tronco.rotation.set(-0.22 + vib, 0, 0);
  p.pescoco.rotation.set(0.16, 0, 0);

  if (moto && moto.userData.ancoras) {
    p.raiz.updateMatrixWorld(true);

    // 1. Pernas flexionadas: IK do quadril -> joelho -> tornozelo ate as pedaleiras (joelhos apontando para frente -Z e leve abertura lateral)
    moto.userData.ancoras.pedaleiraEsq.getWorldPosition(_pedaleiraEsq);
    moto.userData.ancoras.pedaleiraDir.getWorldPosition(_pedaleiraDir);
    _pedaleiraEsq.y += altPe * 0.85;
    _pedaleiraDir.y += altPe * 0.85;

    resolverIKMembroExato(p.pernaE.coxa, p.pernaE.joelho, _pedaleiraEsq, L_coxa, L_canela, new THREE.Vector3(-0.32, 0.15, -0.95));
    resolverIKMembroExato(p.pernaD.coxa, p.pernaD.joelho, _pedaleiraDir, L_coxa, L_canela, new THREE.Vector3(0.32, 0.15, -0.95));

    // Nivela as botas horizontalmente sobre as pedaleiras
    const somaE = p.pernaE.coxa.rotation.x + p.pernaE.joelho.rotation.x;
    const somaD = p.pernaD.coxa.rotation.x + p.pernaD.joelho.rotation.x;
    p.pernaE.tornozelo.rotation.set(-somaE, 0, 0.15);
    p.pernaD.tornozelo.rotation.set(-somaD, 0, -0.15);

    // 2. Maos estendidas e travadas nas manoplas do guidao
    moto.userData.ancoras.manoplaEsq.getWorldPosition(_manoplaEsq);
    moto.userData.ancoras.manoplaDir.getWorldPosition(_manoplaDir);

    resolverIKBracoExato(p.bracoE.ombro, p.bracoE.cotovelo, _manoplaEsq, L_braco, L_antebraco + 0.02, -1);
    resolverIKBracoExato(p.bracoD.ombro, p.bracoD.cotovelo, _manoplaDir, L_braco, L_antebraco + 0.02, 1);

    p.bracoE.punho.rotation.set(0.28, 0, 0);
    p.bracoD.punho.rotation.set(0.28, 0, 0);
  }
}

export function animarMotoristaCarro(p, t, carro = null) {
  const { L_braco, L_antebraco } = p.medidas;
  const vib = Math.sin(t * 38) * 0.002;

  p.quadril.position.set(0, 0.56 + vib, 0);
  p.quadril.rotation.set(0, 0, 0);

  p.tronco.rotation.set(0.08 + vib, 0, 0);
  p.pescoco.rotation.set(-0.06, 0, 0);

  p.pernaE.coxa.rotation.set(1.32, 0.08, 0.06);
  p.pernaE.joelho.rotation.set(-1.35, 0, 0);
  p.pernaE.tornozelo.rotation.set(0.18, 0, 0);

  p.pernaD.coxa.rotation.set(1.32, -0.06, -0.06);
  p.pernaD.joelho.rotation.set(-1.28, 0, 0);
  p.pernaD.tornozelo.rotation.set(0.22, 0, 0);

  if (carro && carro.userData.ancoras) {
    carro.updateMatrixWorld(true);
    p.raiz.updateMatrixWorld(true);

    carro.userData.ancoras.volanteEsq.getWorldPosition(_volanteEsq);
    carro.userData.ancoras.volanteDir.getWorldPosition(_volanteDir);

    resolverIKBracoExato(p.bracoE.ombro, p.bracoE.cotovelo, _volanteEsq, L_braco, L_antebraco + 0.02, -1);
    resolverIKBracoExato(p.bracoD.ombro, p.bracoD.cotovelo, _volanteDir, L_braco, L_antebraco + 0.02, 1);

    p.bracoE.punho.rotation.set(0.2, 0, 0);
    p.bracoD.punho.rotation.set(0.2, 0, 0);
  }
}

export function animarCaminhada(p, t, andando = true, freq = 6.5, pesoSuave = 1.0) {
  if (!andando || pesoSuave <= 0.02) {
    aplicarPosturaParada(p, t);
    return 0;
  }

  const { altQuadril } = p.medidas;
  const correndo = freq >= 9.5;
  const fase = t * freq;
  const ampPerna = (correndo ? 0.78 : 0.46) * pesoSuave;
  const ampBraco = (correndo ? 0.82 : 0.40) * pesoSuave;

  const s = Math.sin(fase);
  const cE = Math.max(0, Math.cos(fase));
  const cD = Math.max(0, -Math.cos(fase));

  const quiqueY = Math.abs(Math.sin(fase)) * (correndo ? 0.030 : 0.014) * pesoSuave;
  p.quadril.position.set(0, altQuadril - quiqueY, 0);
  p.quadril.rotation.set(0, s * 0.05 * pesoSuave, 0);

  p.tronco.rotation.set((correndo ? -0.20 : -0.05) * pesoSuave, -s * 0.06 * pesoSuave, 0);
  p.pescoco.rotation.set((correndo ? 0.12 : 0.04) * pesoSuave, 0, 0);

  const rxCoxaE = s * ampPerna;
  const rxJoelhoE = -cE * ampPerna * 1.25;
  p.pernaE.coxa.rotation.set(rxCoxaE, 0, 0.02);
  p.pernaE.joelho.rotation.set(rxJoelhoE, 0, 0);
  p.pernaE.tornozelo.rotation.set(-(rxCoxaE + rxJoelhoE) * 0.65, 0, -0.02);

  const rxCoxaD = -s * ampPerna;
  const rxJoelhoD = -cD * ampPerna * 1.25;
  p.pernaD.coxa.rotation.set(rxCoxaD, 0, -0.02);
  p.pernaD.joelho.rotation.set(rxJoelhoD, 0, 0);
  p.pernaD.tornozelo.rotation.set(-(rxCoxaD + rxJoelhoD) * 0.65, 0, 0.02);

  // Cotovelo dobra positivamente (+rx) levando a mao para frente e o cotovelo para tras
  p.bracoE.ombro.rotation.set(-s * ampBraco, 0, -0.07);
  p.bracoE.cotovelo.rotation.set((correndo ? 0.85 : 0.24) + Math.max(0, -s) * 0.32 * pesoSuave, 0, 0);
  p.bracoE.punho.rotation.set(0, 0, 0);

  if (p.comLanterna) {
    p.bracoD.ombro.rotation.set(0.55 + s * 0.08 * pesoSuave, 0, 0.07);
    p.bracoD.cotovelo.rotation.set(0.45, 0, 0);
  } else {
    p.bracoD.ombro.rotation.set(s * ampBraco, 0, 0.07);
    p.bracoD.cotovelo.rotation.set((correndo ? 0.85 : 0.24) + Math.max(0, s) * 0.32 * pesoSuave, 0, 0);
  }
  p.bracoD.punho.rotation.set(0, 0, 0);

  if (p.comLanterna && p.grupoLanterna && p.alvoLanterna) {
    p.raiz.updateMatrixWorld(true);
    p.grupoLanterna.lookAt(p.alvoLanterna.position);
  }

  return -quiqueY;
}

export function executarAnimacaoPersonagem(p, nomeAnimacao, t, extras = {}) {
  p.cabeca.rotation.set(0, 0, 0);
  p.raiz.position.set(0, 0, 0);

  switch (nomeAnimacao) {
    case "andando":
      animarCaminhada(p, t, true, 6.2, 1.0);
      break;
    case "correndo":
      animarCaminhada(p, t, true, 10.5, 1.0);
      break;
    case "pilotando_moto":
      animarPilotoMoto(p, t, extras.moto || null);
      break;
    case "dirigindo":
      animarMotoristaCarro(p, t, extras.carro || null);
      break;
    case "cocoras_chorando":
      animarFiguraAgachada(p, t, 0.0);
      break;
    case "levantando": {
      const ciclo = t % 5.5;
      const prog = ciclo < 1.0 ? 0 : ciclo < 4.0 ? (ciclo - 1.0) / 3.0 : 1.0;
      animarFiguraAgachada(p, t, prog);
      if (prog > 0.85) {
        p.cabeca.rotation.y = Math.sin((prog - 0.85) * 10) * 0.35;
      }
      break;
    }
    case "apontando": {
      aplicarPosturaParada(p, t);
      const pulso = Math.sin(t * 4) * 0.04;
      p.tronco.rotation.y = -0.18;
      p.cabeca.rotation.y = 0.14;
      p.bracoD.ombro.rotation.set(1.42 + pulso, -0.15, 0.08);
      p.bracoD.cotovelo.rotation.set(0.18, 0, 0);
      break;
    }
    case "assustado": {
      aplicarPosturaParada(p, t);
      const tremor = Math.sin(t * 22) * 0.025;
      p.quadril.position.z = 0.08;
      p.tronco.rotation.set(0.18 + tremor, 0, 0);
      p.cabeca.rotation.set(-0.08, Math.sin(t * 5) * 0.12, 0);
      p.bracoE.ombro.rotation.set(0.85, 0.25, -0.22);
      p.bracoE.cotovelo.rotation.set(1.35, 0, 0);
      p.bracoD.ombro.rotation.set(0.95, -0.25, 0.22);
      p.bracoD.cotovelo.rotation.set(1.42, 0, 0);
      break;
    }
    case "olhando_redor": {
      aplicarPosturaParada(p, t);
      const varredura = Math.sin(t * 1.8);
      p.tronco.rotation.y = varredura * 0.22;
      p.cabeca.rotation.y = varredura * 0.62;
      p.cabeca.rotation.x = Math.cos(t * 1.8) * 0.08;
      break;
    }
    case "atendendo_balcao": {
      aplicarPosturaParada(p, t);
      const gesto = Math.sin(t * 3.2);
      p.tronco.rotation.set(-0.10, gesto * 0.08, 0);
      p.cabeca.rotation.set(0.05, gesto * 0.15, 0);
      p.bracoE.ombro.rotation.set(0.45, 0.20, -0.15);
      p.bracoE.cotovelo.rotation.set(0.95, 0, 0);
      p.bracoD.ombro.rotation.set(0.68 + gesto * 0.18, -0.18, 0.15);
      p.bracoD.cotovelo.rotation.set(1.10 + gesto * 0.22, 0, 0);
      break;
    }
    case "parado":
    default:
      aplicarPosturaParada(p, t);
      break;
  }
}

import * as THREE from "/node_modules/three/build/three.module.js";

// ============================================================================
// CRIATURA: VISUAL ORIGINAL APROVADO (INTACTO)
// ============================================================================
function criarCriatura({
  corPele = 0x090c12,
  corCasaco = 0x090c12,
  corCalca = 0x090c12,
  corOlho = 0xff2424,
  corCabelo = 0x05070a
}) {
  const raiz = new THREE.Group();
  const matPele = new THREE.MeshStandardMaterial({ color: corPele, roughness: 0.85, flatShading: true });
  const matCasaco = new THREE.MeshStandardMaterial({ color: corCasaco, roughness: 0.88, flatShading: true });
  const matCalca = new THREE.MeshStandardMaterial({ color: corCalca, roughness: 0.9, flatShading: true });
  const matDetalhe = new THREE.MeshStandardMaterial({ color: corCabelo, roughness: 0.92, flatShading: true });

  const quadril = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.22, 0.28), matCalca);
  quadril.position.y = 0.82;
  quadril.castShadow = true;
  raiz.add(quadril);

  const tronco = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.64, 0.32), matCasaco);
  tronco.position.y = 1.24;
  tronco.castShadow = true;
  raiz.add(tronco);

  const cabeca = new THREE.Group();
  cabeca.position.y = 1.78;
  const cranio = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), matPele);
  cranio.castShadow = true;
  cabeca.add(cranio);

  const matOlho = new THREE.MeshBasicMaterial({ color: corOlho });
  const olhoE = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.038, 0.04), matOlho);
  olhoE.position.set(-0.08, 0.02, -0.21);
  const olhoD = olhoE.clone();
  olhoD.position.x = 0.08;

  const sobrancelhaE = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.03), matDetalhe);
  sobrancelhaE.position.set(-0.08, 0.062, -0.215);
  sobrancelhaE.rotation.z = -0.35;
  const sobrancelhaD = sobrancelhaE.clone();
  sobrancelhaD.position.x = 0.08;
  sobrancelhaD.rotation.z = 0.35;

  const boca = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.022, 0.03), matDetalhe);
  boca.position.set(0, -0.085, -0.215);

  cabeca.add(olhoE, olhoD, sobrancelhaE, sobrancelhaD, boca);
  raiz.add(cabeca);

  function criarMembro(larg, alt, mat) {
    const pivo = new THREE.Group();
    const malha = new THREE.Mesh(new THREE.BoxGeometry(larg, alt, larg), mat);
    malha.position.y = -alt / 2;
    malha.castShadow = true;
    pivo.add(malha);
    return pivo;
  }

  const pernaE = { quadrilPivo: criarMembro(0.19, 0.38, matCalca), joelhoPivo: criarMembro(0.17, 0.36, matCalca) };
  pernaE.quadrilPivo.position.set(-0.15, 0.76, 0);
  pernaE.joelhoPivo.position.set(0, -0.38, 0);
  pernaE.quadrilPivo.add(pernaE.joelhoPivo);

  const pernaD = { quadrilPivo: criarMembro(0.19, 0.38, matCalca), joelhoPivo: criarMembro(0.17, 0.36, matCalca) };
  pernaD.quadrilPivo.position.set(0.15, 0.76, 0);
  pernaD.joelhoPivo.position.set(0, -0.38, 0);
  pernaD.quadrilPivo.add(pernaD.joelhoPivo);

  const bracoE = { ombroPivo: criarMembro(0.15, 0.32, matCasaco), cotoveloPivo: criarMembro(0.13, 0.30, matCasaco) };
  bracoE.ombroPivo.position.set(-0.38, 1.50, 0);
  bracoE.cotoveloPivo.position.set(0, -0.32, 0);
  bracoE.ombroPivo.add(bracoE.cotoveloPivo);

  const bracoD = { ombroPivo: criarMembro(0.15, 0.32, matCasaco), cotoveloPivo: criarMembro(0.13, 0.30, matCasaco) };
  bracoD.ombroPivo.position.set(0.38, 1.50, 0);
  bracoD.cotoveloPivo.position.set(0, -0.32, 0);
  bracoD.ombroPivo.add(bracoD.cotoveloPivo);

  raiz.add(pernaE.quadrilPivo, pernaD.quadrilPivo, bracoE.ombroPivo, bracoD.ombroPivo);

  return {
    tipo: "criatura",
    raiz,
    cabeca,
    pernaE,
    pernaD,
    bracoE,
    bracoD,
    comLanterna: false
  };
}

// ============================================================================
// PROTAGONISTA HUMANO: BASE LIMPA, SIMETRICA E SEM BUGS VISUAIS
// ============================================================================
export function criarPersonagem({
  tipo = "humano",
  corPele = 0xdba886,
  corCasaco = 0x2d3f59,
  corCalca = 0x1a2230,
  corOlho = 0xf8fafc,
  corCabelo = 0x171412,
  comLanterna = false,
  comMochila = false,
  scene = null
} = {}) {
  if (tipo === "criatura") {
    return criarCriatura({ corPele, corCasaco, corCalca, corOlho });
  }

  const raiz = new THREE.Group();

  const matPele = new THREE.MeshStandardMaterial({ color: corPele, roughness: 0.78, flatShading: true });
  const matCasaco = new THREE.MeshStandardMaterial({ color: corCasaco, roughness: 0.85, flatShading: true });
  const matDetalheCasaco = new THREE.MeshStandardMaterial({ color: corCasaco, roughness: 0.9, flatShading: true });
  matDetalheCasaco.color.multiplyScalar(0.72);
  const matCamiseta = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9, flatShading: true });

  const matCalca = new THREE.MeshStandardMaterial({ color: corCalca, roughness: 0.88, flatShading: true });
  const matBota = new THREE.MeshStandardMaterial({ color: 0x12100e, roughness: 0.92, flatShading: true });
  const matCabelo = new THREE.MeshStandardMaterial({ color: corCabelo, roughness: 0.88, flatShading: true });

  // 1. Quadril
  const quadril = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.185, 0.20, 8), matCalca);
  quadril.scale.set(1.22, 1, 0.74);
  quadril.position.y = 0.83;
  quadril.castShadow = true;
  raiz.add(quadril);

  // 2. Tronco limpo e proporcional
  const toraxGrupo = new THREE.Group();
  toraxGrupo.position.y = 1.24;

  const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.180, 0.62, 8), matCasaco);
  tronco.scale.set(1.18, 1, 0.72);
  tronco.castShadow = true;
  tronco.receiveShadow = true;
  toraxGrupo.add(tronco);

  // Detalhe frontal limpo da jaqueta
  const camiseta = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.56, 0.02), matCamiseta);
  camiseta.position.set(0, 0.01, -0.155);
  toraxGrupo.add(camiseta);

  const gola = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.13, 0.07, 8), matDetalheCasaco);
  gola.position.y = 0.32;
  toraxGrupo.add(gola);

  if (comMochila) {
    const mochila = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.16), matDetalheCasaco);
    mochila.position.set(0, 0.02, 0.22);
    mochila.castShadow = true;
    toraxGrupo.add(mochila);
  }
  raiz.add(toraxGrupo);

  // 3. Pescoco
  const pescoco = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.076, 0.16, 8), matPele);
  pescoco.position.y = 1.61;
  pescoco.castShadow = true;
  raiz.add(pescoco);

  // 4. Cabeca Low Poly limpa (Dodecaedro proporcionado, rosto 100% visivel)
  const cabeca = new THREE.Group();
  cabeca.position.y = 1.79;

  const cranio = new THREE.Mesh(new THREE.DodecahedronGeometry(0.215, 0), matPele);
  cranio.scale.set(0.86, 1.06, 0.92);
  cranio.castShadow = true;
  cranio.receiveShadow = true;
  cabeca.add(cranio);

  // Calota unica de cabelo low poly cobrindo topo, laterais e nuca inteira sem frestas
  const geoCabelo = new THREE.SphereGeometry(0.232, 10, 8);
  const posCab = geoCabelo.attributes.position;
  for (let i = 0; i < posCab.count; i++) {
    let x = posCab.getX(i);
    let y = posCab.getY(i);
    let z = posCab.getZ(i);

    x *= 0.89;
    z *= 0.96;

    // Na frente (-Z), para na linha da testa acima das sobrancelhas
    if (z < -0.02 && y < 0.072) {
      y = 0.072;
      z *= 0.88;
    }

    // Nas laterais e atras (+Z), desce ate a nuca sem deixar pele exposta
    if (z >= -0.02 && y < -0.105) {
      y = -0.105;
      z *= 0.92;
    }

    posCab.setXYZ(i, x, y, z);
  }
  geoCabelo.computeVertexNormals();

  const cabelo = new THREE.Mesh(geoCabelo, matCabelo);
  cabelo.position.set(0, 0.012, 0.012);
  cabelo.castShadow = true;
  cabeca.add(cabelo);

  // Orelhas
  const orelhaE = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.056, 0.036), matPele);
  orelhaE.position.set(-0.175, -0.005, 0.01);
  const orelhaD = orelhaE.clone();
  orelhaD.position.x = 0.175;
  cabeca.add(orelhaE, orelhaD);

  // Nariz simples e limpo
  const nariz = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.064, 4), matPele);
  nariz.rotation.x = -Math.PI / 2.2;
  nariz.position.set(0, -0.005, -0.195);
  cabeca.add(nariz);

  // Olhos limpos (esclera + pupila)
  const matEsclera = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const matPupila = new THREE.MeshBasicMaterial({ color: 0x0f172a });

  const olhoE = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.028, 0.014), matEsclera);
  olhoE.position.set(-0.062, 0.024, -0.182);
  const olhoD = olhoE.clone();
  olhoD.position.x = 0.062;

  const pupilaE = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.022, 0.016), matPupila);
  pupilaE.position.set(-0.060, 0.024, -0.184);
  const pupilaD = pupilaE.clone();
  pupilaD.position.x = 0.060;

  // Sobrancelhas
  const sobrancelhaE = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.012, 0.016), matCabelo);
  sobrancelhaE.position.set(-0.064, 0.052, -0.184);
  const sobrancelhaD = sobrancelhaE.clone();
  sobrancelhaD.position.x = 0.064;

  // Boca
  const boca = new THREE.Mesh(
    new THREE.BoxGeometry(0.052, 0.014, 0.014),
    new THREE.MeshBasicMaterial({ color: 0x2b1212 })
  );
  boca.position.set(0, -0.082, -0.178);

  cabeca.add(olhoE, olhoD, pupilaE, pupilaD, sobrancelhaE, sobrancelhaD, boca);
  raiz.add(cabeca);

  // 5. Pernas articuladas (preservando os pivos exatos do movimento)
  function criarPernaArticulada(xPos) {
    const quadrilPivo = new THREE.Group();
    quadrilPivo.position.set(xPos, 0.78, 0);

    const coxa = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.072, 0.40, 8), matCalca);
    coxa.position.y = -0.19;
    coxa.castShadow = true;
    quadrilPivo.add(coxa);

    const joelhoPivo = new THREE.Group();
    joelhoPivo.position.set(0, -0.38, 0);

    const canela = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.056, 0.36, 8), matCalca);
    canela.position.y = -0.17;
    canela.castShadow = true;
    joelhoPivo.add(canela);

    const bota = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.23), matBota);
    bota.position.set(0, -0.34, -0.04);
    bota.castShadow = true;
    joelhoPivo.add(bota);

    quadrilPivo.add(joelhoPivo);
    return { quadrilPivo, joelhoPivo };
  }

  // 6. Bracos articulados (preservando os pivos exatos do movimento)
  function criarBracoArticulado(xPos) {
    const ombroPivo = new THREE.Group();
    ombroPivo.position.set(xPos, 1.48, 0);

    const bracoSup = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.060, 0.31, 8), matCasaco);
    bracoSup.position.y = -0.155;
    bracoSup.castShadow = true;
    ombroPivo.add(bracoSup);

    const cotoveloPivo = new THREE.Group();
    cotoveloPivo.position.set(0, -0.31, 0);

    const antebraco = new THREE.Mesh(new THREE.CylinderGeometry(0.060, 0.046, 0.28, 8), matCasaco);
    antebraco.position.y = -0.135;
    antebraco.castShadow = true;
    cotoveloPivo.add(antebraco);

    const mao = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.085, 0.048), matPele);
    mao.position.y = -0.30;
    mao.castShadow = true;
    cotoveloPivo.add(mao);

    ombroPivo.add(cotoveloPivo);
    return { ombroPivo, cotoveloPivo, mao };
  }

  const pernaE = criarPernaArticulada(-0.135);
  const pernaD = criarPernaArticulada(0.135);
  const bracoE = criarBracoArticulado(-0.30);
  const bracoD = criarBracoArticulado(0.30);

  let lanterna = null;
  let alvoLanterna = null;
  if (comLanterna) {
    bracoD.ombroPivo.rotation.x = 0.48;
    bracoD.cotoveloPivo.rotation.x = 0.88;

    const tuboLanterna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.034, 0.24, 8),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, flatShading: true })
    );
    tuboLanterna.rotation.x = Math.PI / 2;
    tuboLanterna.position.set(0, -0.32, -0.08);
    bracoD.cotoveloPivo.add(tuboLanterna);

    const lente = new THREE.Mesh(
      new THREE.CylinderGeometry(0.040, 0.040, 0.018, 8),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    lente.rotation.x = Math.PI / 2;
    lente.position.set(0, -0.32, -0.20);
    bracoD.cotoveloPivo.add(lente);

    lanterna = new THREE.SpotLight(0xe0f2fe, 58, 30, Math.PI / 5.4, 0.48, 1.1);
    lanterna.position.set(0, -0.32, -0.22);
    lanterna.castShadow = true;
    lanterna.shadow.mapSize.set(1024, 1024);

    alvoLanterna = new THREE.Object3D();
    if (scene) scene.add(alvoLanterna);
    lanterna.target = alvoLanterna;
    bracoD.cotoveloPivo.add(lanterna);
  }

  raiz.add(toraxGrupo, pernaE.quadrilPivo, pernaD.quadrilPivo, bracoE.ombroPivo, bracoD.ombroPivo);

  return {
    tipo: "humano",
    raiz,
    toraxGrupo,
    cabeca,
    olhoE,
    olhoD,
    pupilaE,
    pupilaD,
    sobrancelhaE,
    sobrancelhaD,
    boca,
    pernaE,
    pernaD,
    bracoE,
    bracoD,
    lanterna,
    alvoLanterna,
    comLanterna
  };
}

export function aplicarExpressao(p, expressao = "neutro", t = 0, falando = false) {
  if (p.tipo === "criatura") {
    return;
  }

  p.olhoE.scale.set(1, 1, 1);
  p.olhoD.scale.set(1, 1, 1);
  p.pupilaE.scale.set(1, 1, 1);
  p.pupilaD.scale.set(1, 1, 1);

  p.sobrancelhaE.position.y = 0.052;
  p.sobrancelhaD.position.y = 0.052;
  p.sobrancelhaE.rotation.z = 0.04;
  p.sobrancelhaD.rotation.z = -0.04;

  p.boca.scale.set(1, 0.7, 1);
  p.cabeca.rotation.x = 0;

  if (expressao === "tenso") {
    p.olhoE.scale.set(1, 0.72, 1);
    p.olhoD.scale.set(1, 0.72, 1);
    p.sobrancelhaE.position.y = 0.044;
    p.sobrancelhaD.position.y = 0.044;
    p.sobrancelhaE.rotation.z = -0.24;
    p.sobrancelhaD.rotation.z = 0.24;
  } else if (expressao === "assustado") {
    p.olhoE.scale.set(1.18, 1.38, 1);
    p.olhoD.scale.set(1.18, 1.38, 1);
    p.pupilaE.scale.set(0.75, 0.75, 1);
    p.pupilaD.scale.set(0.75, 0.75, 1);
    p.sobrancelhaE.position.y = 0.062;
    p.sobrancelhaD.position.y = 0.062;
    p.sobrancelhaE.rotation.z = 0.28;
    p.sobrancelhaD.rotation.z = -0.28;
    const suspiro = 2.1 + Math.sin(t * 14) * 0.25;
    p.boca.scale.set(0.85, suspiro, 1);
    p.cabeca.rotation.x = -0.05;
  } else if (expressao === "sombrio") {
    p.olhoE.scale.set(1, 0.65, 1);
    p.olhoD.scale.set(1, 0.65, 1);
    p.sobrancelhaE.rotation.z = -0.30;
    p.sobrancelhaD.rotation.z = 0.30;
  }

  if (falando) {
    const fala = 0.7 + Math.abs(Math.sin(t * 19)) * 1.8;
    p.boca.scale.set(0.95, fala, 1);
  }
}

export function animarCaminhada(p, t, andando = true, freq = 6.5) {
  if (p.toraxGrupo) {
    p.toraxGrupo.position.y = 1.24 + Math.sin(t * 2.6) * 0.012;
  }

  if (!andando) {
    p.pernaE.quadrilPivo.rotation.x = 0;
    p.pernaD.quadrilPivo.rotation.x = 0;
    p.pernaE.joelhoPivo.rotation.x = -0.06;
    p.pernaD.joelhoPivo.rotation.x = -0.06;
    p.bracoE.ombroPivo.rotation.x = 0.05;
    p.bracoE.cotoveloPivo.rotation.x = 0.18;
    if (!p.comLanterna) {
      p.bracoD.ombroPivo.rotation.x = 0.05;
      p.bracoD.cotoveloPivo.rotation.x = 0.18;
    }
    return 0;
  }

  const fase = t * freq;
  const balanco = Math.sin(fase) * 0.50;

  p.pernaE.quadrilPivo.rotation.x = balanco;
  p.pernaD.quadrilPivo.rotation.x = -balanco;

  p.pernaE.joelhoPivo.rotation.x = -Math.max(0, Math.sin(fase)) * 0.92 - 0.05;
  p.pernaD.joelhoPivo.rotation.x = -Math.max(0, -Math.sin(fase)) * 0.92 - 0.05;

  p.bracoE.ombroPivo.rotation.x = -balanco * 0.72;
  p.bracoE.cotoveloPivo.rotation.x = 0.25 + Math.max(0, -balanco) * 0.35;

  if (!p.comLanterna) {
    p.bracoD.ombroPivo.rotation.x = balanco * 0.72;
    p.bracoD.cotoveloPivo.rotation.x = 0.25 + Math.max(0, balanco) * 0.35;
  }

  return Math.abs(Math.cos(fase)) * 0.042;
}
import * as THREE from "/node_modules/three/build/three.module.js";

// ============================================================================
// CRIATURA: VISUAL ORIGINAL LIMPO (SEM CAPUZ)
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
// PROTAGONISTA HUMANO: GEOMETRIA FACETADA SIMETRICA E EXPRESSIVA
// ============================================================================
function criarCabecaEstilizada(matPele, matNariz, matCabelo) {
  const cabeca = new THREE.Group();
  cabeca.position.y = 1.77;

  // 1. Silhueta facial simetrica (testa, macas do rosto, mandibula e queixo definidos)
  const formaRosto = new THREE.Shape();
  formaRosto.moveTo(0, 0.125);
  formaRosto.lineTo(0.088, 0.105);
  formaRosto.lineTo(0.096, 0.025);
  formaRosto.lineTo(0.084, -0.048);
  formaRosto.lineTo(0.044, -0.112);
  formaRosto.lineTo(0, -0.132);
  formaRosto.lineTo(-0.044, -0.112);
  formaRosto.lineTo(-0.084, -0.048);
  formaRosto.lineTo(-0.096, 0.025);
  formaRosto.lineTo(-0.088, 0.105);
  formaRosto.closePath();

  const geoRosto = new THREE.ExtrudeGeometry(formaRosto, {
    steps: 1,
    depth: 0.115,
    bevelEnabled: true,
    bevelThickness: 0.052,
    bevelSize: 0.032,
    bevelSegments: 2
  });
  geoRosto.center();
  // Frente plana do rosto fica em z = -0.1095

  const cranio = new THREE.Mesh(geoRosto, matPele);
  cranio.castShadow = true;
  cranio.receiveShadow = true;
  cabeca.add(cranio);

  // 2. Cabelo Low Poly limpo (cobre todo o topo e nuca, sem invadir os olhos)
  const cabeloGrupo = new THREE.Group();

  // Casco superior cobrindo todo o topo da cabeca (de z = -0.112 ate z = +0.118)
  const topoCabelo = new THREE.Mesh(new THREE.BoxGeometry(0.246, 0.082, 0.232), matCabelo);
  topoCabelo.position.set(0, 0.132, 0.004);
  topoCabelo.castShadow = true;
  cabeloGrupo.add(topoCabelo);

  // Franja chanfrada na testa (para em y = 0.074, bem acima das sobrancelhas)
  const formaTopete = new THREE.Shape();
  formaTopete.moveTo(-0.104, 0.074);
  formaTopete.lineTo(-0.096, 0.145);
  formaTopete.lineTo(-0.015, 0.172);
  formaTopete.lineTo(0.092, 0.155);
  formaTopete.lineTo(0.104, 0.082);
  formaTopete.lineTo(0.032, 0.094);
  formaTopete.lineTo(-0.032, 0.078);
  formaTopete.closePath();

  const geoTopete = new THREE.ExtrudeGeometry(formaTopete, {
    steps: 1,
    depth: 0.145,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.020,
    bevelSegments: 2
  });
  geoTopete.center();
  const topete = new THREE.Mesh(geoTopete, matCabelo);
  topete.position.set(0, 0.042, -0.015);
  topete.castShadow = true;
  cabeloGrupo.add(topete);

  // Nuca recuada apenas na metade traseira da cabeca (z > 0.015, nunca encosta no rosto)
  const nuca = new THREE.Mesh(new THREE.BoxGeometry(0.236, 0.225, 0.105), matCabelo);
  nuca.position.set(0, 0.025, 0.068);
  nuca.castShadow = true;
  cabeloGrupo.add(nuca);

  // Costeletas finas nas laterais atras das orelhas/olhos
  const costeletaE = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.095, 0.045), matCabelo);
  costeletaE.position.set(-0.120, 0.045, 0.005);
  const costeletaD = costeletaE.clone();
  costeletaD.position.x = 0.120;
  cabeloGrupo.add(costeletaE, costeletaD);

  cabeca.add(cabeloGrupo);

  // 3. Orelhas simetricas
  const orelhaE = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.056, 0.034), matPele);
  orelhaE.position.set(-0.124, -0.005, 0.008);
  const orelhaD = orelhaE.clone();
  orelhaD.position.x = 0.124;
  cabeca.add(orelhaE, orelhaD);

  // 4. Nariz Low Poly proeminente com sombreamento proprio
  const geoNariz = new THREE.CylinderGeometry(0.008, 0.024, 0.074, 3);
  const nariz = new THREE.Mesh(geoNariz, matNariz);
  nariz.rotation.y = Math.PI;
  nariz.rotation.x = -0.32;
  nariz.position.set(0, -0.004, -0.119);
  nariz.castShadow = true;
  cabeca.add(nariz);

  // 5. Olhos expressivos com palpebra superior movel
  function criarOlho(xPos) {
    const grupo = new THREE.Group();
    grupo.position.set(xPos, 0.024, -0.110);

    const esclera = new THREE.Mesh(
      new THREE.BoxGeometry(0.046, 0.024, 0.005),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc })
    );
    grupo.add(esclera);

    const iris = new THREE.Mesh(
      new THREE.BoxGeometry(0.021, 0.021, 0.006),
      new THREE.MeshBasicMaterial({ color: 0x0f172a })
    );
    iris.position.z = -0.0012;
    grupo.add(iris);

    const palpebra = new THREE.Mesh(
      new THREE.BoxGeometry(0.050, 0.015, 0.008),
      matPele
    );
    palpebra.position.set(0, 0.009, -0.0022);
    grupo.add(palpebra);

    return { grupo, esclera, iris, palpebra };
  }

  const olhoE = criarOlho(-0.048);
  const olhoD = criarOlho(0.048);
  cabeca.add(olhoE.grupo, olhoD.grupo);

  // 6. Sobrancelhas expressivas
  const sobrancelhaE = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.011, 0.010), matCabelo);
  sobrancelhaE.position.set(-0.050, 0.048, -0.113);
  const sobrancelhaD = sobrancelhaE.clone();
  sobrancelhaD.position.x = 0.050;
  cabeca.add(sobrancelhaE, sobrancelhaD);

  // 7. Boca limpa (linha firme em repouso, abre em pavor/fala)
  const boca = new THREE.Mesh(
    new THREE.BoxGeometry(0.046, 0.010, 0.007),
    new THREE.MeshBasicMaterial({ color: 0x261212 })
  );
  boca.position.set(0, -0.075, -0.111);
  cabeca.add(boca);

  return {
    cabeca,
    olhoE,
    olhoD,
    sobrancelhaE,
    sobrancelhaD,
    boca
  };
}

export function criarPersonagem({
  tipo = "humano",
  corPele = 0xe0ac8b,
  corCasaco = 0x2d3a4b,
  corCalca = 0x18202c,
  corOlho = 0xf8fafc,
  corCabelo = 0x161311,
  comLanterna = false,
  comMochila = false,
  scene = null
} = {}) {
  if (tipo === "criatura") {
    return criarCriatura({ corPele, corCasaco, corCalca, corOlho });
  }

  const raiz = new THREE.Group();

  const matPele = new THREE.MeshStandardMaterial({ color: corPele, roughness: 0.78, flatShading: true });
  const matNariz = new THREE.MeshStandardMaterial({ color: corPele, roughness: 0.82, flatShading: true });
  matNariz.color.multiplyScalar(0.91);

  const matCasaco = new THREE.MeshStandardMaterial({ color: corCasaco, roughness: 0.85, flatShading: true });
  const matGola = new THREE.MeshStandardMaterial({ color: corCasaco, roughness: 0.9, flatShading: true });
  matGola.color.multiplyScalar(0.72);
  const matCamiseta = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9, flatShading: true });

  const matCalca = new THREE.MeshStandardMaterial({ color: corCalca, roughness: 0.88, flatShading: true });
  const matCinto = new THREE.MeshStandardMaterial({ color: 0x12100e, roughness: 0.9, flatShading: true });
  const matFivela = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, flatShading: true });
  const matBota = new THREE.MeshStandardMaterial({ color: 0x141210, roughness: 0.9, flatShading: true });
  const matSola = new THREE.MeshStandardMaterial({ color: 0x090807, roughness: 0.95, flatShading: true });
  const matCabelo = new THREE.MeshStandardMaterial({ color: corCabelo, roughness: 0.88, flatShading: true });

  // Quadril e cinto
  const quadril = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.185, 0.20, 10), matCalca);
  quadril.scale.set(1.22, 1, 0.72);
  quadril.position.y = 0.83;
  quadril.castShadow = true;
  raiz.add(quadril);

  const cinto = new THREE.Mesh(new THREE.CylinderGeometry(0.182, 0.182, 0.045, 10), matCinto);
  cinto.scale.set(1.23, 1, 0.74);
  cinto.position.y = 0.93;
  raiz.add(cinto);

  const fivela = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.052, 0.025), matFivela);
  fivela.position.set(0, 0.93, -0.135);
  raiz.add(fivela);

  // Tronco / Jaqueta de investigador esculpida com ExtrudeGeometry
  const toraxGrupo = new THREE.Group();
  toraxGrupo.position.y = 1.24;

  const formaJaqueta = new THREE.Shape();
  formaJaqueta.moveTo(-0.175, -0.29);
  formaJaqueta.lineTo(0.175, -0.29);
  formaJaqueta.lineTo(0.225, 0.25);
  formaJaqueta.lineTo(0.115, 0.305);
  formaJaqueta.lineTo(-0.115, 0.305);
  formaJaqueta.lineTo(-0.225, 0.25);
  formaJaqueta.closePath();

  const geoJaqueta = new THREE.ExtrudeGeometry(formaJaqueta, {
    steps: 1,
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.032,
    bevelSegments: 2
  });
  geoJaqueta.center();

  const tronco = new THREE.Mesh(geoJaqueta, matCasaco);
  tronco.castShadow = true;
  tronco.receiveShadow = true;
  toraxGrupo.add(tronco);

  // Abertura frontal da jaqueta, camiseta e bolsos
  const camiseta = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.02), matCamiseta);
  camiseta.position.set(0, 0.01, -0.132);
  toraxGrupo.add(camiseta);

  const lapelaE = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.56, 0.026), matGola);
  lapelaE.position.set(-0.068, 0.01, -0.135);
  const lapelaD = lapelaE.clone();
  lapelaD.position.x = 0.068;
  toraxGrupo.add(lapelaE, lapelaD);

  const bolsoE = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, 0.022), matGola);
  bolsoE.position.set(-0.135, 0.08, -0.136);
  const bolsoD = bolsoE.clone();
  bolsoD.position.x = 0.135;
  toraxGrupo.add(bolsoE, bolsoD);

  const gola = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.135, 0.075, 10), matGola);
  gola.position.y = 0.32;
  toraxGrupo.add(gola);

  if (comMochila) {
    const mochilaGrupo = new THREE.Group();
    mochilaGrupo.position.set(0, 0.02, 0.19);

    const corpoMochila = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.16), matGola);
    corpoMochila.castShadow = true;
    mochilaGrupo.add(corpoMochila);

    const bolsoMochila = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.20, 0.05), matCinto);
    bolsoMochila.position.set(0, -0.08, 0.09);
    mochilaGrupo.add(bolsoMochila);

    const alcaE = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.44, 0.28), matCinto);
    alcaE.position.set(-0.135, 0.06, -0.15);
    const alcaD = alcaE.clone();
    alcaD.position.x = 0.135;
    mochilaGrupo.add(alcaE, alcaD);

    toraxGrupo.add(mochilaGrupo);
  }
  raiz.add(toraxGrupo);

  // Pescoco
  const pescoco = new THREE.Mesh(new THREE.CylinderGeometry(0.060, 0.076, 0.16, 10), matPele);
  pescoco.position.y = 1.60;
  pescoco.castShadow = true;
  raiz.add(pescoco);

  // Cabeca e expressoes faciais
  const facial = criarCabecaEstilizada(matPele, matNariz, matCabelo);
  raiz.add(facial.cabeca);

  // Perna articulada limpa
  function criarPernaArticulada(xPos) {
    const quadrilPivo = new THREE.Group();
    quadrilPivo.position.set(xPos, 0.78, 0);

    const coxa = new THREE.Mesh(new THREE.CylinderGeometry(0.090, 0.072, 0.40, 10), matCalca);
    coxa.position.y = -0.19;
    coxa.castShadow = true;
    quadrilPivo.add(coxa);

    const joelhoPivo = new THREE.Group();
    joelhoPivo.position.set(0, -0.38, 0);

    const canela = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.056, 0.36, 10), matCalca);
    canela.position.y = -0.17;
    canela.castShadow = true;
    joelhoPivo.add(canela);

    const botaGrupo = new THREE.Group();
    botaGrupo.position.set(0, -0.34, -0.02);

    const canoBota = new THREE.Mesh(new THREE.CylinderGeometry(0.060, 0.066, 0.09, 8), matBota);
    canoBota.position.y = 0.02;
    canoBota.castShadow = true;

    const peBota = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.075, 0.23), matBota);
    peBota.position.set(0, -0.015, -0.045);
    peBota.castShadow = true;

    const sola = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.024, 0.24), matSola);
    sola.position.set(0, -0.052, -0.045);

    botaGrupo.add(canoBota, peBota, sola);
    joelhoPivo.add(botaGrupo);

    quadrilPivo.add(joelhoPivo);
    return { quadrilPivo, joelhoPivo };
  }

  // Braco articulado limpo
  function criarBracoArticulado(xPos, lado) {
    const ombroPivo = new THREE.Group();
    ombroPivo.position.set(xPos, 1.48, 0);

    const ombroCap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.074, 0.07, 10), matCasaco);
    ombroCap.castShadow = true;
    ombroPivo.add(ombroCap);

    const bracoSup = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.060, 0.31, 10), matCasaco);
    bracoSup.position.y = -0.155;
    bracoSup.castShadow = true;
    ombroPivo.add(bracoSup);

    const cotoveloPivo = new THREE.Group();
    cotoveloPivo.position.set(0, -0.31, 0);

    const antebraco = new THREE.Mesh(new THREE.CylinderGeometry(0.060, 0.046, 0.28, 10), matCasaco);
    antebraco.position.y = -0.135;
    antebraco.castShadow = true;
    cotoveloPivo.add(antebraco);

    const maoGrupo = new THREE.Group();
    maoGrupo.position.y = -0.285;

    const palma = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.088, 0.042), matPele);
    palma.position.y = -0.036;
    palma.castShadow = true;

    const polegar = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.042, 0.024), matPele);
    polegar.position.set(-lado * 0.038, -0.026, -0.015);
    polegar.rotation.z = lado * 0.35;

    maoGrupo.add(palma, polegar);
    cotoveloPivo.add(maoGrupo);

    ombroPivo.add(cotoveloPivo);
    return { ombroPivo, cotoveloPivo, mao: maoGrupo };
  }

  const pernaE = criarPernaArticulada(-0.13);
  const pernaD = criarPernaArticulada(0.13);
  const bracoE = criarBracoArticulado(-0.295, -1);
  const bracoD = criarBracoArticulado(0.295, 1);

  let lanterna = null;
  let alvoLanterna = null;
  if (comLanterna) {
    bracoD.ombroPivo.rotation.x = 0.48;
    bracoD.cotoveloPivo.rotation.x = 0.88;

    const tuboLanterna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.034, 0.24, 10),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, flatShading: true })
    );
    tuboLanterna.rotation.x = Math.PI / 2;
    tuboLanterna.position.set(0, -0.32, -0.08);
    bracoD.cotoveloPivo.add(tuboLanterna);

    const lente = new THREE.Mesh(
      new THREE.CylinderGeometry(0.040, 0.040, 0.018, 10),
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
    ...facial,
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

  p.olhoE.palpebra.position.y = 0.009;
  p.olhoD.palpebra.position.y = 0.009;
  p.olhoE.iris.scale.set(1, 1, 1);
  p.olhoD.iris.scale.set(1, 1, 1);

  p.sobrancelhaE.position.y = 0.048;
  p.sobrancelhaD.position.y = 0.048;
  p.sobrancelhaE.rotation.z = 0.04;
  p.sobrancelhaD.rotation.z = -0.04;

  p.boca.scale.set(1.0, 0.75, 1);
  p.cabeca.rotation.x = 0;

  if (expressao === "tenso") {
    p.olhoE.palpebra.position.y = 0.003;
    p.olhoD.palpebra.position.y = 0.003;
    p.sobrancelhaE.position.y = 0.040;
    p.sobrancelhaD.position.y = 0.040;
    p.sobrancelhaE.rotation.z = -0.24;
    p.sobrancelhaD.rotation.z = 0.24;
    p.boca.scale.set(0.88, 0.65, 1);
  } else if (expressao === "assustado") {
    p.olhoE.palpebra.position.y = 0.016;
    p.olhoD.palpebra.position.y = 0.016;
    p.olhoE.iris.scale.set(0.76, 0.76, 1);
    p.olhoD.iris.scale.set(0.76, 0.76, 1);

    p.sobrancelhaE.position.y = 0.056;
    p.sobrancelhaD.position.y = 0.056;
    p.sobrancelhaE.rotation.z = 0.30;
    p.sobrancelhaD.rotation.z = -0.30;

    const tremor = Math.sin(t * 26) * 0.22;
    p.boca.scale.set(0.82, 2.55 + tremor, 1);
    p.cabeca.rotation.x = -0.06;
  } else if (expressao === "sombrio") {
    p.olhoE.palpebra.position.y = 0.002;
    p.olhoD.palpebra.position.y = 0.002;
    p.sobrancelhaE.rotation.z = -0.30;
    p.sobrancelhaD.rotation.z = 0.30;
  }

  if (falando) {
    const fala = 0.75 + Math.abs(Math.sin(t * 19)) * 1.95;
    p.boca.scale.set(0.92, fala, 1);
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
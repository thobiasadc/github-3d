import * as THREE from "/node_modules/three/build/three.module.js";

// ============================================================================
// CONSTRUTOR DA CRIATURA (MANTIDO ANGULAR E SOMBRIO COMO APROVADO)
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
  const matCabelo = new THREE.MeshStandardMaterial({ color: corCabelo, roughness: 0.92, flatShading: true });

  const tronco = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.84, 0.30), matCasaco);
  tronco.position.y = 1.16;
  tronco.castShadow = true;
  raiz.add(tronco);

  const cabeca = new THREE.Group();
  cabeca.position.y = 1.78;
  const cranio = new THREE.Mesh(new THREE.DodecahedronGeometry(0.23, 0), matPele);
  cranio.scale.set(0.88, 1.08, 0.95);
  cranio.castShadow = true;
  cabeca.add(cranio);

  const matOlho = new THREE.MeshBasicMaterial({ color: corOlho });
  const olhoE = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.032, 0.04), matOlho);
  olhoE.position.set(-0.075, 0.025, -0.195);
  const olhoD = olhoE.clone();
  olhoD.position.x = 0.075;

  const sobrancelhaE = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.016, 0.03), matCabelo);
  sobrancelhaE.position.set(-0.075, 0.058, -0.20);
  sobrancelhaE.rotation.z = -0.32;
  const sobrancelhaD = sobrancelhaE.clone();
  sobrancelhaD.position.x = 0.075;
  sobrancelhaD.rotation.z = 0.32;

  const boca = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.015, 0.03), matCabelo);
  boca.position.set(0, -0.08, -0.195);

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

  const pernaE = { quadrilPivo: criarMembro(0.18, 0.40, matCalca), joelhoPivo: criarMembro(0.16, 0.38, matCalca) };
  pernaE.quadrilPivo.position.set(-0.15, 0.76, 0);
  pernaE.joelhoPivo.position.set(0, -0.40, 0);
  pernaE.quadrilPivo.add(pernaE.joelhoPivo);

  const pernaD = { quadrilPivo: criarMembro(0.18, 0.40, matCalca), joelhoPivo: criarMembro(0.16, 0.38, matCalca) };
  pernaD.quadrilPivo.position.set(0.15, 0.76, 0);
  pernaD.joelhoPivo.position.set(0, -0.40, 0);
  pernaD.quadrilPivo.add(pernaD.joelhoPivo);

  const bracoE = { ombroPivo: criarMembro(0.14, 0.34, matCasaco), cotoveloPivo: criarMembro(0.12, 0.32, matCasaco) };
  bracoE.ombroPivo.position.set(-0.36, 1.50, 0);
  bracoE.cotoveloPivo.position.set(0, -0.34, 0);
  bracoE.ombroPivo.add(bracoE.cotoveloPivo);

  const bracoD = { ombroPivo: criarMembro(0.14, 0.34, matCasaco), cotoveloPivo: criarMembro(0.12, 0.32, matCasaco) };
  bracoD.ombroPivo.position.set(0.36, 1.50, 0);
  bracoD.cotoveloPivo.position.set(0, -0.34, 0);
  bracoD.ombroPivo.add(bracoD.cotoveloPivo);

  raiz.add(pernaE.quadrilPivo, pernaD.quadrilPivo, bracoE.ombroPivo, bracoD.ombroPivo);

  return {
    tipo: "criatura",
    raiz,
    cabeca,
    olhoE,
    olhoD,
    sobrancelhaE,
    sobrancelhaD,
    boca,
    pernaE,
    pernaD,
    bracoE,
    bracoD,
    comLanterna: false
  };
}

// ============================================================================
// CONSTRUTOR DO PROTAGONISTA HUMANO (ESCULPIDO, ORGANICO E EXPRESSIVO)
// ============================================================================
function criarCabecaHumana(matPele, matSombraPele, matLabio, matCabelo) {
  const cabeca = new THREE.Group();
  cabeca.position.y = 1.79;

  // 1. Cranio esculpido com orbitas oculares afundadas, macas do rosto e maxilar
  const geoCranio = new THREE.SphereGeometry(0.21, 16, 14);
  const pos = geoCranio.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Proporcao craniana natural
    x *= 0.83;
    z *= 0.96;

    // Afunilamento do maxilar e queixo na metade inferior
    if (y < 0.01) {
      const f = Math.min(1, Math.abs(y - 0.01) / 0.22);
      x *= 1 - f * 0.38;
      if (z < 0) {
        // Queixo definido
        z -= Math.sin(f * Math.PI) * 0.016;
      } else {
        // Recuo da nuca para encaixar no pescoco
        z *= 1 - f * 0.44;
      }
    }

    // Orbitas oculares esculpidas (afunda a malha onde ficam os olhos)
    if (z < -0.10) {
      const distOlhoE = Math.hypot((x + 0.062) * 1.15, (y - 0.022) * 1.6);
      const distOlhoD = Math.hypot((x - 0.062) * 1.15, (y - 0.022) * 1.6);
      const minOrbita = Math.min(distOlhoE, distOlhoD);
      if (minOrbita < 0.062) {
        const profundidade = Math.cos((minOrbita / 0.062) * (Math.PI / 2));
        z += profundidade * 0.028;
      }

      // Arco superciliar (sobrancelha) levemente projetado
      if (y > 0.042 && y < 0.072 && Math.abs(x) < 0.11) {
        z -= 0.010;
      }

      // Macas do rosto sutis
      if (y > -0.045 && y < 0.005 && Math.abs(x) > 0.075 && Math.abs(x) < 0.135) {
        x += Math.sign(x) * 0.008;
        z -= 0.006;
      }

      // Bochechas inferiores levemente encovadas (tensao dramatica)
      if (y > -0.11 && y <= -0.045 && Math.abs(x) > 0.055 && Math.abs(x) < 0.115) {
        x -= Math.sign(x) * 0.007;
      }
    }

    pos.setXYZ(i, x, y, z);
  }
  geoCranio.computeVertexNormals();

  const cranio = new THREE.Mesh(geoCranio, matPele);
  cranio.castShadow = true;
  cranio.receiveShadow = true;
  cabeca.add(cranio);

  // 2. Cabelo Low Poly esculpido em camadas (sem aspecto de capacete)
  const geoCabelo = new THREE.SphereGeometry(0.222, 14, 12);
  const posCab = geoCabelo.attributes.position;
  for (let i = 0; i < posCab.count; i++) {
    let x = posCab.getX(i);
    let y = posCab.getY(i);
    let z = posCab.getZ(i);

    x *= 0.87;
    z *= 1.01;

    // Volume superior e leve textura organica
    if (y > 0.08) {
      y += 0.014 + Math.sin(x * 32 + z * 24) * 0.006;
    }

    // Recorte da testa com franja assimetrica
    if (z < -0.03 && y < 0.078) {
      const linhaFranja = 0.076 + Math.sin(x * 26 + 0.6) * 0.014;
      if (y < linhaFranja) {
        y = linhaFranja;
        z *= 0.85;
      }
    }

    // Recorte da nuca
    if (z >= -0.03 && y < -0.095) {
      y = -0.095;
      z *= 0.90;
    }

    posCab.setXYZ(i, x, y, z);
  }
  geoCabelo.computeVertexNormals();

  const cabelo = new THREE.Mesh(geoCabelo, matCabelo);
  cabelo.position.set(0, 0.014, 0.012);
  cabelo.castShadow = true;
  cabeca.add(cabelo);

  // 3. Nariz esculpido integrado ao rosto
  const geoNariz = new THREE.ConeGeometry(0.026, 0.082, 5);
  const posNariz = geoNariz.attributes.position;
  for (let i = 0; i < posNariz.count; i++) {
    let nx = posNariz.getX(i);
    let ny = posNariz.getY(i);
    let nz = posNariz.getZ(i);
    // Afunila a ponte superior e arredonda a ponta
    if (ny > 0) nx *= 0.65;
    nz *= 0.85;
    posNariz.setXYZ(i, nx, ny, nz);
  }
  geoNariz.computeVertexNormals();
  const nariz = new THREE.Mesh(geoNariz, matPele);
  nariz.rotation.x = -Math.PI / 2.25;
  nariz.position.set(0, -0.006, -0.194);
  nariz.castShadow = true;
  cabeca.add(nariz);

  // 4. Orelhas anatomicas facetadas
  const geoOrelha = new THREE.CylinderGeometry(0.022, 0.016, 0.062, 6);
  geoOrelha.scale(0.55, 1, 0.95);
  const orelhaE = new THREE.Mesh(geoOrelha, matPele);
  orelhaE.position.set(-0.175, -0.006, 0.008);
  orelhaE.rotation.z = 0.08;
  const orelhaD = orelhaE.clone();
  orelhaD.position.x = 0.175;
  orelhaD.rotation.z = -0.08;
  cabeca.add(orelhaE, orelhaD);

  // 5. Olhos esfericos facetados dentro das orbitas + palpebras moveis
  function criarConjuntoOlho(xPos) {
    const grupoOlho = new THREE.Group();
    grupoOlho.position.set(xPos, 0.022, -0.178);

    // Globo ocular (esclera levemente sombreada nas bordas)
    const globo = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.0245, 1),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, flatShading: true })
    );
    grupoOlho.add(globo);

    // Iris e pupila
    const iris = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0125, 0.0125, 0.004, 8),
      new THREE.MeshBasicMaterial({ color: 0x1e293b })
    );
    iris.rotation.x = Math.PI / 2;
    iris.position.z = -0.0235;

    const pupila = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0065, 0.0065, 0.005, 8),
      new THREE.MeshBasicMaterial({ color: 0x020617 })
    );
    pupila.rotation.x = Math.PI / 2;
    pupila.position.z = -0.024;
    grupoOlho.add(iris, pupila);

    // Palpebra superior (gira em X para abrir/fechar sobre o globo)
    const geoPalpSup = new THREE.SphereGeometry(0.0268, 10, 5, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const palpebraSup = new THREE.Mesh(geoPalpSup, matPele);
    palpebraSup.rotation.x = 0.38;
    grupoOlho.add(palpebraSup);

    // Palpebra inferior
    const geoPalpInf = new THREE.SphereGeometry(0.0262, 10, 4, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52);
    const palpebraInf = new THREE.Mesh(geoPalpInf, matSombraPele);
    palpebraInf.rotation.x = -0.35;
    grupoOlho.add(palpebraInf);

    return { grupoOlho, iris, pupila, palpebraSup, palpebraInf };
  }

  const olhoE = criarConjuntoOlho(-0.061);
  const olhoD = criarConjuntoOlho(0.061);
  cabeca.add(olhoE.grupoOlho, olhoD.grupoOlho);

  // 6. Sobrancelhas esculpidas curvas
  const sobrancelhaE = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.011, 0.016), matCabelo);
  sobrancelhaE.position.set(-0.063, 0.054, -0.193);
  const sobrancelhaD = sobrancelhaE.clone();
  sobrancelhaD.position.x = 0.063;
  cabeca.add(sobrancelhaE, sobrancelhaD);

  // 7. Boca anatomica com cavidade interna e mandibula/labio inferior articulado
  const bocaGrupo = new THREE.Group();
  bocaGrupo.position.set(0, -0.088, -0.178);

  const cavidadeBoca = new THREE.Mesh(
    new THREE.BoxGeometry(0.044, 0.022, 0.016),
    new THREE.MeshBasicMaterial({ color: 0x1a0b0b })
  );
  cavidadeBoca.position.z = 0.002;
  bocaGrupo.add(cavidadeBoca);

  const labioSup = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.052, 6), matLabio);
  labioSup.rotation.z = Math.PI / 2;
  labioSup.position.set(0, 0.005, -0.006);
  bocaGrupo.add(labioSup);

  const labioInf = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.005, 0.046, 6), matLabio);
  labioInf.rotation.z = Math.PI / 2;
  labioInf.position.set(0, -0.005, -0.005);
  bocaGrupo.add(labioInf);

  cabeca.add(bocaGrupo);

  return {
    cabeca,
    olhoE,
    olhoD,
    sobrancelhaE,
    sobrancelhaD,
    bocaGrupo,
    labioSup,
    labioInf
  };
}

export function criarPersonagem({
  tipo = "humano",
  corPele = 0xd8b49c,
  corCasaco = 0x334763,
  corCalca = 0x1b2434,
  corOlho = 0xf8fafc,
  corCabelo = 0x181412,
  comLanterna = false,
  comMochila = false,
  scene = null
} = {}) {
  if (tipo === "criatura") {
    return criarCriatura({ corPele, corCasaco, corCalca, corOlho, corCabelo });
  }

  const raiz = new THREE.Group();

  const matPele = new THREE.MeshStandardMaterial({ color: corPele, roughness: 0.78, flatShading: true });
  const matSombraPele = new THREE.MeshStandardMaterial({ color: corPele, roughness: 0.85, flatShading: true });
  matSombraPele.color.multiplyScalar(0.76);
  const matLabio = new THREE.MeshStandardMaterial({ color: 0x9e645b, roughness: 0.75, flatShading: true });

  const matCasaco = new THREE.MeshStandardMaterial({ color: corCasaco, roughness: 0.84, flatShading: true });
  const matGola = new THREE.MeshStandardMaterial({ color: corCasaco, roughness: 0.9, flatShading: true });
  matGola.color.multiplyScalar(0.72);
  const matCamiseta = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9, flatShading: true });

  const matCalca = new THREE.MeshStandardMaterial({ color: corCalca, roughness: 0.88, flatShading: true });
  const matBota = new THREE.MeshStandardMaterial({ color: 0x141210, roughness: 0.9, flatShading: true });
  const matSola = new THREE.MeshStandardMaterial({ color: 0x090807, roughness: 0.95, flatShading: true });
  const matCabelo = new THREE.MeshStandardMaterial({ color: corCabelo, roughness: 0.88, flatShading: true });

  // Quadril esculpido (12 segmentos)
  const quadril = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.22, 12), matCalca);
  quadril.scale.set(1.22, 1, 0.74);
  quadril.position.y = 0.83;
  quadril.castShadow = true;
  raiz.add(quadril);

  // Tronco anatomico esculpido (peitoral, ombros e cintura afunilada)
  const toraxGrupo = new THREE.Group();
  toraxGrupo.position.y = 1.24;

  const geoTronco = new THREE.CylinderGeometry(0.23, 0.18, 0.62, 12, 3);
  const posTronco = geoTronco.attributes.position;
  for (let i = 0; i < posTronco.count; i++) {
    let x = posTronco.getX(i);
    let y = posTronco.getY(i);
    let z = posTronco.getZ(i);

    x *= 1.18;
    z *= 0.70;

    // Volume do peitoral na frente (-Z) e escapulas atras (+Z)
    if (y > 0.04 && y < 0.24) {
      if (z < 0) z -= 0.022;
      else z += 0.015;
    }

    posTronco.setXYZ(i, x, y, z);
  }
  geoTronco.computeVertexNormals();

  const tronco = new THREE.Mesh(geoTronco, matCasaco);
  tronco.castShadow = true;
  tronco.receiveShadow = true;
  toraxGrupo.add(tronco);

  // Abertura frontal da jaqueta mostrando camiseta interna e lapelas
  const camiseta = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.045, 0.26, 6), matCamiseta);
  camiseta.position.set(0, 0.18, -0.145);
  camiseta.rotation.x = 0.12;
  toraxGrupo.add(camiseta);

  const lapelaE = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.26, 0.025), matGola);
  lapelaE.position.set(-0.072, 0.19, -0.155);
  lapelaE.rotation.z = -0.18;
  lapelaE.rotation.y = 0.25;
  const lapelaD = lapelaE.clone();
  lapelaD.position.x = 0.072;
  lapelaD.rotation.z = 0.18;
  lapelaD.rotation.y = -0.25;
  toraxGrupo.add(lapelaE, lapelaD);

  const golaTraseira = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.135, 0.075, 10, 1, false, -Math.PI * 0.2, Math.PI * 1.4),
    matGola
  );
  golaTraseira.position.set(0, 0.31, 0.01);
  toraxGrupo.add(golaTraseira);

  if (comMochila) {
    const mochilaGrupo = new THREE.Group();
    mochilaGrupo.position.set(0, 0.02, 0.21);

    const corpoMochila = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.18, 0.46, 10),
      new THREE.MeshStandardMaterial({ color: 0x2a3028, roughness: 0.9, flatShading: true })
    );
    corpoMochila.scale.set(1.15, 1, 0.65);
    corpoMochila.castShadow = true;
    mochilaGrupo.add(corpoMochila);

    // Alcas da mochila sobre os ombros
    const matAlca = new THREE.MeshStandardMaterial({ color: 0x181b17, roughness: 0.92, flatShading: true });
    const alcaE = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.44, 0.28), matAlca);
    alcaE.position.set(-0.14, 0.06, -0.16);
    const alcaD = alcaE.clone();
    alcaD.position.x = 0.14;
    mochilaGrupo.add(alcaE, alcaD);

    toraxGrupo.add(mochilaGrupo);
  }
  raiz.add(toraxGrupo);

  // Pescoco organico
  const pescoco = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.080, 0.16, 10), matPele);
  pescoco.position.y = 1.62;
  pescoco.castShadow = true;
  raiz.add(pescoco);

  // Cabeca e expressoes faciais humanas
  const facial = criarCabecaHumana(matPele, matSombraPele, matLabio, matCabelo);
  raiz.add(facial.cabeca);

  // Perna articulada organica (10 segmentos, sem esferas saltadas)
  function criarPernaArticulada(xPos) {
    const quadrilPivo = new THREE.Group();
    quadrilPivo.position.set(xPos, 0.78, 0);

    const coxa = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.074, 0.40, 10), matCalca);
    coxa.position.y = -0.19;
    coxa.castShadow = true;
    quadrilPivo.add(coxa);

    const joelhoPivo = new THREE.Group();
    joelhoPivo.position.set(0, -0.38, 0);

    const canela = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.056, 0.36, 10), matCalca);
    canela.position.y = -0.17;
    canela.castShadow = true;
    joelhoPivo.add(canela);

    // Bota esculpida (cano, peito do pe, bico e sola)
    const botaGrupo = new THREE.Group();
    botaGrupo.position.set(0, -0.34, -0.02);

    const canoBota = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.09, 8), matBota);
    canoBota.position.y = 0.02;
    canoBota.castShadow = true;

    const peBota = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.068, 0.22, 8), matBota);
    peBota.rotation.x = Math.PI / 2;
    peBota.scale.set(1.05, 1, 0.68);
    peBota.position.set(0, -0.015, -0.05);
    peBota.castShadow = true;

    const sola = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.072, 0.23, 8), matSola);
    sola.rotation.x = Math.PI / 2;
    sola.scale.set(1.08, 1, 0.28);
    sola.position.set(0, -0.042, -0.05);

    botaGrupo.add(canoBota, peBota, sola);
    joelhoPivo.add(botaGrupo);

    quadrilPivo.add(joelhoPivo);
    return { quadrilPivo, joelhoPivo };
  }

  // Braco articulado organico com mao e dedos
  function criarBracoArticulado(xPos, lado) {
    const ombroPivo = new THREE.Group();
    ombroPivo.position.set(xPos, 1.48, 0);

    const ombroCap = new THREE.Mesh(new THREE.SphereGeometry(0.082, 8, 6), matCasaco);
    ombroCap.castShadow = true;
    ombroPivo.add(ombroCap);

    const bracoSup = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.062, 0.31, 10), matCasaco);
    bracoSup.position.y = -0.155;
    bracoSup.castShadow = true;
    ombroPivo.add(bracoSup);

    const cotoveloPivo = new THREE.Group();
    cotoveloPivo.position.set(0, -0.31, 0);

    const antebraco = new THREE.Mesh(new THREE.CylinderGeometry(0.063, 0.046, 0.28, 10), matCasaco);
    antebraco.position.y = -0.135;
    antebraco.castShadow = true;
    cotoveloPivo.add(antebraco);

    // Mao esculpida com palma afunilada, dedos e polegar
    const maoGrupo = new THREE.Group();
    maoGrupo.position.y = -0.285;

    const palma = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.065, 8), matPele);
    palma.scale.set(1.05, 1, 0.62);
    palma.position.y = -0.025;
    palma.castShadow = true;

    const dedos = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.028, 0.045, 8), matPele);
    dedos.scale.set(1.02, 1, 0.55);
    dedos.position.set(0, -0.072, -0.006);
    dedos.rotation.x = 0.22;

    const polegar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.042, 6), matPele);
    polegar.position.set(-lado * 0.042, -0.028, -0.018);
    polegar.rotation.z = lado * 0.45;
    polegar.rotation.x = 0.3;

    maoGrupo.add(palma, dedos, polegar);
    cotoveloPivo.add(maoGrupo);

    ombroPivo.add(cotoveloPivo);
    return { ombroPivo, cotoveloPivo, mao: maoGrupo };
  }

  const pernaE = criarPernaArticulada(-0.135);
  const pernaD = criarPernaArticulada(0.135);
  const bracoE = criarBracoArticulado(-0.305, -1);
  const bracoD = criarBracoArticulado(0.305, 1);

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

  // Estado base natural ("neutro")
  p.olhoE.palpebraSup.rotation.x = 0.38;
  p.olhoD.palpebraSup.rotation.x = 0.38;
  p.olhoE.palpebraInf.rotation.x = -0.35;
  p.olhoD.palpebraInf.rotation.x = -0.35;
  p.olhoE.pupila.scale.set(1, 1, 1);
  p.olhoD.pupila.scale.set(1, 1, 1);

  p.sobrancelhaE.position.y = 0.054;
  p.sobrancelhaD.position.y = 0.054;
  p.sobrancelhaE.rotation.z = 0.04;
  p.sobrancelhaD.rotation.z = -0.04;

  p.labioInf.position.y = -0.005;
  p.cabeca.rotation.x = 0;

  if (expressao === "tenso") {
    // Olhos semicerrados e sobrancelhas franzidas para baixo/centro
    p.olhoE.palpebraSup.rotation.x = 0.16;
    p.olhoD.palpebraSup.rotation.x = 0.16;
    p.olhoE.palpebraInf.rotation.x = -0.14;
    p.olhoD.palpebraInf.rotation.x = -0.14;
    p.sobrancelhaE.position.y = 0.048;
    p.sobrancelhaD.position.y = 0.048;
    p.sobrancelhaE.rotation.z = -0.22;
    p.sobrancelhaD.rotation.z = 0.22;
    p.labioInf.position.y = -0.003;
  } else if (expressao === "assustado") {
    // Pavor real: palpebras bem abertas mostrando esclera, pupila contraida,
    // sobrancelhas erguidas no centro (angulo de angustia/medo) e boca entreaberta tremula
    p.olhoE.palpebraSup.rotation.x = 0.72;
    p.olhoD.palpebraSup.rotation.x = 0.72;
    p.olhoE.palpebraInf.rotation.x = -0.52;
    p.olhoD.palpebraInf.rotation.x = -0.52;
    p.olhoE.pupila.scale.set(0.75, 0.75, 1);
    p.olhoD.pupila.scale.set(0.75, 0.75, 1);

    p.sobrancelhaE.position.y = 0.062;
    p.sobrancelhaD.position.y = 0.062;
    p.sobrancelhaE.rotation.z = 0.28;
    p.sobrancelhaD.rotation.z = -0.28;

    const tremorBoca = Math.sin(t * 28) * 0.002;
    p.labioInf.position.y = -0.017 + tremorBoca;
    p.cabeca.rotation.x = -0.06;
  } else if (expressao === "sombrio") {
    p.olhoE.palpebraSup.rotation.x = 0.12;
    p.olhoD.palpebraSup.rotation.x = 0.12;
    p.sobrancelhaE.rotation.z = -0.28;
    p.sobrancelhaD.rotation.z = 0.28;
  }

  if (falando) {
    const aberturaFala = 0.004 + Math.abs(Math.sin(t * 19)) * 0.015;
    p.labioInf.position.y = -0.005 - aberturaFala;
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
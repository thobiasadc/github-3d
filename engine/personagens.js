import * as THREE from "/node_modules/three/build/three.module.js";

// ============================================================================
// CRIATURA: SILHUETA ORIGINAL ANGULAR + CAPUZ SOMBRIO
// ============================================================================
function criarCriatura({
  corPele = 0x090c12,
  corCasaco = 0x090c12,
  corCalca = 0x090c12,
  corOlho = 0xff2424,
  corCapuz = 0x040508
}) {
  const raiz = new THREE.Group();
  const matPele = new THREE.MeshStandardMaterial({ color: corPele, roughness: 0.85, flatShading: true });
  const matCasaco = new THREE.MeshStandardMaterial({ color: corCasaco, roughness: 0.88, flatShading: true });
  const matCalca = new THREE.MeshStandardMaterial({ color: corCalca, roughness: 0.9, flatShading: true });
  const matCapuz = new THREE.MeshStandardMaterial({
    color: corCapuz,
    roughness: 0.96,
    flatShading: true,
    side: THREE.DoubleSide
  });

  // Tronco e quadril originais
  const quadril = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.22, 0.28), matCalca);
  quadril.position.y = 0.82;
  quadril.castShadow = true;
  raiz.add(quadril);

  const tronco = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.64, 0.32), matCasaco);
  tronco.position.y = 1.24;
  tronco.castShadow = true;
  raiz.add(tronco);

  // Manto/gola do capuz sobre os ombros
  const manto = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.40, 0.26, 7, 1, true), matCapuz);
  manto.scale.set(1.15, 1, 0.82);
  manto.position.set(0, 1.50, 0.02);
  manto.castShadow = true;
  raiz.add(manto);

  // Cabeca dodecaedrica original
  const cabeca = new THREE.Group();
  cabeca.position.y = 1.78;
  const cranio = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), matPele);
  cranio.castShadow = true;
  cabeca.add(cranio);

  // Capuz low poly pontudo envolvendo a cabeca e deixando abertura frontal sombria
  const geoCapuz = new THREE.IcosahedronGeometry(0.305, 1);
  const posCap = geoCapuz.attributes.position;
  for (let i = 0; i < posCap.count; i++) {
    let x = posCap.getX(i);
    let y = posCap.getY(i);
    let z = posCap.getZ(i);

    x *= 0.96;
    z *= 1.08;

    // Ponta caida atras (+Z) e no topo (+Y)
    if (z > 0.05 && y > 0.02) {
      z += (y + 0.1) * 0.48;
      y += 0.06;
    }

    // Abre a frente (-Z) para os olhos vermelhos brilharem de dentro do capuz
    if (z < -0.14 && y > -0.12 && y < 0.12 && Math.abs(x) < 0.16) {
      z = -0.14;
      x *= 1.12;
    }

    // Estende a barra do capuz ate o pescoco
    if (y < -0.16) {
      y = -0.24;
      x *= 1.08;
      z *= 1.06;
    }

    posCap.setXYZ(i, x, y, z);
  }
  geoCapuz.computeVertexNormals();
  const capuz = new THREE.Mesh(geoCapuz, matCapuz);
  capuz.position.set(0, 0.02, 0.02);
  capuz.castShadow = true;
  cabeca.add(capuz);

  // Olhos vermelhos originais
  const matOlho = new THREE.MeshBasicMaterial({ color: corOlho });
  const olhoE = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.038, 0.04), matOlho);
  olhoE.position.set(-0.08, 0.02, -0.215);
  const olhoD = olhoE.clone();
  olhoD.position.x = 0.08;

  const sobrancelhaE = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.03), matCapuz);
  sobrancelhaE.position.set(-0.08, 0.062, -0.22);
  sobrancelhaE.rotation.z = -0.35;
  const sobrancelhaD = sobrancelhaE.clone();
  sobrancelhaD.position.x = 0.08;
  sobrancelhaD.rotation.z = 0.35;

  const boca = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.022, 0.03), matCapuz);
  boca.position.set(0, -0.085, -0.215);

  cabeca.add(olhoE, olhoD, sobrancelhaE, sobrancelhaD, boca);
  raiz.add(cabeca);

  // Pernas e bracos originais
  function criarPernaOriginal(xPos) {
    const quadrilPivo = new THREE.Group();
    quadrilPivo.position.set(xPos, 0.76, 0);
    const coxa = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.38, 0.20), matCalca);
    coxa.position.y = -0.19;
    coxa.castShadow = true;
    quadrilPivo.add(coxa);

    const joelhoPivo = new THREE.Group();
    joelhoPivo.position.set(0, -0.38, 0);
    const canela = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.34, 0.18), matCalca);
    canela.position.y = -0.17;
    canela.castShadow = true;
    joelhoPivo.add(canela);

    const bota = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.25), matCalca);
    bota.position.set(0, -0.34, -0.03);
    bota.castShadow = true;
    joelhoPivo.add(bota);

    quadrilPivo.add(joelhoPivo);
    return { quadrilPivo, joelhoPivo };
  }

  function criarBracoOriginal(xPos) {
    const ombroPivo = new THREE.Group();
    ombroPivo.position.set(xPos, 1.50, 0);
    const bracoSup = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.32, 0.15), matCasaco);
    bracoSup.position.y = -0.16;
    bracoSup.castShadow = true;
    ombroPivo.add(bracoSup);

    const cotoveloPivo = new THREE.Group();
    cotoveloPivo.position.set(0, -0.32, 0);
    const antebraco = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.28, 0.13), matCasaco);
    antebraco.position.y = -0.14;
    antebraco.castShadow = true;
    cotoveloPivo.add(antebraco);

    const mao = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.10, 0.11), matPele);
    mao.position.y = -0.30;
    mao.castShadow = true;
    cotoveloPivo.add(mao);

    ombroPivo.add(cotoveloPivo);
    return { ombroPivo, cotoveloPivo, mao };
  }

  const pernaE = criarPernaOriginal(-0.15);
  const pernaD = criarPernaOriginal(0.15);
  const bracoE = criarBracoOriginal(-0.38);
  const bracoD = criarBracoOriginal(0.38);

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
// PROTAGONISTA HUMANO: ROSTO ESCULPIDO PLANAR (SEM EFEITO BALAO) E EXPRESSIVO
// ============================================================================
function criarCabecaHumana(matPele, matSombraPele, matLabio, matCabelo) {
  const cabeca = new THREE.Group();
  cabeca.position.y = 1.79;

  // 1. Cranio Low Poly facetado (Icosahedron) com planos faciais marcados
  const geoCranio = new THREE.IcosahedronGeometry(0.225, 1);
  const pos = geoCranio.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Laterais mais planas e estreitas (evita rosto redondo/balao)
    x *= 0.77;
    z *= 0.95;

    // Arco superciliar (testa/sobrancelha projetada para frente)
    if (z < -0.05 && y >= 0.036 && y <= 0.082 && Math.abs(x) < 0.12) {
      z -= 0.020;
    }

    // Orbitas oculares profundas (sombra dramatica nos olhos)
    if (z < -0.08 && y > 0.002 && y < 0.044 && Math.abs(x) > 0.022 && Math.abs(x) < 0.115) {
      z += 0.032;
    }

    // Macas do rosto anguladas
    if (z < -0.04 && y > -0.028 && y <= 0.012 && Math.abs(x) > 0.068) {
      x += Math.sign(x) * 0.012;
      z -= 0.008;
    }

    // Bochechas inferiores cavadas + mandibula afunilada ate o queixo
    if (y < -0.015) {
      const f = Math.min(1, Math.abs(y + 0.015) / 0.205);
      x *= 1 - f * 0.44;

      if (z < 0) {
        // Queixo firme e definido (nao recuado)
        z = Math.min(z, -0.158 + f * 0.022);
        if (y < -0.13 && Math.abs(x) < 0.055) {
          z -= 0.014;
        }
      } else {
        // Recuo da nuca para encaixar no pescoco
        z *= 1 - f * 0.50;
      }
    }

    pos.setXYZ(i, x, y, z);
  }
  geoCranio.computeVertexNormals();

  const cranio = new THREE.Mesh(geoCranio, matPele);
  cranio.castShadow = true;
  cranio.receiveShadow = true;
  cabeca.add(cranio);

  // 2. Cabelo Low Poly esculpido com franja angulada
  const geoCabelo = new THREE.IcosahedronGeometry(0.236, 1);
  const posCab = geoCabelo.attributes.position;
  for (let i = 0; i < posCab.count; i++) {
    let x = posCab.getX(i);
    let y = posCab.getY(i);
    let z = posCab.getZ(i);

    x *= 0.82;
    z *= 1.01;

    if (y > 0.08) {
      y += 0.014 + Math.sin(x * 30 + z * 20) * 0.007;
    }

    // Recorta a frente deixando a testa e sobrancelhas livres
    if (z < -0.03 && y < 0.082) {
      const linhaFranja = 0.080 + Math.sin(x * 24 + 0.5) * 0.015;
      if (y < linhaFranja) {
        y = linhaFranja;
        z *= 0.84;
      }
    }

    if (z >= -0.03 && y < -0.095) {
      y = -0.095;
      z *= 0.88;
    }

    posCab.setXYZ(i, x, y, z);
  }
  geoCabelo.computeVertexNormals();

  const cabelo = new THREE.Mesh(geoCabelo, matCabelo);
  cabelo.position.set(0, 0.015, 0.014);
  cabelo.castShadow = true;
  cabeca.add(cabelo);

  // 3. Nariz esculpido proeminente (ponte nasal + ponta definida)
  const narizGrupo = new THREE.Group();
  const ponteNasal = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.025, 0.088, 4), matPele);
  ponteNasal.rotation.y = Math.PI / 4;
  ponteNasal.rotation.x = -0.34;
  ponteNasal.position.set(0, 0.006, -0.198);
  ponteNasal.castShadow = true;

  const pontaNariz = new THREE.Mesh(new THREE.DodecahedronGeometry(0.021, 0), matPele);
  pontaNariz.scale.set(1.12, 0.72, 1.05);
  pontaNariz.position.set(0, -0.032, -0.214);
  pontaNariz.castShadow = true;

  narizGrupo.add(ponteNasal, pontaNariz);
  cabeca.add(narizGrupo);

  // 4. Orelhas facetadas
  const geoOrelha = new THREE.CylinderGeometry(0.022, 0.016, 0.062, 6);
  geoOrelha.scale(0.55, 1, 0.95);
  const orelhaE = new THREE.Mesh(geoOrelha, matPele);
  orelhaE.position.set(-0.166, -0.006, 0.008);
  orelhaE.rotation.z = 0.08;
  const orelhaD = orelhaE.clone();
  orelhaD.position.x = 0.166;
  orelhaD.rotation.z = -0.08;
  cabeca.add(orelhaE, orelhaD);

  // 5. Olhos expressivos dentro das orbitas com palpebras moveis
  function criarConjuntoOlho(xPos) {
    const grupoOlho = new THREE.Group();
    grupoOlho.position.set(xPos, 0.024, -0.168);

    const globo = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.0255, 1),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc })
    );
    globo.scale.set(1.15, 0.85, 0.85);
    grupoOlho.add(globo);

    const iris = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0135, 0.0135, 0.004, 8),
      new THREE.MeshBasicMaterial({ color: 0x1e293b })
    );
    iris.rotation.x = Math.PI / 2;
    iris.position.z = -0.0205;

    const pupila = new THREE.Mesh(
      new THREE.CylinderGeometry(0.007, 0.007, 0.005, 8),
      new THREE.MeshBasicMaterial({ color: 0x020617 })
    );
    pupila.rotation.x = Math.PI / 2;
    pupila.position.z = -0.0212;
    grupoOlho.add(iris, pupila);

    const geoPalpSup = new THREE.SphereGeometry(0.0285, 10, 5, 0, Math.PI * 2, 0, Math.PI * 0.52);
    geoPalpSup.scale(1.16, 0.88, 0.88);
    const palpebraSup = new THREE.Mesh(geoPalpSup, matPele);
    palpebraSup.rotation.x = 0.34;
    grupoOlho.add(palpebraSup);

    const geoPalpInf = new THREE.SphereGeometry(0.0280, 10, 4, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52);
    geoPalpInf.scale(1.16, 0.88, 0.88);
    const palpebraInf = new THREE.Mesh(geoPalpInf, matSombraPele);
    palpebraInf.rotation.x = -0.32;
    grupoOlho.add(palpebraInf);

    return { grupoOlho, iris, pupila, palpebraSup, palpebraInf };
  }

  const olhoE = criarConjuntoOlho(-0.058);
  const olhoD = criarConjuntoOlho(0.058);
  cabeca.add(olhoE.grupoOlho, olhoD.grupoOlho);

  // 6. Sobrancelhas marcadas para leitura forte de expressao
  const sobrancelhaE = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.014, 0.020), matCabelo);
  sobrancelhaE.position.set(-0.060, 0.056, -0.188);
  const sobrancelhaD = sobrancelhaE.clone();
  sobrancelhaD.position.x = 0.060;
  cabeca.add(sobrancelhaE, sobrancelhaD);

  // 7. Boca e mandibula expressiva (abre claramente em grito/susto)
  const bocaGrupo = new THREE.Group();
  bocaGrupo.position.set(0, -0.092, -0.168);

  const cavidadeBoca = new THREE.Mesh(
    new THREE.BoxGeometry(0.052, 0.032, 0.020),
    new THREE.MeshBasicMaterial({ color: 0x160505 })
  );
  cavidadeBoca.position.z = 0.002;
  bocaGrupo.add(cavidadeBoca);

  const labioSup = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.009, 0.058, 6), matLabio);
  labioSup.rotation.z = Math.PI / 2;
  labioSup.position.set(0, 0.006, -0.007);
  bocaGrupo.add(labioSup);

  const labioInf = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.005, 0.050, 6), matLabio);
  labioInf.rotation.z = Math.PI / 2;
  labioInf.position.set(0, -0.005, -0.006);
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
    return criarCriatura({ corPele, corCasaco, corCalca, corOlho });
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

  const quadril = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.22, 12), matCalca);
  quadril.scale.set(1.22, 1, 0.74);
  quadril.position.y = 0.83;
  quadril.castShadow = true;
  raiz.add(quadril);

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

    const matAlca = new THREE.MeshStandardMaterial({ color: 0x181b17, roughness: 0.92, flatShading: true });
    const alcaE = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.44, 0.28), matAlca);
    alcaE.position.set(-0.14, 0.06, -0.16);
    const alcaD = alcaE.clone();
    alcaD.position.x = 0.14;
    mochilaGrupo.add(alcaE, alcaD);

    toraxGrupo.add(mochilaGrupo);
  }
  raiz.add(toraxGrupo);

  const pescoco = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.080, 0.16, 10), matPele);
  pescoco.position.y = 1.62;
  pescoco.castShadow = true;
  raiz.add(pescoco);

  const facial = criarCabecaHumana(matPele, matSombraPele, matLabio, matCabelo);
  raiz.add(facial.cabeca);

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

  p.olhoE.palpebraSup.rotation.x = 0.34;
  p.olhoD.palpebraSup.rotation.x = 0.34;
  p.olhoE.palpebraInf.rotation.x = -0.32;
  p.olhoD.palpebraInf.rotation.x = -0.32;
  p.olhoE.pupila.scale.set(1, 1, 1);
  p.olhoD.pupila.scale.set(1, 1, 1);

  p.sobrancelhaE.position.y = 0.056;
  p.sobrancelhaD.position.y = 0.056;
  p.sobrancelhaE.rotation.z = 0.04;
  p.sobrancelhaD.rotation.z = -0.04;

  p.labioInf.position.y = -0.005;
  p.cabeca.rotation.x = 0;

  if (expressao === "tenso") {
    p.olhoE.palpebraSup.rotation.x = 0.14;
    p.olhoD.palpebraSup.rotation.x = 0.14;
    p.olhoE.palpebraInf.rotation.x = -0.12;
    p.olhoD.palpebraInf.rotation.x = -0.12;
    p.sobrancelhaE.position.y = 0.047;
    p.sobrancelhaD.position.y = 0.047;
    p.sobrancelhaE.rotation.z = -0.26;
    p.sobrancelhaD.rotation.z = 0.26;
    p.labioInf.position.y = -0.003;
  } else if (expressao === "assustado") {
    // Pavor intenso: olhos arregalados mostrando esclera, sobrancelhas erguidas em angustia e boca aberta
    p.olhoE.palpebraSup.rotation.x = 0.78;
    p.olhoD.palpebraSup.rotation.x = 0.78;
    p.olhoE.palpebraInf.rotation.x = -0.58;
    p.olhoD.palpebraInf.rotation.x = -0.58;
    p.olhoE.pupila.scale.set(0.72, 0.72, 1);
    p.olhoD.pupila.scale.set(0.72, 0.72, 1);

    p.sobrancelhaE.position.y = 0.067;
    p.sobrancelhaD.position.y = 0.067;
    p.sobrancelhaE.rotation.z = 0.34;
    p.sobrancelhaD.rotation.z = -0.34;

    const tremorBoca = Math.sin(t * 28) * 0.0025;
    p.labioInf.position.y = -0.022 + tremorBoca;
    p.cabeca.rotation.x = -0.07;
  } else if (expressao === "sombrio") {
    p.olhoE.palpebraSup.rotation.x = 0.10;
    p.olhoD.palpebraSup.rotation.x = 0.10;
    p.sobrancelhaE.rotation.z = -0.32;
    p.sobrancelhaD.rotation.z = 0.32;
  }

  if (falando) {
    const aberturaFala = 0.004 + Math.abs(Math.sin(t * 19)) * 0.016;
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
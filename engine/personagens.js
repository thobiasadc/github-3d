import * as THREE from "/node_modules/three/build/three.module.js";

function criarMalhaCabecaEsculpida(matPele) {
  const geo = new THREE.IcosahedronGeometry(0.22, 1);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Proporcao craniana humana (mais estreita nas laterais)
    x *= 0.86;
    z *= 0.98;

    // Afunilamento do maxilar e queixo na metade inferior (frente e -Z)
    if (y < 0.02) {
      const fatorQueixo = Math.min(1, Math.abs(y - 0.02) / 0.24);
      x *= 1 - fatorQueixo * 0.36;
      if (z < 0) {
        z -= fatorQueixo * 0.032;
      } else {
        // Recuo da nuca para encontrar o pescoco
        z *= 1 - fatorQueixo * 0.38;
      }
    }

    // Leve marcacao das macas do rosto
    if (y > -0.05 && y < 0.04 && z < -0.08) {
      x *= 1.05;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  const malha = new THREE.Mesh(geo, matPele);
  malha.castShadow = true;
  malha.receiveShadow = true;
  return malha;
}

function criarMalhaCabeloLowPoly(matCabelo) {
  const geo = new THREE.IcosahedronGeometry(0.232, 1);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    x *= 0.89;
    z *= 1.02;

    // Recorta a parte do rosto (-Z e y baixo) formando franja estilizada
    if (z < -0.06 && y < 0.075) {
      const corteFranja = 0.075 + Math.sin(x * 24) * 0.018;
      if (y < corteFranja) {
        y = corteFranja;
        z *= 0.88;
      }
    }

    // Costeletas e nuca cobrindo a parte de tras da cabeca
    if (z >= -0.06 && y < -0.11) {
      y = -0.11;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  const cabelo = new THREE.Mesh(geo, matCabelo);
  cabelo.position.set(0, 0.022, 0.012);
  cabelo.castShadow = true;
  return cabelo;
}

export function criarPersonagem({
  corPele = 0xcbd5e1,
  corCasaco = 0x364b69,
  corCalca = 0x1b2538,
  corOlho = 0xf8fafc,
  corCabelo = 0x141821,
  comLanterna = false,
  comMochila = false,
  scene = null
} = {}) {
  const raiz = new THREE.Group();

  const matPele = new THREE.MeshStandardMaterial({ color: corPele, roughness: 0.82, flatShading: true });
  const matCasaco = new THREE.MeshStandardMaterial({ color: corCasaco, roughness: 0.86, flatShading: true });
  const matGola = new THREE.MeshStandardMaterial({ color: corCasaco, roughness: 0.9, flatShading: true });
  matGola.color.multiplyScalar(0.75);
  const matCalca = new THREE.MeshStandardMaterial({ color: corCalca, roughness: 0.88, flatShading: true });
  const matBota = new THREE.MeshStandardMaterial({ color: 0x0f131a, roughness: 0.92, flatShading: true });
  const matCabelo = new THREE.MeshStandardMaterial({ color: corCabelo, roughness: 0.9, flatShading: true });

  // Quadril esculpido
  const quadril = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.20, 0.22, 8), matCalca);
  quadril.scale.set(1.22, 1, 0.72);
  quadril.position.y = 0.83;
  quadril.castShadow = true;
  raiz.add(quadril);

  // Tronco anatomico com ombros mais largos e cintura afunilada
  const toraxGrupo = new THREE.Group();
  toraxGrupo.position.y = 1.24;

  const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.62, 8), matCasaco);
  tronco.scale.set(1.18, 1, 0.68);
  tronco.castShadow = true;
  tronco.receiveShadow = true;
  toraxGrupo.add(tronco);

  // Gola do casaco ao redor do pescoco
  const gola = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.145, 0.085, 8), matGola);
  gola.position.y = 0.32;
  gola.castShadow = true;
  toraxGrupo.add(gola);

  if (comMochila) {
    const mochila = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.48, 0.20),
      new THREE.MeshStandardMaterial({ color: 0x262b26, roughness: 0.92, flatShading: true })
    );
    mochila.position.set(0, 0.02, 0.22);
    mochila.castShadow = true;
    toraxGrupo.add(mochila);
  }
  raiz.add(toraxGrupo);

  // Pescoco
  const pescoco = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.16, 7), matPele);
  pescoco.position.y = 1.62;
  pescoco.castShadow = true;
  raiz.add(pescoco);

  // Cabeca e tracos faciais humanizados
  const cabeca = new THREE.Group();
  cabeca.position.y = 1.79;

  const cranio = criarMalhaCabecaEsculpida(matPele);
  cabeca.add(cranio);

  const cabelo = criarMalhaCabeloLowPoly(matCabelo);
  cabeca.add(cabelo);

  // Nariz low poly projetando sombra facial
  const nariz = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.095, 4), matPele);
  nariz.rotation.x = -Math.PI / 2.3;
  nariz.position.set(0, -0.015, -0.212);
  nariz.castShadow = true;
  cabeca.add(nariz);

  // Orelhas facetadas
  const orelhaE = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.068, 0.045), matPele);
  orelhaE.position.set(-0.192, -0.01, 0.01);
  const orelhaD = orelhaE.clone();
  orelhaD.position.x = 0.192;
  cabeca.add(orelhaE, orelhaD);

  // Olhos (esclera + pupila + palpebra superior expressiva)
  const matOlho = new THREE.MeshBasicMaterial({ color: corOlho });
  const olhoE = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.034, 0.025), matOlho);
  olhoE.position.set(-0.072, 0.024, -0.192);
  const olhoD = olhoE.clone();
  olhoD.position.x = 0.072;

  const corPupila = corOlho === 0xff2424 ? 0x450a0a : 0x0f172a;
  const matPupila = new THREE.MeshBasicMaterial({ color: corPupila });
  const pupilaE = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.026, 0.028), matPupila);
  pupilaE.position.set(-0.070, 0.024, -0.194);
  const pupilaD = pupilaE.clone();
  pupilaD.position.x = 0.070;

  const palpebraE = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.022, 0.032), matPele);
  palpebraE.position.set(-0.072, 0.044, -0.193);
  const palpebraD = palpebraE.clone();
  palpebraD.position.x = 0.072;

  // Sobrancelhas
  const matSobrancelha = new THREE.MeshBasicMaterial({ color: corCabelo });
  const sobrancelhaE = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.016, 0.028), matSobrancelha);
  sobrancelhaE.position.set(-0.075, 0.064, -0.198);
  const sobrancelhaD = sobrancelhaE.clone();
  sobrancelhaD.position.x = 0.075;

  // Boca
  const boca = new THREE.Mesh(
    new THREE.BoxGeometry(0.068, 0.018, 0.028),
    new THREE.MeshBasicMaterial({ color: 0x291d18 })
  );
  boca.position.set(0, -0.084, -0.192);

  cabeca.add(olhoE, olhoD, pupilaE, pupilaD, palpebraE, palpebraD, sobrancelhaE, sobrancelhaD, boca);
  raiz.add(cabeca);

  // Perna articulada com juntas facetadas e cilindro afunilado
  function criarPernaArticulada(xPos) {
    const quadrilPivo = new THREE.Group();
    quadrilPivo.position.set(xPos, 0.78, 0);

    const juntaQuadril = new THREE.Mesh(new THREE.IcosahedronGeometry(0.095, 0), matCalca);
    quadrilPivo.add(juntaQuadril);

    const coxa = new THREE.Mesh(new THREE.CylinderGeometry(0.096, 0.076, 0.38, 7), matCalca);
    coxa.position.y = -0.19;
    coxa.castShadow = true;
    quadrilPivo.add(coxa);

    const joelhoPivo = new THREE.Group();
    joelhoPivo.position.set(0, -0.38, 0);

    const juntaJoelho = new THREE.Mesh(new THREE.IcosahedronGeometry(0.076, 0), matCalca);
    joelhoPivo.add(juntaJoelho);

    const canela = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.058, 0.34, 7), matCalca);
    canela.position.y = -0.17;
    canela.castShadow = true;
    joelhoPivo.add(canela);

    const bota = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.08, 0.24), matBota);
    bota.position.set(0, -0.34, -0.03);
    bota.castShadow = true;
    joelhoPivo.add(bota);

    const bicoBota = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.055, 0.09), matBota);
    bicoBota.position.set(0, -0.352, -0.14);
    bicoBota.castShadow = true;
    joelhoPivo.add(bicoBota);

    quadrilPivo.add(joelhoPivo);
    return { quadrilPivo, joelhoPivo };
  }

  // Braco articulado com ombro, cotovelo e mao com polegar
  function criarBracoArticulado(xPos, lado) {
    const ombroPivo = new THREE.Group();
    ombroPivo.position.set(xPos, 1.48, 0);

    const juntaOmbro = new THREE.Mesh(new THREE.IcosahedronGeometry(0.088, 0), matCasaco);
    juntaOmbro.castShadow = true;
    ombroPivo.add(juntaOmbro);

    const bracoSup = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.064, 0.31, 7), matCasaco);
    bracoSup.position.y = -0.155;
    bracoSup.castShadow = true;
    ombroPivo.add(bracoSup);

    const cotoveloPivo = new THREE.Group();
    cotoveloPivo.position.set(0, -0.31, 0);

    const juntaCotovelo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.064, 0), matCasaco);
    cotoveloPivo.add(juntaCotovelo);

    const antebraco = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.048, 0.27, 7), matCasaco);
    antebraco.position.y = -0.135;
    antebraco.castShadow = true;
    cotoveloPivo.add(antebraco);

    const maoGrupo = new THREE.Group();
    maoGrupo.position.y = -0.29;
    const palma = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.095, 0.055), matPele);
    palma.castShadow = true;
    const polegar = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.048, 0.028), matPele);
    polegar.position.set(-lado * 0.045, 0.01, -0.025);
    polegar.rotation.z = lado * 0.4;
    maoGrupo.add(palma, polegar);
    cotoveloPivo.add(maoGrupo);

    ombroPivo.add(cotoveloPivo);
    return { ombroPivo, cotoveloPivo, mao: maoGrupo };
  }

  const pernaE = criarPernaArticulada(-0.14);
  const pernaD = criarPernaArticulada(0.14);
  const bracoE = criarBracoArticulado(-0.32, -1);
  const bracoD = criarBracoArticulado(0.32, 1);

  let lanterna = null;
  let alvoLanterna = null;
  if (comLanterna) {
    bracoD.ombroPivo.rotation.x = 0.48;
    bracoD.cotoveloPivo.rotation.x = 0.88;

    const tuboLanterna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.035, 0.24, 6),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, flatShading: true })
    );
    tuboLanterna.rotation.x = Math.PI / 2;
    tuboLanterna.position.set(0, -0.31, -0.08);
    bracoD.cotoveloPivo.add(tuboLanterna);

    const lente = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.02, 6),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    lente.rotation.x = Math.PI / 2;
    lente.position.set(0, -0.31, -0.20);
    bracoD.cotoveloPivo.add(lente);

    lanterna = new THREE.SpotLight(0xe0f2fe, 58, 30, Math.PI / 5.4, 0.48, 1.1);
    lanterna.position.set(0, -0.31, -0.22);
    lanterna.castShadow = true;
    lanterna.shadow.mapSize.set(1024, 1024);

    alvoLanterna = new THREE.Object3D();
    if (scene) scene.add(alvoLanterna);
    lanterna.target = alvoLanterna;
    bracoD.cotoveloPivo.add(lanterna);
  }

  raiz.add(toraxGrupo, pernaE.quadrilPivo, pernaD.quadrilPivo, bracoE.ombroPivo, bracoD.ombroPivo);

  return {
    raiz,
    toraxGrupo,
    cabeca,
    olhoE,
    olhoD,
    palpebraE,
    palpebraD,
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
  p.olhoE.scale.set(1, 1, 1);
  p.olhoD.scale.set(1, 1, 1);
  p.palpebraE.position.y = 0.044;
  p.palpebraD.position.y = 0.044;
  p.sobrancelhaE.position.y = 0.064;
  p.sobrancelhaD.position.y = 0.064;
  p.sobrancelhaE.rotation.z = 0;
  p.sobrancelhaD.rotation.z = 0;
  p.boca.scale.set(1, 0.55, 1);

  if (expressao === "tenso") {
    p.palpebraE.position.y = 0.034;
    p.palpebraD.position.y = 0.034;
    p.sobrancelhaE.position.y = 0.052;
    p.sobrancelhaD.position.y = 0.052;
    p.sobrancelhaE.rotation.z = -0.26;
    p.sobrancelhaD.rotation.z = 0.26;
    p.boca.scale.set(0.85, 0.45, 1);
  } else if (expressao === "assustado") {
    p.olhoE.scale.set(1.22, 1.48, 1);
    p.olhoD.scale.set(1.22, 1.48, 1);
    p.palpebraE.position.y = 0.056;
    p.palpebraD.position.y = 0.056;
    p.sobrancelhaE.position.y = 0.084;
    p.sobrancelhaD.position.y = 0.084;
    p.sobrancelhaE.rotation.z = 0.24;
    p.sobrancelhaD.rotation.z = -0.24;
    const suspiro = 1.7 + Math.sin(t * 9) * 0.35;
    p.boca.scale.set(1.12, suspiro, 1);
  } else if (expressao === "sombrio") {
    p.palpebraE.position.y = 0.032;
    p.palpebraD.position.y = 0.032;
    p.sobrancelhaE.rotation.z = -0.35;
    p.sobrancelhaD.rotation.z = 0.35;
    p.boca.scale.set(1.2, 0.4, 1);
  }

  if (falando) {
    const movimentoBoca = 0.6 + Math.abs(Math.sin(t * 19)) * 1.9;
    p.boca.scale.y = movimentoBoca;
  }
}

export function animarCaminhada(p, t, andando = true, freq = 6.5) {
  // Respiracao sutil continua no torax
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
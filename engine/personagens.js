import * as THREE from "/node_modules/three/build/three.module.js";

function criarMalhaCabecaEsculpida(matPele) {
  const geo = new THREE.IcosahedronGeometry(0.22, 1);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Proporcao craniana humana
    x *= 0.84;
    z *= 0.94;

    // Achata levemente o plano frontal do rosto (-Z) para receber olhos e nariz sem clipping
    if (z < -0.13 && y > -0.08 && y < 0.08) {
      z = Math.max(z, -0.194);
    }

    // Afunilamento suave do maxilar e queixo na metade inferior
    if (y < -0.01) {
      const fatorQueixo = Math.min(1, Math.abs(y + 0.01) / 0.21);
      x *= 1 - fatorQueixo * 0.36;
      if (z < 0) {
        z = Math.max(z - fatorQueixo * 0.012, -0.196 + fatorQueixo * 0.025);
      } else {
        z *= 1 - fatorQueixo * 0.36;
      }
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

    x *= 0.88;
    z *= 0.99;

    // Recorta a area do rosto deixando franja limpa acima das sobrancelhas
    if (z < -0.05 && y < 0.082) {
      const corteFranja = 0.082 + Math.sin(x * 22) * 0.014;
      if (y < corteFranja) {
        y = corteFranja;
        z *= 0.86;
      }
    }

    if (z >= -0.05 && y < -0.11) {
      y = -0.11;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  const cabelo = new THREE.Mesh(geo, matCabelo);
  cabelo.position.set(0, 0.022, 0.014);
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
  const matSombraPele = new THREE.MeshStandardMaterial({ color: corPele, roughness: 0.9, flatShading: true });
  matSombraPele.color.multiplyScalar(0.68);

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

  // Tronco anatomico
  const toraxGrupo = new THREE.Group();
  toraxGrupo.position.y = 1.24;

  const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.62, 8), matCasaco);
  tronco.scale.set(1.18, 1, 0.68);
  tronco.castShadow = true;
  tronco.receiveShadow = true;
  toraxGrupo.add(tronco);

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

  // Cabeca e tracos faciais calibrados
  const cabeca = new THREE.Group();
  cabeca.position.y = 1.79;

  const cranio = criarMalhaCabecaEsculpida(matPele);
  cabeca.add(cranio);

  const cabelo = criarMalhaCabeloLowPoly(matCabelo);
  cabeca.add(cabelo);

  // Ponte nasal esculpida (prisma inclinado natural, sem cone pontudo)
  const ponteNasal = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.022, 0.072, 4), matPele);
  ponteNasal.rotation.y = Math.PI / 4;
  ponteNasal.rotation.x = -0.26;
  ponteNasal.position.set(0, 0.002, -0.203);
  ponteNasal.castShadow = true;

  const baseNariz = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.012, 0.024), matSombraPele);
  baseNariz.position.set(0, -0.032, -0.204);
  cabeca.add(ponteNasal, baseNariz);

  // Orelhas facetadas
  const orelhaE = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.064, 0.042), matPele);
  orelhaE.position.set(-0.186, -0.008, 0.01);
  const orelhaD = orelhaE.clone();
  orelhaD.position.x = 0.186;
  cabeca.add(orelhaE, orelhaD);

  // Olhos posicionados limpos sobre o plano facial (-0.194)
  const orbitaE = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.030, 0.010), matSombraPele);
  orbitaE.position.set(-0.066, 0.024, -0.196);
  const orbitaD = orbitaE.clone();
  orbitaD.position.x = 0.066;

  const matOlho = new THREE.MeshBasicMaterial({ color: corOlho });
  const olhoE = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.024, 0.010), matOlho);
  olhoE.position.set(-0.066, 0.024, -0.199);
  const olhoD = olhoE.clone();
  olhoD.position.x = 0.066;

  const corPupila = corOlho === 0xff2424 ? 0x450a0a : 0x0f172a;
  const matPupila = new THREE.MeshBasicMaterial({ color: corPupila });
  const pupilaE = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.022, 0.010), matPupila);
  pupilaE.position.set(-0.065, 0.024, -0.202);
  const pupilaD = pupilaE.clone();
  pupilaD.position.x = 0.065;

  const palpebraE = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.015, 0.012), matPele);
  palpebraE.position.set(-0.066, 0.034, -0.203);
  const palpebraD = palpebraE.clone();
  palpebraD.position.x = 0.066;

  // Sobrancelhas
  const matSobrancelha = new THREE.MeshBasicMaterial({ color: corCabelo });
  const sobrancelhaE = new THREE.Mesh(new THREE.BoxGeometry(0.060, 0.013, 0.014), matSobrancelha);
  sobrancelhaE.position.set(-0.068, 0.052, -0.202);
  sobrancelhaE.rotation.z = -0.06;
  const sobrancelhaD = sobrancelhaE.clone();
  sobrancelhaD.position.x = 0.068;
  sobrancelhaD.rotation.z = 0.06;

  // Boca discreta e proporcional
  const corBoca = corOlho === 0xff2424 ? 0x050608 : 0x4a322c;
  const boca = new THREE.Mesh(
    new THREE.BoxGeometry(0.056, 0.012, 0.012),
    new THREE.MeshBasicMaterial({ color: corBoca })
  );
  boca.position.set(0, -0.092, -0.188);

  cabeca.add(
    orbitaE, orbitaD,
    olhoE, olhoD,
    pupilaE, pupilaD,
    palpebraE, palpebraD,
    sobrancelhaE, sobrancelhaD,
    boca
  );
  raiz.add(cabeca);

  // Perna articulada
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

  // Braco articulado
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
  p.palpebraE.position.y = 0.034;
  p.palpebraD.position.y = 0.034;
  p.sobrancelhaE.position.y = 0.052;
  p.sobrancelhaD.position.y = 0.052;
  p.sobrancelhaE.rotation.z = -0.06;
  p.sobrancelhaD.rotation.z = 0.06;
  p.boca.scale.set(1, 0.75, 1);

  if (expressao === "tenso") {
    p.palpebraE.position.y = 0.028;
    p.palpebraD.position.y = 0.028;
    p.sobrancelhaE.position.y = 0.044;
    p.sobrancelhaD.position.y = 0.044;
    p.sobrancelhaE.rotation.z = -0.24;
    p.sobrancelhaD.rotation.z = 0.24;
    p.boca.scale.set(0.88, 0.65, 1);
  } else if (expressao === "assustado") {
    p.olhoE.scale.set(1.15, 1.32, 1);
    p.olhoD.scale.set(1.15, 1.32, 1);
    p.palpebraE.position.y = 0.042;
    p.palpebraD.position.y = 0.042;
    p.sobrancelhaE.position.y = 0.066;
    p.sobrancelhaD.position.y = 0.066;
    p.sobrancelhaE.rotation.z = 0.22;
    p.sobrancelhaD.rotation.z = -0.22;
    const suspiro = 1.85 + Math.sin(t * 9) * 0.35;
    p.boca.scale.set(1.08, suspiro, 1);
  } else if (expressao === "sombrio") {
    p.palpebraE.position.y = 0.027;
    p.palpebraD.position.y = 0.027;
    p.sobrancelhaE.rotation.z = -0.32;
    p.sobrancelhaD.rotation.z = 0.32;
    p.boca.scale.set(1.15, 0.55, 1);
  }

  if (falando) {
    const movimentoBoca = 0.6 + Math.abs(Math.sin(t * 19)) * 2.1;
    p.boca.scale.y = movimentoBoca;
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
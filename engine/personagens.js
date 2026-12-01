import * as THREE from "/node_modules/three/build/three.module.js";

export function criarPersonagem({
  corPele = 0xcbd5e1,
  corCasaco = 0x364b69,
  corCalca = 0x1b2538,
  corOlho = 0xf8fafc,
  comLanterna = false,
  comMochila = false,
  scene = null
} = {}) {
  const raiz = new THREE.Group();

  const matPele = new THREE.MeshStandardMaterial({ color: corPele, roughness: 0.84, flatShading: true });
  const matCasaco = new THREE.MeshStandardMaterial({ color: corCasaco, roughness: 0.86, flatShading: true });
  const matCalca = new THREE.MeshStandardMaterial({ color: corCalca, roughness: 0.88, flatShading: true });
  const matBota = new THREE.MeshStandardMaterial({ color: 0x0f131a, roughness: 0.92, flatShading: true });
  const matCabelo = new THREE.MeshStandardMaterial({ color: 0x141821, roughness: 0.9, flatShading: true });

  // Quadril e tronco
  const quadril = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.22, 0.28), matCalca);
  quadril.position.y = 0.82;
  quadril.castShadow = true;
  raiz.add(quadril);

  const tronco = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.64, 0.32), matCasaco);
  tronco.position.y = 1.24;
  tronco.castShadow = true;
  raiz.add(tronco);

  if (comMochila) {
    const mochila = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.52, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x262b26, roughness: 0.92, flatShading: true })
    );
    mochila.position.set(0, 1.26, 0.25);
    mochila.castShadow = true;
    raiz.add(mochila);
  }

  // Cabeca e expressoes faciais
  const cabeca = new THREE.Group();
  cabeca.position.y = 1.78;

  const cranio = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), matPele);
  cranio.castShadow = true;
  cabeca.add(cranio);

  const topoCabelo = new THREE.Mesh(new THREE.DodecahedronGeometry(0.245, 0), matCabelo);
  topoCabelo.position.set(0, 0.04, 0.03);
  topoCabelo.scale.set(1.02, 0.95, 1.02);
  cabeca.add(topoCabelo);

  const matOlho = new THREE.MeshBasicMaterial({ color: corOlho });
  const olhoE = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.038, 0.04), matOlho);
  olhoE.position.set(-0.08, 0.02, -0.21);
  const olhoD = olhoE.clone();
  olhoD.position.x = 0.08;

  const matSobrancelha = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const sobrancelhaE = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.03), matSobrancelha);
  sobrancelhaE.position.set(-0.08, 0.068, -0.215);
  const sobrancelhaD = sobrancelhaE.clone();
  sobrancelhaD.position.x = 0.08;

  const boca = new THREE.Mesh(
    new THREE.BoxGeometry(0.075, 0.022, 0.03),
    new THREE.MeshBasicMaterial({ color: 0x1e1b18 })
  );
  boca.position.set(0, -0.085, -0.215);

  cabeca.add(olhoE, olhoD, sobrancelhaE, sobrancelhaD, boca);
  raiz.add(cabeca);

  // Funcao auxiliar para perna articulada (coxa + joelho + canela + bota)
  function criarPernaArticulada(xPos) {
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

    const bota = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.25), matBota);
    bota.position.set(0, -0.34, -0.03);
    bota.castShadow = true;
    joelhoPivo.add(bota);

    quadrilPivo.add(joelhoPivo);
    return { quadrilPivo, joelhoPivo };
  }

  // Funcao auxiliar para braco articulado (braco + cotovelo + antebraco + mao)
  function criarBracoArticulado(xPos) {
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

  const pernaE = criarPernaArticulada(-0.15);
  const pernaD = criarPernaArticulada(0.15);
  const bracoE = criarBracoArticulado(-0.38);
  const bracoD = criarBracoArticulado(0.38);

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

  raiz.add(pernaE.quadrilPivo, pernaD.quadrilPivo, bracoE.ombroPivo, bracoD.ombroPivo);

  return {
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
    lanterna,
    alvoLanterna,
    comLanterna
  };
}

export function aplicarExpressao(p, expressao = "neutro", t = 0, falando = false) {
  p.olhoE.scale.set(1, 1, 1);
  p.olhoD.scale.set(1, 1, 1);
  p.sobrancelhaE.position.y = 0.068;
  p.sobrancelhaD.position.y = 0.068;
  p.sobrancelhaE.rotation.z = 0;
  p.sobrancelhaD.rotation.z = 0;
  p.boca.scale.set(1, 0.55, 1);

  if (expressao === "tenso") {
    p.olhoE.scale.set(1, 0.72, 1);
    p.olhoD.scale.set(1, 0.72, 1);
    p.sobrancelhaE.position.y = 0.056;
    p.sobrancelhaD.position.y = 0.056;
    p.sobrancelhaE.rotation.z = -0.26;
    p.sobrancelhaD.rotation.z = 0.26;
    p.boca.scale.set(0.85, 0.45, 1);
  } else if (expressao === "assustado") {
    p.olhoE.scale.set(1.25, 1.55, 1);
    p.olhoD.scale.set(1.25, 1.55, 1);
    p.sobrancelhaE.position.y = 0.088;
    p.sobrancelhaD.position.y = 0.088;
    p.sobrancelhaE.rotation.z = 0.24;
    p.sobrancelhaD.rotation.z = -0.24;
    const suspiro = 1.8 + Math.sin(t * 9) * 0.35;
    p.boca.scale.set(1.15, suspiro, 1);
  } else if (expressao === "sombrio") {
    p.olhoE.scale.set(1.3, 0.65, 1);
    p.olhoD.scale.set(1.3, 0.65, 1);
    p.sobrancelhaE.rotation.z = -0.35;
    p.sobrancelhaD.rotation.z = 0.35;
    p.boca.scale.set(1.25, 0.4, 1);
  }

  if (falando) {
    const movimentoBoca = 0.6 + Math.abs(Math.sin(t * 19)) * 1.9;
    p.boca.scale.y = movimentoBoca;
  }
}

export function animarCaminhada(p, t, andando = true, freq = 6.5) {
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

  // Quadril balanca para frente (+X) e para tras (-X)
  p.pernaE.quadrilPivo.rotation.x = balanco;
  p.pernaD.quadrilPivo.rotation.x = -balanco;

  // Joelho dobra para tras (-X) quando a perna avanca
  p.pernaE.joelhoPivo.rotation.x = -Math.max(0, Math.sin(fase)) * 0.92 - 0.05;
  p.pernaD.joelhoPivo.rotation.x = -Math.max(0, -Math.sin(fase)) * 0.92 - 0.05;

  // Braco livre acompanha com cotovelo levemente dobrado
  p.bracoE.ombroPivo.rotation.x = -balanco * 0.72;
  p.bracoE.cotoveloPivo.rotation.x = 0.25 + Math.max(0, -balanco) * 0.35;

  if (!p.comLanterna) {
    p.bracoD.ombroPivo.rotation.x = balanco * 0.72;
    p.bracoD.cotoveloPivo.rotation.x = 0.25 + Math.max(0, balanco) * 0.35;
  }

  return Math.abs(Math.cos(fase)) * 0.042;
}
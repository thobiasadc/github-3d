import * as THREE from "/node_modules/three/build/three.module.js";

function matMoto(cor, roughness = 0.6, metalness = 0.2) {
  return new THREE.MeshStandardMaterial({
    color: cor,
    roughness,
    metalness,
    flatShading: true
  });
}

export function criarMotoLowPoly({ corTanque = 0x991b1b, comLuzFarol = true } = {}) {
  const moto = new THREE.Group();

  const matPneu = matMoto(0x111318, 0.90, 0.05);
  const matMetal = matMoto(0x94a3b8, 0.35, 0.78);
  const matMetalEscuro = matMoto(0x1e293b, 0.50, 0.65);
  const matPintura = matMoto(corTanque, 0.42, 0.28);
  const matBanco = matMoto(0x18181b, 0.88, 0.04);

  // 1. Rodas dianteira (-0.64) e traseira (+0.64)
  const rodas = [];
  [-0.64, 0.64].forEach((zRoda) => {
    const rodaGrupo = new THREE.Group();
    rodaGrupo.position.set(0, 0.28, zRoda);

    const pneu = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.062, 10, 20), matPneu);
    pneu.rotation.y = Math.PI / 2;
    pneu.castShadow = true;
    pneu.receiveShadow = true;

    const aro = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.016, 6, 18), matMetal);
    aro.rotation.y = Math.PI / 2;

    const cubo = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.11, 10), matMetal);
    cubo.rotation.z = Math.PI / 2;

    // Raios cruzados
    for (let i = 0; i < 6; i++) {
      const raio = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.31, 0.012), matMetal);
      raio.rotation.x = (i * Math.PI) / 6;
      rodaGrupo.add(raio);
    }

    rodaGrupo.add(pneu, aro, cubo);
    moto.add(rodaGrupo);
    rodas.push(rodaGrupo);
  });

  // 2. Quadro, motor, escapamento e balanca traseira
  const motor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.34), matMetalEscuro);
  motor.position.set(0, 0.40, -0.02);
  motor.castShadow = true;
  moto.add(motor);

  const cilindroMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.18, 8), matMetal);
  cilindroMotor.position.set(0, 0.52, -0.09);
  cilindroMotor.rotation.x = 0.25;
  moto.add(cilindroMotor);

  const escapamento = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.036, 0.78, 8), matMetal);
  escapamento.rotation.x = Math.PI / 2 - 0.10;
  escapamento.position.set(0.14, 0.30, 0.26);
  escapamento.castShadow = true;
  moto.add(escapamento);

  const balanca = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.52), matMetalEscuro);
  balanca.position.set(0, 0.31, 0.38);
  moto.add(balanca);

  // 3. Tanque de combustivel + banco ergonomico + rabeta
  const tanque = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.19, 0.38), matPintura);
  tanque.position.set(0, 0.69, -0.14);
  tanque.rotation.x = 0.12;
  tanque.castShadow = true;
  moto.add(tanque);

  const tampaTanque = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 10), matMetal);
  tampaTanque.position.set(0, 0.79, -0.14);
  moto.add(tampaTanque);

  const banco = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.095, 0.48), matBanco);
  banco.position.set(0, 0.62, 0.22);
  banco.rotation.x = -0.04;
  banco.castShadow = true;
  moto.add(banco);

  const rabeta = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.10, 0.24), matPintura);
  rabeta.position.set(0, 0.65, 0.52);
  rabeta.rotation.x = -0.18;
  moto.add(rabeta);

  const lanternaTraseira = new THREE.Mesh(
    new THREE.BoxGeometry(0.10, 0.045, 0.035),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  lanternaTraseira.position.set(0, 0.65, 0.64);
  moto.add(lanternaTraseira);

  // 4. Conjunto dianteiro articulado (mesa + garfo + guidao + manoplas + farol)
  const conjuntoGuidao = new THREE.Group();
  conjuntoGuidao.position.set(0, 0.85, -0.30);
  moto.add(conjuntoGuidao);

  // Bengala dupla do garfo dianteiro
  [-0.085, 0.085].forEach((xg) => {
    const bengala = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 8), matMetal);
    bengala.position.set(xg, -0.28, -0.16);
    bengala.rotation.x = 0.46;
    bengala.castShadow = true;
    conjuntoGuidao.add(bengala);
  });

  const paralamaF = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.26), matPintura);
  paralamaF.position.set(0, -0.34, -0.28);
  paralamaF.rotation.x = 0.32;
  conjuntoGuidao.add(paralamaF);

  // Barra do guidao + manoplas ergonomicas (x = +-0.23, y = 0.88, z = -0.30 no espaco da moto)
  const barraGuidao = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.46, 8), matMetal);
  barraGuidao.rotation.z = Math.PI / 2;
  barraGuidao.position.set(0, 0.03, 0);
  conjuntoGuidao.add(barraGuidao);

  const manoplaEsq = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.10, 10), matBanco);
  manoplaEsq.rotation.z = Math.PI / 2;
  manoplaEsq.position.set(-0.23, 0.03, 0);
  conjuntoGuidao.add(manoplaEsq);

  const manoplaDir = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.10, 10), matBanco);
  manoplaDir.rotation.z = Math.PI / 2;
  manoplaDir.position.set(0.23, 0.03, 0);
  conjuntoGuidao.add(manoplaDir);

  // Retrovisores
  [-0.20, 0.20].forEach((xr) => {
    const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 6), matMetalEscuro);
    haste.position.set(xr, 0.09, -0.02);
    haste.rotation.z = xr < 0 ? 0.25 : -0.25;
    const espelho = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.045, 0.015), matMetalEscuro);
    espelho.position.set(xr * 1.15, 0.15, -0.02);
    conjuntoGuidao.add(haste, espelho);
  });

  // Painel + Farol redondo amarelo
  const painel = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.06), matMetalEscuro);
  painel.position.set(0, 0.04, -0.07);
  painel.rotation.x = -0.35;
  conjuntoGuidao.add(painel);

  const carcacaFarol = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.072, 0.11, 12), matMetalEscuro);
  carcacaFarol.rotation.x = Math.PI / 2;
  carcacaFarol.position.set(0, -0.07, -0.14);
  conjuntoGuidao.add(carcacaFarol);

  const lenteFarol = new THREE.Mesh(
    new THREE.CylinderGeometry(0.078, 0.078, 0.018, 12),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  lenteFarol.rotation.x = Math.PI / 2;
  lenteFarol.position.set(0, -0.07, -0.195);
  conjuntoGuidao.add(lenteFarol);

  // 5. Pedaleiras fisicas (x = +-0.20, y = 0.26, z = -0.06) + ancoras de encaixe
  const pedaleiraEsq = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.10, 8), matBanco);
  pedaleiraEsq.rotation.z = Math.PI / 2;
  pedaleiraEsq.position.set(-0.20, 0.26, -0.06);
  moto.add(pedaleiraEsq);

  const pedaleiraDir = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.10, 8), matBanco);
  pedaleiraDir.rotation.z = Math.PI / 2;
  pedaleiraDir.position.set(0.20, 0.26, -0.06);
  moto.add(pedaleiraDir);

  const assento = new THREE.Object3D();
  assento.position.set(0, 0.65, 0.10);
  moto.add(assento);

  let farol = null;
  let alvoFarol = null;
  if (comLuzFarol) {
    farol = new THREE.SpotLight(0xffd466, 36, 38, Math.PI / 3.4, 0.65, 1.35);
    farol.position.set(0, -0.07, -0.22);
    farol.castShadow = true;
    farol.shadow.mapSize.set(1024, 1024);

    alvoFarol = new THREE.Object3D();
    alvoFarol.position.set(0, -0.45, -14.0);
    farol.target = alvoFarol;
    conjuntoGuidao.add(farol);
    conjuntoGuidao.add(alvoFarol);
  }

  moto.userData.ancoras = {
    assento,
    conjuntoGuidao, retrovisorEsq, retrovisorDir, retrovisorEsq, retrovisorDir,
    manoplaEsq,
    manoplaDir,
    pedaleiraEsq,
    pedaleiraDir,
    rodas
  };

  
  // __DOIS_RETROVISORES__ - Dois retrovisores identicos ancorados no guidao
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
  
  let retrovisorEsq = null;
  let retrovisorDir = null;
  if (typeof conjuntoGuidao !== "undefined" && conjuntoGuidao) {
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
    if (moto && moto.userData && moto.userData.ancoras) {
      moto.userData.ancoras.retrovisorEsq = retrovisorEsq;
      moto.userData.ancoras.retrovisorDir = retrovisorDir;
    }
  }
  return { moto, farol, alvoFarol };
}

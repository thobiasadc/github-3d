import * as THREE from "/node_modules/three/build/three.module.js";
import {
  criarPersonagem,
  animarCaminhada,
  animarPilotoMoto,
  animarFiguraAgachada
} from "/engine/personagens.js";
import {
  lerp,
  easeOutCubic,
  easeInOutCubic,
  progressoCena,
  aplicarCameraCinematografica
} from "/engine/camera.js";

function criarMotoLowPoly() {
  const moto = new THREE.Group();
  const matPneu = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.9, flatShading: true });
  const matAro = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.7, flatShading: true });
  const matTanque = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.45, metalness: 0.3, flatShading: true });
  const matMotor = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.6, flatShading: true });

  [-0.68, 0.68].forEach((zRoda) => {
    const pneu = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.075, 8, 16), matPneu);
    pneu.rotation.y = Math.PI / 2;
    pneu.position.set(0, 0.35, zRoda);
    pneu.castShadow = true;
    const cubo = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 8), matAro);
    cubo.rotation.z = Math.PI / 2;
    cubo.position.set(0, 0.35, zRoda);
    moto.add(pneu, cubo);
  });

  const motor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.30, 0.44), matMotor);
  motor.position.set(0, 0.48, 0.02);
  motor.castShadow = true;
  moto.add(motor);

  const tanque = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.48), matTanque);
  tanque.position.set(0, 0.78, -0.16);
  tanque.rotation.x = 0.14;
  tanque.castShadow = true;
  moto.add(tanque);

  const banco = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.56), matPneu);
  banco.position.set(0, 0.73, 0.32);
  banco.castShadow = true;
  moto.add(banco);

  const garfo = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.66, 0.08), matAro);
  garfo.position.set(0, 0.66, -0.54);
  garfo.rotation.x = 0.32;
  moto.add(garfo);

  const guidao = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.68, 8), matAro);
  guidao.rotation.z = Math.PI / 2;
  guidao.position.set(0, 0.98, -0.44);
  moto.add(guidao);

  const carcacaFarol = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.085, 0.13, 10), matMotor);
  carcacaFarol.rotation.x = Math.PI / 2;
  carcacaFarol.position.set(0, 0.88, -0.58);
  moto.add(carcacaFarol);

  const lenteAmarela = new THREE.Mesh(
    new THREE.CylinderGeometry(0.092, 0.092, 0.02, 10),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  lenteAmarela.rotation.x = Math.PI / 2;
  lenteAmarela.position.set(0, 0.88, -0.645);
  moto.add(lenteAmarela);

  // Lanterna traseira vermelha acesa
  const lanternaTraseira = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.055, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  lanternaTraseira.position.set(0, 0.74, 0.62);
  moto.add(lanternaTraseira);

  // Farol amarelo potente iluminando a reta de picarra e a mulher
  const farol = new THREE.SpotLight(0xffd15c, 190, 38, Math.PI / 3.8, 0.42, 0.95);
  farol.position.set(0, 0.88, -0.68);
  farol.castShadow = true;
  farol.shadow.mapSize.set(1024, 1024);

  const alvoFarol = new THREE.Object3D();
  alvoFarol.position.set(-1.55, 0.45, -14.5);
  farol.target = alvoFarol;
  moto.add(farol);

  // Luz ambiente local do farol para banhar a moto e o protagonista ao lado dela
  const brilhoProximo = new THREE.PointLight(0xffcf56, 4.2, 6.5);
  brilhoProximo.position.set(-0.35, 1.15, -0.85);
  moto.add(brilhoProximo);

  return { moto, farol, alvoFarol };
}

export function criarCenarioParedaoAcude(scene) {
  const grupo = new THREE.Group();
  scene.add(grupo);

  scene.background = new THREE.Color(0x060b16);
  scene.fog = new THREE.FogExp2(0x060b16, 0.017);

  const luzLuar = new THREE.HemisphereLight(0x6d8ec7, 0x241e18, 1.25);
  grupo.add(luzLuar);

  const dirLuar = new THREE.DirectionalLight(0x9ec0f8, 1.45);
  dirLuar.position.set(16, 26, 10);
  dirLuar.castShadow = true;
  dirLuar.shadow.mapSize.set(1024, 1024);
  grupo.add(dirLuar);

  // 1. Espelho d'agua profundo do acude (lado direito x > 3.2) com reflexo lunar
  const agua = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 120),
    new THREE.MeshStandardMaterial({
      color: 0x07192e,
      roughness: 0.14,
      metalness: 0.86,
      flatShading: true
    })
  );
  agua.rotation.x = -Math.PI / 2;
  agua.position.set(47, -1.65, -25);
  grupo.add(agua);

  // Reflexo prateado da lua na agua parada
  const reflexoLua = new THREE.Mesh(
    new THREE.PlaneGeometry(3.5, 48),
    new THREE.MeshBasicMaterial({ color: 0x1e3a5f, transparent: true, opacity: 0.35 })
  );
  reflexoLua.rotation.x = -Math.PI / 2;
  reflexoLua.position.set(14.5, -1.63, -24);
  grupo.add(reflexoLua);

  // 2. Macico do paredao do acude (barragem elevada com talude inclinado de pedra para a agua e talude de terra para o vale)
  const corpoBarragem = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 2.2, 110),
    new THREE.MeshStandardMaterial({ color: 0x3b3127, roughness: 0.95, flatShading: true })
  );
  corpoBarragem.position.set(-0.2, -1.10, -25);
  corpoBarragem.receiveShadow = true;
  grupo.add(corpoBarragem);

  // Talude inclinado de enrocamento de pedra (lado da agua x = 2.4 -> 4.6)
  const taludePedra = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 2.5, 110),
    new THREE.MeshStandardMaterial({ color: 0x333945, roughness: 0.95, flatShading: true })
  );
  taludePedra.position.set(3.15, -1.15, -25);
  taludePedra.rotation.z = -0.68;
  taludePedra.receiveShadow = true;
  grupo.add(taludePedra);

  // Blocos de granito irregular revestindo todo o talude de pedra do paredao
  const matGranito = new THREE.MeshStandardMaterial({ color: 0x454c59, roughness: 0.92, flatShading: true });
  for (let z = 14; z >= -48; z -= 1.8) {
    for (let camada = 0; camada < 3; camada++) {
      const r = 0.28 + Math.abs(Math.sin(z * 1.3 + camada)) * 0.22;
      const bloco = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), matGranito);
      bloco.position.set(
        2.55 + camada * 0.65 + Math.sin(z + camada) * 0.14,
        -0.18 - camada * 0.52,
        z + (camada % 2) * 0.8
      );
      bloco.castShadow = true;
      bloco.receiveShadow = true;
      grupo.add(bloco);
    }
  }

  // Meio-fio / balizadores de concreto na borda da agua (tipico de paredao de acude publico)
  const matConcreto = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85, flatShading: true });
  for (let z = 14; z >= -46; z -= 3.5) {
    const balizador = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.55, 0.22), matConcreto);
    balizador.position.set(2.35, 0.27, z);
    balizador.castShadow = true;
    grupo.add(balizador);
  }

  // 3. Pista de picarra na crista do paredao (5.0m de largura) + trilhos de pneu
  const pistaPicarra = new THREE.Mesh(
    new THREE.BoxGeometry(5.0, 0.08, 110),
    new THREE.MeshStandardMaterial({ color: 0x5c4631, roughness: 0.94, flatShading: true })
  );
  pistaPicarra.position.set(-0.15, 0.0, -25);
  pistaPicarra.receiveShadow = true;
  grupo.add(pistaPicarra);

  const matTrilho = new THREE.MeshStandardMaterial({ color: 0x423121, roughness: 0.96, flatShading: true });
  [-0.55, 0.55].forEach((xTrilho) => {
    const sulco = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.02, 110), matTrilho);
    sulco.position.set(xTrilho, 0.045, -25);
    sulco.receiveShadow = true;
    grupo.add(sulco);
  });

  // 4. Talude seco a jusante (lado esquerdo x < -2.6) e caatinga
  const taludeTerra = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 2.5, 110),
    new THREE.MeshStandardMaterial({ color: 0x2c231b, roughness: 0.96, flatShading: true })
  );
  taludeTerra.position.set(-3.6, -1.15, -25);
  taludeTerra.rotation.z = 0.65;
  grupo.add(taludeTerra);

  const valeSeco = new THREE.Mesh(
    new THREE.BoxGeometry(45, 0.3, 110),
    new THREE.MeshStandardMaterial({ color: 0x1e1812, roughness: 0.98, flatShading: true })
  );
  valeSeco.position.set(-25, -1.9, -25);
  grupo.add(valeSeco);

  // Serrotes (montanhas do sertao) ao fundo no horizonte
  const matSerrote = new THREE.MeshStandardMaterial({ color: 0x0b1324, roughness: 0.95, flatShading: true });
  [
    [-18, -58, 16, 8.5],
    [4, -62, 22, 11.0],
    [28, -56, 18, 9.0]
  ].forEach(([sx, sz, sr, sh]) => {
    const serrote = new THREE.Mesh(new THREE.ConeGeometry(sr, sh, 6), matSerrote);
    serrote.position.set(sx, sh * 0.42 - 1.5, sz);
    grupo.add(serrote);
  });

  // Cerca de estacas de madeira e arame na margem esquerda do paredao (x = -2.35)
  const matEstaca = new THREE.MeshStandardMaterial({ color: 0x362518, roughness: 0.95, flatShading: true });
  const matArame = new THREE.MeshBasicMaterial({ color: 0x475569 });
  for (let z = 12; z >= -42; z -= 3.0) {
    const estaca = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.072, 1.18, 5), matEstaca);
    estaca.position.set(-2.35, 0.58, z);
    estaca.rotation.z = Math.sin(z * 1.3) * 0.06;
    estaca.castShadow = true;
    grupo.add(estaca);
  }
  [0.44, 0.80].forEach((altFio) => {
    const fio = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 54), matArame);
    fio.position.set(-2.35, altFio, -15);
    grupo.add(fio);
  });

  // Mandacarus na beira do talude
  function criarMandacaru(x, z, esc) {
    const g = new THREE.Group();
    const matCacto = new THREE.MeshStandardMaterial({ color: 0x1e3a27, roughness: 0.88, flatShading: true });
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.6, 6), matCacto);
    t.position.y = 1.3;
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 1.0, 6), matCacto);
    b1.position.set(0.25, 1.55, 0);
    b1.rotation.z = -0.38;
    g.add(t, b1);
    g.position.set(x, -0.35, z);
    g.scale.setScalar(esc);
    grupo.add(g);
  }
  criarMandacaru(-3.1, -5.5, 1.05);
  criarMandacaru(-3.2, -17.5, 1.25);
  criarMandacaru(-3.0, -26.0, 1.15);

  // Curva do sangradouro ao fundo (estrutura de concreto cruzando a ponta do paredao)
  const sangradouro = new THREE.Mesh(
    new THREE.BoxGeometry(8.5, 1.2, 2.2),
    matConcreto
  );
  sangradouro.position.set(0.8, 0.35, -34.0);
  sangradouro.rotation.y = -0.32;
  grupo.add(sangradouro);

  // 5. Moto com farol amarelo aceso
  const { moto, farol, alvoFarol } = criarMotoLowPoly();
  grupo.add(moto);
  grupo.add(alvoFarol);

  // 6. Mulher agachada chorando na beira da cerca (x = -1.65, z = -14.5)
  const mulher = criarPersonagem({
    modeloUrl: "/assets/personagens/mulher.fbx",
    comLanterna: false,
    preservarMateriais: true,
    alturaCustom: 1.68,
    scene
  });
  grupo.add(mulher.raiz);

  // Poeira seca iluminada pelo farol amarelo
  const totalParticulas = 180;
  const posParticulas = new Float32Array(totalParticulas * 3);
  const metaParticulas = [];
  for (let i = 0; i < totalParticulas; i++) {
    const r1 = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const r2 = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const r3 = (Math.sin(i * 45.164) * 43758.5453) % 1;
    metaParticulas.push({
      x: (Math.abs(r1) - 0.5) * 4.5,
      y: 0.15 + Math.abs(r2) * 2.2,
      z: -8.5 - Math.abs(r3) * 9.0,
      phase: Math.abs(r1) * 6.28
    });
  }
  const geoPoeira = new THREE.BufferGeometry();
  geoPoeira.setAttribute("position", new THREE.BufferAttribute(posParticulas, 3));
  const poeira = new THREE.Points(
    geoPoeira,
    new THREE.PointsMaterial({ color: 0xfef08a, size: 0.04, transparent: true, opacity: 0.55, depthWrite: false })
  );
  grupo.add(poeira);

  function atualizar(t, cena, { protagonista, vulto }, camera) {
    if (vulto && vulto.raiz) vulto.raiz.visible = false;

    const p = progressoCena(t, cena);
    const pSmooth = easeInOutCubic(p);

    // 0s - 13.5s: Camera bem do alto e longe acompanha a moto cruzando o paredao
    // 13.5s+: Corta a camera e ele JA ESTA FORA DA MOTO, parado ao lado dela com farol aceso
    const tCorteForaMoto = 13.5;
    const tCorteChoro = 28.5;

    const zMoto = t < tCorteForaMoto
      ? lerp(10.0, -9.8, easeOutCubic(t / tCorteForaMoto))
      : -10.0;

    const vibMotor = Math.sin(t * 48) * 0.004;
    moto.position.set(0.25, 0.04 + vibMotor, zMoto);
    moto.rotation.y = 0.12;

    const progLevantar = t <= tCorteChoro
      ? 0
      : easeInOutCubic(Math.min(1, (t - tCorteChoro) / 6.2));

    // Farol amarelo aponta direto para a mulher na beira da cerca (-1.65, y, -14.5)
    alvoFarol.position.set(-1.65, lerp(0.55, 1.45, progLevantar), -14.5);
    farol.intensity = 190 * (0.95 + 0.05 * Math.sin(t * 41));

    // Protagonista: antes de 13.5s vai na moto (vista bem do alto); depois de 13.5s ja esta de pe ao lado da moto
    protagonista.raiz.visible = true;
    protagonista.cabeca.rotation.set(0, 0, 0);

    if (t < tCorteForaMoto) {
      protagonista.raiz.position.set(0.25, 0.04, zMoto + 0.18);
      protagonista.raiz.rotation.y = 0.12;
      animarPilotoMoto(protagonista, t);
    } else if (t >= 24.5 && t < 28.5) {
      // Da dois passos na poeira ao lado da moto chamando por ajuda
      const uPassos = easeInOutCubic((t - 24.5) / 4.0);
      protagonista.raiz.position.set(lerp(-0.55, -0.78, uPassos), 0.04, lerp(-10.1, -11.35, uPassos));
      protagonista.raiz.rotation.y = 0.25;
      animarCaminhada(protagonista, t, true, 5.2);
    } else if (t < 24.5) {
      // Parado em pe ao lado esquerdo da moto ligada
      protagonista.raiz.position.set(-0.55, 0.04, -10.1);
      protagonista.raiz.rotation.y = 0.22;
      animarCaminhada(protagonista, t, false, 5.2);
    } else {
      // Parado apos os dois passos observando ela levantar
      protagonista.raiz.position.set(-0.78, 0.04, -11.35);
      protagonista.raiz.rotation.y = 0.28;
      animarCaminhada(protagonista, t, false, 5.2);
    }

    // Mulher agachada chorando na beira da cerca (-1.65, 0.04, -14.5)
    mulher.raiz.visible = true;
    mulher.raiz.position.set(-1.65, 0.04, -14.5);
    mulher.raiz.rotation.y = -2.25;
    mulher.cabeca.rotation.set(0, 0, 0);

    if (t > 34.2) {
      const uCabeca = easeOutCubic(Math.min(1, (t - 34.2) / 1.8));
      mulher.cabeca.rotation.y = lerp(0, -1.15, uCabeca);
      mulher.cabeca.rotation.x = lerp(0, -0.06, uCabeca);
    }
    animarFiguraAgachada(mulher, t, progLevantar);

    for (let i = 0; i < totalParticulas; i++) {
      const m = metaParticulas[i];
      posParticulas[i * 3] = m.x + Math.sin(t * 0.7 + m.phase) * 0.2;
      posParticulas[i * 3 + 1] = m.y + Math.cos(t * 0.5 + m.phase) * 0.1;
      posParticulas[i * 3 + 2] = m.z;
    }
    geoPoeira.attributes.position.needsUpdate = true;

    // Cameras: bem altas e amplas no comeco; aproximam apenas nos detalhes finais
    let camX = 0, camY = 1.6, camZ = 0;
    let alvoX = 0, alvoY = 1.0, alvoZ = -10;
    let nivelTremor = 0.010;
    let fov = 48;

    if (cena.camera === "gancho_moto") {
      // Plano geral bem alto e distante mostrando todo o paredao, agua e moto cruzando
      camX = lerp(9.5, 7.2, pSmooth);
      camY = lerp(11.5, 9.2, pSmooth);
      camZ = zMoto + lerp(9.0, 7.5, pSmooth);
      alvoX = 0.0;
      alvoY = 0.4;
      alvoZ = zMoto - 4.0;
      nivelTremor = 0.008;
      fov = 50;
    } else if (cena.camera === "atalho_acude") {
      // Drone alto acompanhando o paredao de pedra ate a curva do sangradouro
      camX = lerp(7.2, 5.4, pSmooth);
      camY = lerp(9.2, 7.4, pSmooth);
      camZ = zMoto + 6.5;
      alvoX = -0.3;
      alvoY = 0.4;
      alvoZ = zMoto - 6.0;
      nivelTremor = 0.008;
      fov = 50;
    } else if (cena.camera === "farol_figura") {
      // Corte aberto: ele ja esta fora da moto ao lado dela, facho amarelo ilumina a mulher na cerca
      camX = lerp(3.4, 2.8, pSmooth);
      camY = lerp(2.8, 2.4, pSmooth);
      camZ = -7.2;
      alvoX = -0.65;
      alvoY = 0.85;
      alvoZ = -12.6;
      nivelTremor = 0.010;
      fov = 48;
    } else if (cena.camera === "passos_poeira") {
      // Plano medio aberto: moto parada com farol aceso, mecanico da 2 passos na poeira
      camX = lerp(2.9, 2.5, pSmooth);
      camY = 2.25;
      camZ = -7.8;
      alvoX = -0.75;
      alvoY = 0.95;
      alvoZ = -12.4;
      nivelTremor = 0.012;
      fov = 46;
    } else if (cena.camera === "corte_seco") {
      // Agora comeca a chegar nos detalhes: camera media na cerca quando o choro corta
      camX = 0.85;
      camY = 1.15;
      camZ = -10.8;
      alvoX = -1.65;
      alvoY = lerp(0.65, 1.05, pSmooth);
      alvoZ = -14.5;
      nivelTremor = 0.004;
      fov = 42;
    } else if (cena.camera === "levantando_lento") {
      // Aproxima enquanto ela sobe devagar sem apoiar as maos e abaixa os bracos moles
      camX = lerp(0.65, 0.25, pSmooth);
      camY = lerp(1.15, 1.48, pSmooth);
      camZ = lerp(-11.2, -11.8, pSmooth);
      alvoX = -1.65;
      alvoY = lerp(1.05, 1.38, pSmooth);
      alvoZ = -14.5;
      nivelTremor = 0.007;
      fov = lerp(42, 35, pSmooth);
    } else {
      // Detalhe final (climax): close quando ela vira a cabeca direto para a luz do farol
      camX = -0.55;
      camY = 1.58;
      camZ = -12.65;
      alvoX = -1.65;
      alvoY = 1.54;
      alvoZ = -14.5;
      nivelTremor = 0.012;
      fov = lerp(35, 27, pSmooth);
    }

    aplicarCameraCinematografica({
      camera,
      t,
      cena,
      camX,
      camY,
      camZ,
      alvoX,
      alvoY,
      alvoZ,
      nivelTremor,
      fov
    });
  }

  return { grupo, atualizar };
}
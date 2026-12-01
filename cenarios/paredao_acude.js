import * as THREE from "/node_modules/three/build/three.module.js";
import {
  criarPersonagem,
  animarCaminhada,
  animarPilotoMoto,
  animarFiguraAgachada,
  aplicarPosturaParada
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

  const lanternaTraseira = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.055, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  lanternaTraseira.position.set(0, 0.74, 0.62);
  moto.add(lanternaTraseira);

  const farol = new THREE.SpotLight(0xffd15c, 220, 40, Math.PI / 3.6, 0.42, 0.95);
  farol.position.set(0, 0.88, -0.68);
  farol.castShadow = true;
  farol.shadow.mapSize.set(1024, 1024);

  const alvoFarol = new THREE.Object3D();
  alvoFarol.position.set(-1.55, 0.45, -14.5);
  farol.target = alvoFarol;
  moto.add(farol);

  const brilhoProximo = new THREE.PointLight(0xffcf56, 4.5, 6.5);
  brilhoProximo.position.set(-0.35, 1.15, -0.85);
  moto.add(brilhoProximo);

  return { moto, farol, alvoFarol };
}

export function criarCenarioParedaoAcude(scene) {
  const grupo = new THREE.Group();
  scene.add(grupo);

  scene.background = new THREE.Color(0x060b16);
  scene.fog = new THREE.FogExp2(0x060b16, 0.016);

  const luzLuar = new THREE.HemisphereLight(0x6d8ec7, 0x241e18, 1.3);
  grupo.add(luzLuar);

  const dirLuar = new THREE.DirectionalLight(0x9ec0f8, 1.45);
  dirLuar.position.set(16, 26, 10);
  dirLuar.castShadow = true;
  dirLuar.shadow.mapSize.set(1024, 1024);
  grupo.add(dirLuar);

  // Luz suave de contorno para garantir leitura clara dos rostos nos closes
  const luzClose = new THREE.PointLight(0xbfd7ff, 2.8, 4.2);
  grupo.add(luzClose);

  // 1. Espelho d'agua profundo do acude (lado direito x > 3.2)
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

  const reflexoLua = new THREE.Mesh(
    new THREE.PlaneGeometry(3.5, 48),
    new THREE.MeshBasicMaterial({ color: 0x1e3a5f, transparent: true, opacity: 0.35 })
  );
  reflexoLua.rotation.x = -Math.PI / 2;
  reflexoLua.position.set(14.5, -1.63, -24);
  grupo.add(reflexoLua);

  // 2. Macico do paredao do acude + talude inclinado de granito
  const corpoBarragem = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 2.2, 110),
    new THREE.MeshStandardMaterial({ color: 0x3b3127, roughness: 0.95, flatShading: true })
  );
  corpoBarragem.position.set(-0.2, -1.10, -25);
  corpoBarragem.receiveShadow = true;
  grupo.add(corpoBarragem);

  const taludePedra = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 2.5, 110),
    new THREE.MeshStandardMaterial({ color: 0x333945, roughness: 0.95, flatShading: true })
  );
  taludePedra.position.set(3.15, -1.15, -25);
  taludePedra.rotation.z = -0.68;
  taludePedra.receiveShadow = true;
  grupo.add(taludePedra);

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

  const matConcreto = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85, flatShading: true });
  for (let z = 14; z >= -46; z -= 3.5) {
    const balizador = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.55, 0.22), matConcreto);
    balizador.position.set(2.35, 0.27, z);
    balizador.castShadow = true;
    grupo.add(balizador);
  }

  // 3. Pista de picarra na crista do paredao
  const pistaPicarra = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.08, 110),
    new THREE.MeshStandardMaterial({ color: 0x5c4631, roughness: 0.94, flatShading: true })
  );
  pistaPicarra.position.set(-0.2, 0.0, -25);
  pistaPicarra.receiveShadow = true;
  grupo.add(pistaPicarra);

  const matTrilho = new THREE.MeshStandardMaterial({ color: 0x423121, roughness: 0.96, flatShading: true });
  [-0.55, 0.55].forEach((xTrilho) => {
    const sulco = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.02, 110), matTrilho);
    sulco.position.set(xTrilho, 0.045, -25);
    sulco.receiveShadow = true;
    grupo.add(sulco);
  });

  // Terreno seco nivelado atras da cerca (nao obstrui a visao)
  const margemEsquerda = new THREE.Mesh(
    new THREE.BoxGeometry(26, 0.08, 110),
    new THREE.MeshStandardMaterial({ color: 0x261f18, roughness: 0.96, flatShading: true })
  );
  margemEsquerda.position.set(-15.5, -0.01, -25);
  margemEsquerda.receiveShadow = true;
  grupo.add(margemEsquerda);

  // Serrotes ao fundo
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

  // 4. Cerca de estacas finas e 3 fios de arame farpado (100% vazada/transparente entre as estacas)
  const matEstaca = new THREE.MeshStandardMaterial({ color: 0x3b281a, roughness: 0.95, flatShading: true });
  const matArame = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4, metalness: 0.8 });
  for (let z = 12; z >= -42; z -= 3.4) {
    const estaca = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.052, 1.15, 5), matEstaca);
    estaca.position.set(-2.25, 0.58, z);
    estaca.rotation.z = Math.sin(z * 1.3) * 0.04;
    estaca.castShadow = true;
    grupo.add(estaca);
  }
  [0.35, 0.65, 0.95].forEach((altFio) => {
    const fio = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 54, 4), matArame);
    fio.rotation.x = Math.PI / 2;
    fio.position.set(-2.25, altFio, -15);
    grupo.add(fio);
  });

  // Mandacarus longe da area da mulher para nao bloquear a camera
  function criarMandacaru(x, z, esc) {
    const g = new THREE.Group();
    const matCacto = new THREE.MeshStandardMaterial({ color: 0x1e3a27, roughness: 0.88, flatShading: true });
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.6, 6), matCacto);
    t.position.y = 1.3;
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 1.0, 6), matCacto);
    b1.position.set(0.25, 1.55, 0);
    b1.rotation.z = -0.38;
    g.add(t, b1);
    g.position.set(x, 0.02, z);
    g.scale.setScalar(esc);
    grupo.add(g);
  }
  criarMandacaru(-3.6, -5.0, 1.05);
  criarMandacaru(-4.2, -21.0, 1.25);

  // Curva do sangradouro ao fundo
  const sangradouro = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.2, 2.2), matConcreto);
  sangradouro.position.set(0.8, 0.35, -34.0);
  sangradouro.rotation.y = -0.32;
  grupo.add(sangradouro);

  // 5. Moto com farol amarelo aceso
  const { moto, farol, alvoFarol } = criarMotoLowPoly();
  grupo.add(moto);
  grupo.add(alvoFarol);

  // 6. Mulher agachada chorando na beira da cerca (x = -1.55, z = -14.2)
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

    // 0s - 12.0s: Plano aereo/POV da moto chegando no paredao
    // 12.0s+: Moto parada com farol aceso; protagonista fora da moto; 2 passos apenas entre 21.0s e 24.5s
    const tForaMoto = 12.0;
    const tInicioPassos = 21.0;
    const tFimPassos = 24.5;
    const tCorteChoro = 26.8;

    const zMoto = t < tForaMoto
      ? lerp(8.0, -9.8, easeOutCubic(t / tForaMoto))
      : -10.0;

    const vibMotor = Math.sin(t * 48) * 0.004;
    moto.position.set(0.30, 0.04 + vibMotor, zMoto);
    moto.rotation.y = 0.10;

    const progLevantar = t <= tCorteChoro
      ? 0
      : easeInOutCubic(Math.min(1, (t - tCorteChoro) / 5.2));

    alvoFarol.position.set(-1.55, lerp(0.55, 1.48, progLevantar), -14.2);
    farol.intensity = 220 * (0.95 + 0.05 * Math.sin(t * 41));

    // Protagonista: so anda entre 21.0s e 24.5s; nos demais momentos fica perfeitamente parado (pernas travadas)
    protagonista.raiz.visible = true;
    protagonista.cabeca.rotation.set(0, 0, 0);

    const ehClose = cena.camera === "close" || cena.camera === "close_mulher";

    if (t < tForaMoto) {
      protagonista.raiz.position.set(0.30, 0.04, zMoto + 0.18);
      protagonista.raiz.rotation.y = 0.10;
      animarPilotoMoto(protagonista, t);
    } else if (t >= tInicioPassos && t < tFimPassos && !ehClose) {
      const uPassos = easeInOutCubic((t - tInicioPassos) / (tFimPassos - tInicioPassos));
      protagonista.raiz.position.set(lerp(-0.55, -0.78, uPassos), 0.04, lerp(-10.1, -11.35, uPassos));
      protagonista.raiz.rotation.y = 0.24;
      animarCaminhada(protagonista, t, true, 5.2);
    } else if (t < tInicioPassos) {
      protagonista.raiz.position.set(-0.55, 0.04, -10.1);
      protagonista.raiz.rotation.y = 0.22;
      aplicarPosturaParada(protagonista, t);
    } else {
      protagonista.raiz.position.set(-0.78, 0.04, -11.35);
      protagonista.raiz.rotation.y = 0.28;
      aplicarPosturaParada(protagonista, t);
    }

    // Mulher agachada chorando na beira da cerca (-1.55, 0.04, -14.2)
    mulher.raiz.visible = true;
    mulher.raiz.position.set(-1.55, 0.04, -14.2);
    mulher.raiz.rotation.y = -2.25;
    mulher.cabeca.rotation.set(0, 0, 0);

    if (t > 31.8) {
      const uCabeca = easeOutCubic(Math.min(1, (t - 31.8) / 1.4));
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

    // 4 Enquadramentos Fixos com Cortes Secos (Hard Cuts, sem zooms arrastados)
    let camX = 0, camY = 1.6, camZ = 0;
    let alvoX = 0, alvoY = 1.0, alvoZ = -10;
    let nivelTremor = 0.008;
    let fov = 48;

    if (cena.camera === "aerea") {
      // Plano Aereo: situa o espectador no paredao do acude e a agua escura
      camX = 8.4;
      camY = 10.2;
      camZ = zMoto + 8.0;
      alvoX = 0.0;
      alvoY = 0.4;
      alvoZ = zMoto - 4.5;
      nivelTremor = 0.006;
      fov = 50;
    } else if (cena.camera === "pov_maos") {
      // POV / Detalhe: visao em primeira pessoa acima do guidao/farol amarelo iluminando a reta
      camX = 0.28;
      camY = 1.32;
      camZ = zMoto - 0.15;
      alvoX = -1.25;
      alvoY = 0.65;
      alvoZ = zMoto - 5.2;
      nivelTremor = 0.014;
      fov = 52;
    } else if (cena.camera === "close") {
      // Close de Reacao (1.95x no rosto do protagonista, pernas travadas)
      const px = protagonista.raiz.position.x;
      const pz = protagonista.raiz.position.z;
      luzClose.position.set(px - 0.35, 1.72, pz - 0.85);
      camX = px - 0.28;
      camY = 1.64;
      camZ = pz - 1.15;
      alvoX = px;
      alvoY = 1.60;
      alvoZ = pz;
      nivelTremor = 0.004;
      fov = 26;
    } else if (cena.camera === "close_mulher") {
      // Close de Reacao (1.95x no rosto da mulher virando para o farol)
      luzClose.position.set(-1.15, 1.62, -13.2);
      camX = -0.85;
      camY = 1.54;
      camZ = -12.75;
      alvoX = -1.55;
      alvoY = 1.50;
      alvoZ = -14.2;
      nivelTremor = 0.006;
      fov = 26;
    } else {
      // plano_medio (padrao): mostra o cenario completo, cerca de arame, moto ligada e acoes corporais
      camX = 2.65;
      camY = 2.15;
      camZ = -7.6;
      alvoX = -0.85;
      alvoY = 0.90;
      alvoZ = -12.6;
      nivelTremor = 0.008;
      fov = 48;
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

  return { grupo, atualizar, pronto: mulher.pronto };
}
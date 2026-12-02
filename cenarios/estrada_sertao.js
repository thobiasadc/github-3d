import * as THREE from "/node_modules/three/build/three.module.js";
import { aplicarExpressao, animarCaminhada } from "/engine/personagens.js";
import {
  lerp,
  easeOutCubic,
  easeInOutCubic,
  progressoCena,
  aplicarCameraCinematografica
} from "/engine/camera.js";

export function criarCenarioEstradaSertao(scene) {
  const grupo = new THREE.Group();
  scene.add(grupo);

  scene.background = new THREE.Color(0x0b1222);
  scene.fog = new THREE.FogExp2(0x0b1222, 0.022);

  const luzLuar = new THREE.HemisphereLight(0x6e8ec4, 0x26211b, 1.25);
  grupo.add(luzLuar);

  const dirLuar = new THREE.DirectionalLight(0x9ec0f5, 1.35);
  dirLuar.position.set(10, 18, 9);
  dirLuar.castShadow = true;
  dirLuar.shadow.mapSize.set(1024, 1024);
  grupo.add(dirLuar);

  const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.95);
  rimLight.position.set(-6, 9, -18);
  grupo.add(rimLight);

  const luzRosto = new THREE.PointLight(0xbfd7ff, 3.0, 4.5);
  grupo.add(luzRosto);

  // Solo do sertão (terra seca avermelhada/pedregosa fora da trilha)
  const geoChao = new THREE.PlaneGeometry(70, 90, 32, 40);
  geoChao.rotateX(-Math.PI / 2);
  const pos = geoChao.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    if (Math.abs(x) > 2.8) {
      const relevo = Math.abs(Math.sin(x * 0.75 + z * 0.45) * Math.cos(z * 0.35)) * 1.15;
      pos.setY(i, relevo);
    }
  }
  geoChao.computeVertexNormals();
  const chao = new THREE.Mesh(
    geoChao,
    new THREE.MeshStandardMaterial({ color: 0x2b241d, roughness: 0.94, flatShading: true })
  );
  chao.receiveShadow = true;
  grupo.add(chao);

  // Estrada de barro batido
  const trilha = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.05, 90),
    new THREE.MeshStandardMaterial({ color: 0x4a3828, roughness: 0.92, flatShading: true })
  );
  trilha.position.set(0, 0.01, -20);
  trilha.receiveShadow = true;
  grupo.add(trilha);

  // Pedras da caatinga
  const matPedra = new THREE.MeshStandardMaterial({ color: 0x47433e, roughness: 0.92, flatShading: true });
  const pedras = [
    [-1.75, -2.5, 0.35], [1.85, -5.8, 0.45], [-1.9, -9.2, 0.30],
    [1.7, -14.0, 0.42], [-2.1, -18.5, 0.38], [2.2, -10.5, 0.32]
  ];
  pedras.forEach(([x, z, r]) => {
    const pedra = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), matPedra);
    pedra.position.set(x, r * 0.55, z);
    pedra.castShadow = true;
    pedra.receiveShadow = true;
    grupo.add(pedra);
  });

  // Cerca de estacas de madeira rústica beirando a estrada do sertão
  const matEstaca = new THREE.MeshStandardMaterial({ color: 0x332419, roughness: 0.95, flatShading: true });
  for (let z = 2; z >= -24; z -= 3.2) {
    [-1.85, 1.85].forEach((ladoX, idx) => {
      if (ladoX < 0 && z < -11 && z > -16) return; // Abertura na cerca onde o vulto espreita
      const estaca = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.15, 5), matEstaca);
      estaca.position.set(ladoX, 0.55, z);
      estaca.rotation.z = (idx === 0 ? 1 : -1) * Math.sin(z) * 0.08;
      estaca.castShadow = true;
      grupo.add(estaca);
    });
  }

  // Mandacarus (cactos típicos do sertão)
  function criarMandacaru(x, z, escala, rotY) {
    const cacto = new THREE.Group();
    const matCacto = new THREE.MeshStandardMaterial({ color: 0x1e3826, roughness: 0.85, flatShading: true });

    const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.7, 6), matCacto);
    tronco.position.y = 1.35;
    tronco.castShadow = true;
    cacto.add(tronco);

    const braco1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.1, 6), matCacto);
    braco1.position.set(0.28, 1.65, 0);
    braco1.rotation.z = -0.35;
    braco1.castShadow = true;
    cacto.add(braco1);

    const braco2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.95, 6), matCacto);
    braco2.position.set(-0.25, 1.35, 0.08);
    braco2.rotation.z = 0.42;
    braco2.castShadow = true;
    cacto.add(braco2);

    cacto.position.set(x, 0, z);
    cacto.scale.setScalar(escala);
    cacto.rotation.y = rotY;
    grupo.add(cacto);
  }

  criarMandacaru(-2.55, -4.5, 1.05, 0.4);
  criarMandacaru(2.75, -7.8, 1.20, 1.5);
  criarMandacaru(-3.45, -14.3, 1.25, 0.2); // Cobertura parcial à frente do monstro
  criarMandacaru(2.90, -16.8, 1.10, 2.3);
  criarMandacaru(-2.80, -20.5, 1.15, 1.1);

  // Árvores secas da caatinga (juremas retorcidas)
  function criarArvoreMorta(x, z, escala, rotacao) {
    const arv = new THREE.Group();
    const matMadeira = new THREE.MeshStandardMaterial({ color: 0x2b211a, roughness: 0.92, flatShading: true });

    const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.32, 3.9, 5), matMadeira);
    tronco.position.y = 1.95;
    tronco.castShadow = true;
    tronco.receiveShadow = true;
    arv.add(tronco);

    const galho1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.09, 1.6, 4), matMadeira);
    galho1.position.set(0.48, 2.85, 0);
    galho1.rotation.z = -0.75;
    galho1.castShadow = true;
    arv.add(galho1);

    const galho2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 1.4, 4), matMadeira);
    galho2.position.set(-0.42, 2.45, 0.2);
    galho2.rotation.z = 0.85;
    galho2.rotation.x = 0.3;
    galho2.castShadow = true;
    arv.add(galho2);

    arv.position.set(x, 0, z);
    arv.scale.setScalar(escala);
    arv.rotation.y = rotacao;
    grupo.add(arv);
  }

  const arvores = [
    [-3.4, 1.5, 1.1, 0.3], [3.5, -2.5, 1.25, 1.2], [-3.8, -6.5, 1.3, 2.1],
    [3.3, -9.5, 1.05, 0.8], [3.8, -15.5, 1.2, 2.8],
    [-3.7, -19.5, 1.15, 0.5], [3.4, -22.5, 1.35, 1.9], [-4.2, -25.5, 1.3, 2.4]
  ];
  arvores.forEach(([x, z, s, r]) => criarArvoreMorta(x, z, s, r));

  // Casa de taipa / sítio ao fundo
  const cabana = new THREE.Group();
  const parede = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 2.7, 3.6),
    new THREE.MeshStandardMaterial({ color: 0x2e2119, roughness: 0.92, flatShading: true })
  );
  parede.position.y = 1.35;
  parede.castShadow = true;
  parede.receiveShadow = true;
  cabana.add(parede);

  const telhado = new THREE.Mesh(
    new THREE.ConeGeometry(3.5, 1.7, 4),
    new THREE.MeshStandardMaterial({ color: 0x1a120e, roughness: 0.9, flatShading: true })
  );
  telhado.position.y = 3.55;
  telhado.rotation.y = Math.PI / 4;
  telhado.castShadow = true;
  cabana.add(telhado);

  const janela = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.56, 0.12),
    new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.95,
      flatShading: true
    })
  );
  janela.position.set(1.0, 1.5, 1.81);
  cabana.add(janela);

  const luzCabana = new THREE.PointLight(0xdc2626, 9, 16);
  luzCabana.position.set(1.0, 1.7, 3.1);
  cabana.add(luzCabana);

  cabana.position.set(0, 0, -25);
  grupo.add(cabana);

  // Poeira seca em suspensão iluminada pelo facho da lanterna
  const totalParticulas = 260;
  const particulasMeta = [];
  const posParticulas = new Float32Array(totalParticulas * 3);
  const corParticulas = new Float32Array(totalParticulas * 3);

  for (let i = 0; i < totalParticulas; i++) {
    const s1 = Math.sin(i * 12.9898) * 43758.5453;
    const r1 = s1 - Math.floor(s1);
    const s2 = Math.sin(i * 78.233) * 43758.5453;
    const r2 = s2 - Math.floor(s2);
    const s3 = Math.sin(i * 45.164) * 43758.5453;
    const r3 = s3 - Math.floor(s3);

    particulasMeta.push({
      x: (r1 - 0.5) * 9.0,
      y: r2 * 3.6,
      z: 3.0 - r3 * 30.0,
      phase: r1 * Math.PI * 2,
      speed: 0.4 + r2 * 0.7
    });
  }

  const geoParticulas = new THREE.BufferGeometry();
  geoParticulas.setAttribute("position", new THREE.BufferAttribute(posParticulas, 3));
  geoParticulas.setAttribute("color", new THREE.BufferAttribute(corParticulas, 3));

  const sistemaParticulas = new THREE.Points(
    geoParticulas,
    new THREE.PointsMaterial({ size: 0.055, vertexColors: true, transparent: true, opacity: 0.88, depthWrite: false })
  );
  grupo.add(sistemaParticulas);

  const vecOrigemLanterna = new THREE.Vector3();
  const vecDirLanterna = new THREE.Vector3();
  const vecParticula = new THREE.Vector3();

  function atualizar(t, cena, { protagonista, vulto }, camera) {

    const correndo = cena.acao === "correndo";
    const andando = cena.andando !== false && cena.acao !== "parado";
    const tCaminhada = Math.min(t, 8.5);
    const zAtual = correndo ? lerp(-7.5, -16.5, pSmooth) : (2.5 - tCaminhada * 1.15);

    protagonista.raiz.position.set(0, 0, zAtual);
    protagonista.raiz.rotation.y = 0;
    animarCaminhada(protagonista, t, andando, correndo ? 11.0 : 6.5);
    aplicarExpressao(protagonista);

    const escRival = cena.escala_rival || 1.0;
    vulto.raiz.scale.setScalar(escRival);
    if (cena.acao_rival === "atacando") {
      vulto.raiz.position.set(lerp(-0.85, 0.0, pSmooth), 0, lerp(zAtual + 5.8, zAtual + 1.8, pSmooth));
      vulto.raiz.rotation.y = 0;
      animarCaminhada(vulto, t, true, 11.5);
    } else {
      vulto.raiz.position.set(-2.45, 0, -13.4);
      vulto.raiz.rotation.y = -1.05;
      animarCaminhada(vulto, t, false, 6.5);
    }
    aplicarExpressao(vulto);

    luzRosto.position.set(-0.25, 1.78, zAtual - 0.95);

    const flicker = 0.88 + 0.12 * Math.sin(t * 29) * Math.cos(t * 11);
    luzCabana.intensity = 9 * flicker;
    const intLanterna = 80 * (0.94 + 0.06 * Math.sin(t * 37));

    const p = progressoCena(t, cena);
    const pSmooth = easeInOutCubic(p);
    const fatorOlhar = easeOutCubic(Math.min(1, (t - (cena.inicio || 0)) / 0.55));

    protagonista.cabeca.rotation.y = 0;
    protagonista.cabeca.rotation.x = 0;

    scene.fog.density = 0.022;

    let camX = 0, camY = 1.6, camZ = 0;
    let alvoX = 0, alvoY = 1.2, alvoZ = -5;
    let nivelTremor = 0.015;
    let fov = 48;

    if (cena.camera === "vista_aerea" || cena.camera === "aerea") {
      scene.fog.density = 0.015;
      if (protagonista.lanterna) {
        protagonista.lanterna.intensity = intLanterna * 1.2;
        protagonista.alvoLanterna.position.set(0, 0.25, zAtual - 8.5);
      }
      camX = lerp(4.8, 2.8, pSmooth);
      camY = lerp(8.8, 6.8, pSmooth);
      camZ = zAtual + lerp(6.8, 5.2, pSmooth);
      alvoX = 0;
      alvoY = 1.0;
      alvoZ = zAtual - 6.5;
      nivelTremor = 0.010;
      fov = 50;
    } else if (cena.camera === "corpo_inteiro" || cena.camera === "plano_medio") {
      if (protagonista.lanterna) {
        protagonista.lanterna.intensity = intLanterna;
        protagonista.alvoLanterna.position.set(0, 0.25, zAtual - 8.0);
      }
      camX = lerp(1.35, 1.05, pSmooth);
      camY = 1.68;
      camZ = zAtual + lerp(4.35, 4.05, pSmooth);
      alvoX = -0.05;
      alvoY = 1.02;
      alvoZ = zAtual - 1.5;
      nivelTremor = 0.016;
    } else if (cena.camera === "angulo_baixo_vulto") {
      protagonista.cabeca.rotation.y = 0.68 * fatorOlhar;
      if (protagonista.lanterna) {
        protagonista.lanterna.intensity = intLanterna * 1.15;
        protagonista.alvoLanterna.position.set(
          lerp(0, -2.45, fatorOlhar),
          lerp(0.35, 1.75, fatorOlhar),
          lerp(zAtual - 7.5, -13.4, fatorOlhar)
        );
      }
      camX = lerp(1.35, 1.05, pSmooth);
      camY = 1.25;
      camZ = zAtual - 0.55;
      alvoX = -2.25;
      alvoY = 1.65;
      alvoZ = -13.4;
      nivelTremor = 0.024;
    } else if (cena.camera === "dolly_zoom" || cena.camera === "close") {
      if (protagonista.lanterna) {
        protagonista.lanterna.intensity = 45;
        protagonista.alvoLanterna.position.set(-1.5, 1.0, zAtual - 5.0);
      }
      const dist = lerp(1.05, 2.25, pSmooth);
      fov = cena.camera === "dolly_zoom" ? lerp(50, 28, pSmooth) : 45;
      camX = -0.28;
      camY = 1.66;
      camZ = zAtual - dist;
      alvoX = 0.0;
      alvoY = 1.63;
      alvoZ = zAtual;
      nivelTremor = 0.005;
    } else if (cena.camera === "tracking_lateral") {
      if (protagonista.lanterna) {
        protagonista.lanterna.intensity = intLanterna * 1.1;
        protagonista.alvoLanterna.position.set(Math.sin(t * 9) * 0.8, 0.6, zAtual - 6.5);
      }
      camX = 3.15;
      camY = 1.48;
      camZ = zAtual + 1.1;
      alvoX = -0.15;
      alvoY = 1.25;
      alvoZ = zAtual + 0.8;
      nivelTremor = 0.045;
      fov = 52;
    } else {
      if (protagonista.lanterna) {
        protagonista.lanterna.intensity = 25;
        protagonista.alvoLanterna.position.set(0.4, 0.0, zAtual - 4.5);
      }
      camX = -2.1;
      camY = 2.05;
      camZ = lerp(-14.2, -16.0, pSmooth);
      alvoX = 0.1;
      alvoY = 1.75;
      alvoZ = -24.8;
      nivelTremor = 0.015;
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

    scene.updateMatrixWorld();
    if (protagonista.lanterna) {
      protagonista.lanterna.getWorldPosition(vecOrigemLanterna);
      vecDirLanterna.subVectors(protagonista.alvoLanterna.position, vecOrigemLanterna).normalize();
    }

    for (let i = 0; i < totalParticulas; i++) {
      const m = particulasMeta[i];
      const px = m.x + Math.sin(t * m.speed + m.phase) * 0.45;
      const py = 0.25 + ((m.y + t * 0.14) % 3.5);
      const pz = m.z + Math.cos(t * m.speed * 0.8 + m.phase) * 0.45;

      posParticulas[i * 3] = px;
      posParticulas[i * 3 + 1] = py;
      posParticulas[i * 3 + 2] = pz;

      let fatorLanterna = 0;
      if (protagonista.lanterna) {
        vecParticula.set(px - vecOrigemLanterna.x, py - vecOrigemLanterna.y, pz - vecOrigemLanterna.z);
        const dist = vecParticula.length();
        if (dist > 0.25 && dist < 18.0) {
          const cosAngulo = vecParticula.dot(vecDirLanterna) / dist;
          if (cosAngulo > 0.81) {
            fatorLanterna = ((cosAngulo - 0.81) / 0.19) * (1 - dist / 18.0);
          }
        }
      }

      const dxCab = px - 1.0;
      const dyCab = py - 1.7;
      const dzCab = pz - (-22.1);
      const distCab = Math.sqrt(dxCab * dxCab + dyCab * dyCab + dzCab * dzCab);
      const fatorCabana = distCab < 11.0 ? (1 - distCab / 11.0) * 0.7 * flicker : 0;

      corParticulas[i * 3] = Math.min(1, 0.09 + fatorLanterna * 1.15 + fatorCabana * 1.0);
      corParticulas[i * 3 + 1] = Math.min(1, 0.11 + fatorLanterna * 1.25 + fatorCabana * 0.12);
      corParticulas[i * 3 + 2] = Math.min(1, 0.16 + fatorLanterna * 1.35 + fatorCabana * 0.12);
    }
    geoParticulas.attributes.position.needsUpdate = true;
    geoParticulas.attributes.color.needsUpdate = true;
  }

  return { grupo, atualizar };
}
import * as THREE from "/node_modules/three/build/three.module.js";
import { GLTFLoader } from "/node_modules/three/examples/jsm/loaders/GLTFLoader.js";

const _qMundo = new THREE.Quaternion();
const _qPai = new THREE.Quaternion();
const _qLocal = new THREE.Quaternion();
const _eulerTemp = new THREE.Euler();

function rotacionarOssoNoEspacoPersonagem(osso, refQuat, rx, ry, rz) {
  if (!osso || !refQuat) return;
  osso.quaternion.copy(refQuat);
  if (rx === 0 && ry === 0 && rz === 0) return;

  _eulerTemp.set(rx, ry, rz, "YXZ");
  _qMundo.setFromEuler(_eulerTemp);

  if (osso.parent) {
    osso.parent.updateWorldMatrix(true, false);
    osso.parent.getWorldQuaternion(_qPai);
    _qLocal.copy(_qPai).invert().multiply(_qMundo).multiply(_qPai);
    osso.quaternion.premultiply(_qLocal);
  } else {
    osso.quaternion.premultiply(_qMundo);
  }
}

export function criarPersonagem({
  tipo = "humano",
  modeloUrl = "/assets/personagens/protagonista.glb",
  corOlho = 0xff1e1e,
  corRoupa = null,
  comLanterna = false,
  alturaCustom = null,
  scene = null
} = {}) {
  const ehCriatura = tipo === "criatura";
  const ehMulher = tipo === "mulher";
  const alturaAlvo = alturaCustom || (ehCriatura ? 2.35 : ehMulher ? 1.64 : 1.80);
  const corPadrao = ehCriatura ? 0x05070c : ehMulher ? 0xdbe4ee : 0x3b4859;

  const raiz = new THREE.Group();
  const suporteModelo = new THREE.Group();
  // O GLTF do Mixamo olha para +Z; gira PI para olhar para -Z
  suporteModelo.rotation.y = Math.PI;
  raiz.add(suporteModelo);

  const cabecaProxy = new THREE.Group();
  cabecaProxy.position.y = alturaAlvo * 0.91;
  raiz.add(cabecaProxy);

  const bracoDProxy = { ombroPivo: new THREE.Group(), cotoveloPivo: new THREE.Group() };
  raiz.add(bracoDProxy.ombroPivo);

  let lanterna = null;
  let alvoLanterna = null;
  let grupoLanterna = null;

  if (comLanterna) {
    grupoLanterna = new THREE.Group();
    const cabo = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.016, 0.15, 10),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, flatShading: true })
    );
    cabo.rotation.x = Math.PI / 2;
    cabo.position.z = 0.02;
    grupoLanterna.add(cabo);

    const lente = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.012, 10),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    lente.rotation.x = Math.PI / 2;
    lente.position.z = 0.098;
    grupoLanterna.add(lente);

    lanterna = new THREE.SpotLight(0xe0f2fe, 80, 36, Math.PI / 4.8, 0.45, 1.0);
    lanterna.position.set(0, 0, 0.11);
    lanterna.castShadow = true;
    alvoLanterna = new THREE.Object3D();
    if (scene) scene.add(alvoLanterna);
    lanterna.target = alvoLanterna;
    grupoLanterna.add(lanterna);
    raiz.add(grupoLanterna);
  }

  let grupoOlhos = null;
  if (ehCriatura) {
    grupoOlhos = new THREE.Group();
    const matOlho = new THREE.MeshBasicMaterial({ color: corOlho });
    const olhoE = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.022), matOlho);
    olhoE.position.set(-0.042, 0, 0);
    const olhoD = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.022), matOlho);
    olhoD.position.set(0.042, 0, 0);
    grupoOlhos.add(olhoE, olhoD);
    raiz.add(grupoOlhos);
  }

  const personagem = {
    tipo,
    ehCriatura,
    ehMulher,
    raiz,
    suporteModelo,
    cabeca: cabecaProxy,
    ossos: {},
    bindPose: {},
    dedosD: [],
    grupoLanterna,
    grupoOlhos,
    bracoD: bracoDProxy,
    lanterna,
    alvoLanterna,
    comLanterna,
    alturaAlvo,
    baseY: 0,
    baseX: 0,
    baseZ: 0,
    mixer: null,
    acaoWalk: null,
    pronto: null
  };

  const loader = new GLTFLoader();
  personagem.pronto = new Promise((resolve) => {
    loader.load(
      modeloUrl,
      (gltf) => {
        const cenaModelo = gltf.scene;
        const clipes = gltf.animations || [];

        const matCorpo = new THREE.MeshStandardMaterial({
          color: corRoupa !== null ? corRoupa : corPadrao,
          roughness: ehCriatura ? 0.92 : 0.72,
          metalness: 0.08,
          flatShading: true
        });

        cenaModelo.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            obj.frustumCulled = false;
            obj.material = matCorpo;
          }
          if (obj.isBone) {
            const chave = obj.name.replace(/^mixamorig:?/i, "");
            if (!personagem.ossos[chave]) {
              personagem.ossos[chave] = obj;
              personagem.bindPose[chave] = obj.quaternion.clone();

              if (/^RightHand(Index|Middle|Ring|Pinky|Thumb)[123]$/.test(chave)) {
                personagem.dedosD.push({ osso: obj, bind: obj.quaternion.clone(), chave });
              }
            }
          }
        });

        suporteModelo.add(cenaModelo);

        if (!ehCriatura && !ehMulher && clipes.length > 0) {
          const mixer = new THREE.AnimationMixer(cenaModelo);
          personagem.mixer = mixer;
          personagem.acaoWalk = mixer.clipAction(clipes[0]);
        }

        // Calcula altura real pelos ossos (HeadTop_End -> LeftToe_End)
        suporteModelo.updateMatrixWorld(true);
        const posTopo = new THREE.Vector3();
        const posPe = new THREE.Vector3();
        const ossoTopo = personagem.ossos.HeadTop_End || personagem.ossos.Head;
        const ossoPe = personagem.ossos.LeftToe_End || personagem.ossos.LeftFoot;

        if (ossoTopo && ossoPe) {
          ossoTopo.getWorldPosition(posTopo);
          ossoPe.getWorldPosition(posPe);
          const altOssos = Math.max(0.05, Math.abs(posTopo.y - posPe.y));
          const escala = alturaAlvo / altOssos;

          if (ehCriatura) {
            cenaModelo.scale.set(escala * 0.84, escala, escala * 0.84);
          } else if (ehMulher) {
            cenaModelo.scale.set(escala * 0.84, escala, escala * 0.86);
          } else {
            cenaModelo.scale.setScalar(escala);
          }

          suporteModelo.updateMatrixWorld(true);
          ossoPe.getWorldPosition(posPe);
          const posQuadril = new THREE.Vector3();
          if (personagem.ossos.Hips) {
            personagem.ossos.Hips.getWorldPosition(posQuadril);
          }

          personagem.baseX = -posQuadril.x;
          personagem.baseY = -posPe.y + 0.015;
          personagem.baseZ = -posQuadril.z;
          cenaModelo.position.set(personagem.baseX, personagem.baseY, personagem.baseZ);

          // Adaptacoes visuais da variacao "mulher" (cabelo comprido escuro + saia)
          if (ehMulher) {
            const matCabelo = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.88, flatShading: true });
            const matSaia = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.82, flatShading: true });

            if (personagem.ossos.Head) {
              const cabelo = new THREE.Group();
              const topo = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), matCabelo);
              topo.position.set(0, 0.12, -0.02);
              const cauda = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.42, 8), matCabelo);
              cauda.position.set(0, -0.05, -0.09);
              cauda.rotation.x = 0.22;
              cabelo.add(topo, cauda);
              personagem.ossos.Head.add(cabelo);
            }

            if (personagem.ossos.Hips) {
              const saia = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.22, 0.42, 10), matSaia);
              saia.position.set(0, -0.10, 0);
              personagem.ossos.Hips.add(saia);
            }
          }
        }

        aplicarPosturaParada(personagem, 0);
        resolve(personagem);
      },
      undefined,
      () => resolve(personagem)
    );
  });

  return personagem;
}

export function obterPosicaoCabecaMundo(p, destino = new THREE.Vector3()) {
  p.raiz.updateMatrixWorld(true);
  if (p.ossos.Head) {
    p.ossos.Head.getWorldPosition(destino);
    destino.y += 0.10;
  } else {
    p.raiz.getWorldPosition(destino);
    destino.y += p.alturaAlvo * 0.90;
  }
  return destino;
}

export function aplicarExpressao(p) {
  const o = p.ossos;
  if (!o.Head || !p.bindPose.Head) return;
  rotacionarOssoNoEspacoPersonagem(o.Head, p.bindPose.Head, p.cabeca.rotation.x, p.cabeca.rotation.y, 0);
}

const _posMao = new THREE.Vector3();
const _posCabeca = new THREE.Vector3();
const _qDedoTemp = new THREE.Quaternion();
const _eDedoTemp = new THREE.Euler();

// Restaura bindPose ereta e baixa os bracos da pose-T para ao lado do corpo
export function aplicarPosturaParada(p, t) {
  const o = p.ossos;
  const b = p.bindPose;
  const modelo = p.suporteModelo.children[0];
  if (!o.Hips || !modelo) return;

  if (p.mixer) {
    p.mixer.stopAllAction();
  }

  Object.entries(b).forEach(([nome, quat]) => {
    if (o[nome]) o[nome].quaternion.copy(quat);
  });

  modelo.position.set(p.baseX, p.baseY, p.baseZ);

  const resp = Math.sin(t * 2.0) * 0.014;
  if (o.Spine && b.Spine) rotacionarOssoNoEspacoPersonagem(o.Spine, b.Spine, resp, 0, 0);
  if (o.Spine1 && b.Spine1) rotacionarOssoNoEspacoPersonagem(o.Spine1, b.Spine1, resp * 0.8, 0, 0);

  // Abaixa bracos caso a bindPose do GLB seja em T
  if (o.LeftArm && b.LeftArm) rotacionarOssoNoEspacoPersonagem(o.LeftArm, b.LeftArm, 0.05, 0, -1.28);
  if (o.RightArm && b.RightArm) rotacionarOssoNoEspacoPersonagem(o.RightArm, b.RightArm, 0.05, 0, 1.28);

  if (o.Head && b.Head) {
    rotacionarOssoNoEspacoPersonagem(o.Head, b.Head, p.cabeca.rotation.x, p.cabeca.rotation.y, 0);
  }

  p.raiz.updateMatrixWorld(true);
  atualizarAcessorio(p, false, 6.5, t);
}

// Pose da mulher: agachada chorando na beira da cerca -> levantando sem apoiar as maos
export function animarFiguraAgachada(p, t, progressoLevantar = 0) {
  const o = p.ossos;
  const b = p.bindPose;
  const modelo = p.suporteModelo.children[0];
  if (!o.Hips || !modelo) return;

  const u = Math.max(0, Math.min(1, progressoLevantar));
  const agachado = 1 - u;
  const choro = agachado * Math.sin(t * 14) * 0.05;

  Object.entries(b).forEach(([nome, quat]) => {
    if (o[nome]) o[nome].quaternion.copy(quat);
  });

  modelo.position.set(p.baseX, p.baseY - agachado * 0.56, p.baseZ);

  if (o.LeftUpLeg && b.LeftUpLeg) rotacionarOssoNoEspacoPersonagem(o.LeftUpLeg, b.LeftUpLeg, agachado * 1.45, -agachado * 0.12, 0);
  if (o.RightUpLeg && b.RightUpLeg) rotacionarOssoNoEspacoPersonagem(o.RightUpLeg, b.RightUpLeg, agachado * 1.45, agachado * 0.12, 0);
  if (o.LeftLeg && b.LeftLeg) rotacionarOssoNoEspacoPersonagem(o.LeftLeg, b.LeftLeg, -agachado * 2.10, 0, 0);
  if (o.RightLeg && b.RightLeg) rotacionarOssoNoEspacoPersonagem(o.RightLeg, b.RightLeg, -agachado * 2.10, 0, 0);

  if (o.Spine && b.Spine) rotacionarOssoNoEspacoPersonagem(o.Spine, b.Spine, agachado * 0.35 + choro, 0, 0);
  if (o.Spine1 && b.Spine1) rotacionarOssoNoEspacoPersonagem(o.Spine1, b.Spine1, agachado * 0.32 + choro, 0, 0);
  if (o.Spine2 && b.Spine2) rotacionarOssoNoEspacoPersonagem(o.Spine2, b.Spine2, agachado * 0.25, 0, choro * 0.5);

  // Quando agachada: maos no rosto; ao levantar: bracos moles caidos ao lado do corpo
  if (o.LeftArm && b.LeftArm) {
    rotacionarOssoNoEspacoPersonagem(o.LeftArm, b.LeftArm, agachado * 1.05 + 0.05, agachado * 0.25, -1.28 + agachado * 0.65);
  }
  if (o.RightArm && b.RightArm) {
    rotacionarOssoNoEspacoPersonagem(o.RightArm, b.RightArm, agachado * 1.05 + 0.05, -agachado * 0.25, 1.28 - agachado * 0.65);
  }
  if (o.LeftForeArm && b.LeftForeArm) {
    rotacionarOssoNoEspacoPersonagem(o.LeftForeArm, b.LeftForeArm, agachado * 1.55, 0, 0);
  }
  if (o.RightForeArm && b.RightForeArm) {
    rotacionarOssoNoEspacoPersonagem(o.RightForeArm, b.RightForeArm, agachado * 1.55, 0, 0);
  }

  if (o.Head && b.Head) {
    rotacionarOssoNoEspacoPersonagem(
      o.Head,
      b.Head,
      agachado * 0.42 + p.cabeca.rotation.x,
      p.cabeca.rotation.y,
      u * 0.06
    );
  }

  p.raiz.updateMatrixWorld(true);
}

export function animarPilotoMoto(p, t) {
  const o = p.ossos;
  const b = p.bindPose;
  const modelo = p.suporteModelo.children[0];
  if (!o.Hips || !modelo) return;

  if (p.mixer) p.mixer.stopAllAction();

  Object.entries(b).forEach(([nome, quat]) => {
    if (o[nome]) o[nome].quaternion.copy(quat);
  });

  modelo.position.set(p.baseX, p.baseY - 0.36, p.baseZ);

  const vib = Math.sin(t * 42) * 0.008;
  if (o.Spine && b.Spine) rotacionarOssoNoEspacoPersonagem(o.Spine, b.Spine, 0.22 + vib, 0, 0);
  if (o.LeftUpLeg && b.LeftUpLeg) rotacionarOssoNoEspacoPersonagem(o.LeftUpLeg, b.LeftUpLeg, 0.85, -0.28, -0.22);
  if (o.RightUpLeg && b.RightUpLeg) rotacionarOssoNoEspacoPersonagem(o.RightUpLeg, b.RightUpLeg, 0.85, 0.28, 0.22);
  if (o.LeftLeg && b.LeftLeg) rotacionarOssoNoEspacoPersonagem(o.LeftLeg, b.LeftLeg, -1.25, 0, 0);
  if (o.RightLeg && b.RightLeg) rotacionarOssoNoEspacoPersonagem(o.RightLeg, b.RightLeg, -1.25, 0, 0);
  if (o.LeftArm && b.LeftArm) rotacionarOssoNoEspacoPersonagem(o.LeftArm, b.LeftArm, 0.75, 0.18, -0.85);
  if (o.RightArm && b.RightArm) rotacionarOssoNoEspacoPersonagem(o.RightArm, b.RightArm, 0.75, -0.18, 0.85);
  if (o.Head && b.Head) rotacionarOssoNoEspacoPersonagem(o.Head, b.Head, p.cabeca.rotation.x, p.cabeca.rotation.y, 0);

  p.raiz.updateMatrixWorld(true);
}

function atualizarAcessorio(p, andando, freq, t) {
  const o = p.ossos;
  const b = p.bindPose;
  if (p.comLanterna && o.RightArm && b.RightArm) {
    const bal = andando ? Math.sin(t * freq) * 0.03 : Math.sin(t * 2.2) * 0.012;
    rotacionarOssoNoEspacoPersonagem(o.RightArm, b.RightArm, 0.45 + bal, -0.12, 1.15);
    if (o.RightForeArm && b.RightForeArm) {
      rotacionarOssoNoEspacoPersonagem(o.RightForeArm, b.RightForeArm, 1.15, -0.20, 0.08);
    }
    for (const d of p.dedosD) {
      d.osso.quaternion.copy(d.bind);
      _eDedoTemp.set(d.chave.includes("Thumb") ? 0.65 : 1.25, 0, 0, "XYZ");
      _qDedoTemp.setFromEuler(_eDedoTemp);
      d.osso.quaternion.multiply(_qDedoTemp);
    }
    p.raiz.updateMatrixWorld(true);
  }
  if (p.comLanterna && p.grupoLanterna && o.RightHand) {
    o.RightHand.getWorldPosition(_posMao);
    p.raiz.worldToLocal(_posMao);
    p.grupoLanterna.position.copy(_posMao);
    if (p.alvoLanterna) {
      p.grupoLanterna.lookAt(p.alvoLanterna.position);
    }
  }
  if (p.ehCriatura && p.grupoOlhos && o.Head) {
    o.Head.getWorldPosition(_posCabeca);
    p.raiz.worldToLocal(_posCabeca);
    p.grupoOlhos.position.set(_posCabeca.x, _posCabeca.y + 0.10, _posCabeca.z - 0.12);
  }
}

export function animarCaminhada(p, t, andando = true, freq = 6.5, pesoSuave = 1.0) {
  const o = p.ossos;
  const b = p.bindPose;
  const modelo = p.suporteModelo.children[0];
  if (!o.Hips) return 0;

  if (!andando || pesoSuave <= 0.02) {
    aplicarPosturaParada(p, t);
    return 0;
  }

  if (modelo) {
    modelo.position.set(p.baseX, p.baseY, p.baseZ);
  }

  if (p.mixer && p.acaoWalk) {
    if (!p.acaoWalk.isRunning()) {
      p.acaoWalk.reset().play();
    }
    p.acaoWalk.setEffectiveWeight(pesoSuave);
    const vel = freq >= 9.5 ? 1.35 : 1.0;
    p.mixer.setTime(t * vel);
  }

  const baseHead = (p.mixer && o.Head) ? o.Head.quaternion.clone() : b.Head;
  if (o.Head && baseHead) {
    rotacionarOssoNoEspacoPersonagem(o.Head, baseHead, p.cabeca.rotation.x, p.cabeca.rotation.y, 0);
  }
  p.raiz.updateMatrixWorld(true);
  atualizarAcessorio(p, andando, freq, t);
  return 0;
}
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

function normalizarNomeOsso(nomeBruto) {
  const semPontos = nomeBruto.replace(/\./g, "");
  const mapaMetarig = {
    "spine_01": "Hips",
    "spine001_02": "Spine",
    "spine002_03": "Spine1",
    "spine003_04": "Spine2",
    "spine004_05": "Neck",
    "spine005_06": "Neck2",
    "spine006_07": "Head",
    "spine006_end_029": "HeadTop_End",
    "shoulderL_08": "LeftShoulder",
    "upper_armL_09": "LeftArm",
    "forearmL_010": "LeftForeArm",
    "handL_011": "LeftHand",
    "handL_end_030": "LeftHandEnd",
    "shoulderR_012": "RightShoulder",
    "upper_armR_013": "RightArm",
    "forearmR_014": "RightForeArm",
    "handR_015": "RightHand",
    "handR_end_031": "RightHandEnd",
    "thighL_00": "LeftUpLeg",
    "shinL_020": "LeftLeg",
    "footL_021": "LeftFoot",
    "toeL_022": "LeftToe_End",
    "thighR_024": "RightUpLeg",
    "shinR_025": "RightLeg",
    "footR_026": "RightFoot",
    "toeR_027": "RightToe_End"
  };
  return mapaMetarig[semPontos] || semPontos.replace(/^mixamorig:?/i, "");
}

export function criarPersonagem({
  tipo = "humano",
  modeloUrl = "/assets/personagens/protagonista2.glb",
  corOlho = 0xff1e1e,
  corRoupa = null,
  comLanterna = false,
  alturaCustom = null,
  scene = null
} = {}) {
  const ehCriatura = tipo === "criatura";
  const ehMulher = tipo === "mulher";
  const alturaAlvo = alturaCustom || (ehCriatura ? 2.35 : ehMulher ? 1.64 : 1.80);
  const corPadrao = ehCriatura ? 0x05070c : ehMulher ? 0xcbd5e1 : 0x3b4859;

  const raiz = new THREE.Group();
  const suporteModelo = new THREE.Group();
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
    lanterna = new THREE.SpotLight(0xe0f2fe, 80, 36, Math.PI / 4.8, 0.45, 1.0);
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
            const chave = normalizarNomeOsso(obj.name);
            if (!personagem.ossos[chave]) {
              personagem.ossos[chave] = obj;
              personagem.bindPose[chave] = obj.quaternion.clone();
            }
          }
        });

        suporteModelo.add(cenaModelo);

        if (!ehCriatura && !ehMulher && clipes.length > 0) {
          const mixer = new THREE.AnimationMixer(cenaModelo);
          personagem.mixer = mixer;
          personagem.acaoWalk = mixer.clipAction(clipes[0]);
        }

        suporteModelo.updateMatrixWorld(true);
        const boxInicial = new THREE.Box3().setFromObject(cenaModelo);
        const tamBox = boxInicial.getSize(new THREE.Vector3());
        const escala = alturaAlvo / (tamBox.y || 1);

        if (ehCriatura) {
          cenaModelo.scale.set(escala * 0.84, escala, escala * 0.84);
        } else if (ehMulher) {
          cenaModelo.scale.set(escala * 0.86, escala, escala * 0.86);
        } else {
          cenaModelo.scale.setScalar(escala);
        }

        suporteModelo.updateMatrixWorld(true);
        const boxFinal = new THREE.Box3().setFromObject(cenaModelo);
        const centroFinal = boxFinal.getCenter(new THREE.Vector3());

        personagem.baseX = cenaModelo.position.x - centroFinal.x;
        personagem.baseY = cenaModelo.position.y - boxFinal.min.y;
        personagem.baseZ = cenaModelo.position.z - centroFinal.z;
        cenaModelo.position.set(personagem.baseX, personagem.baseY, personagem.baseZ);

        // Cabelo escuro e vestido na variacao "mulher" (acoplados ao suporteModelo para evitar distorcao de ossos)
        if (ehMulher) {
          const matCabelo = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.88, flatShading: true });
          const matVestido = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.82, flatShading: true });

          if (personagem.ossos.Head) {
            const invEscala = 1 / (escala * 324.53);
            const cabelo = new THREE.Group();
            cabelo.scale.setScalar(invEscala);
            const topo = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), matCabelo);
            topo.position.set(0, 0.14, -0.02);
            const cauda = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.42, 8), matCabelo);
            cauda.position.set(0, -0.04, -0.10);
            cauda.rotation.x = 0.22;
            cabelo.add(topo, cauda);
            personagem.ossos.Head.add(cabelo);
          }

          if (personagem.ossos.Hips) {
            const invEscala = 1 / (escala * 324.53);
            const vestido = new THREE.Group();
            vestido.scale.setScalar(invEscala);
            const saia = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.23, 0.44, 10), matVestido);
            saia.position.set(0, -0.12, 0);
            vestido.add(saia);
            personagem.ossos.Hips.add(vestido);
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

// Restaura a bindPose ereta natural (sem torcer ossos do metarig)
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

  const resp = Math.sin(t * 2.0) * 0.015;
  if (o.Spine && b.Spine) rotacionarOssoNoEspacoPersonagem(o.Spine, b.Spine, resp, 0, 0);
  if (o.Spine1 && b.Spine1) rotacionarOssoNoEspacoPersonagem(o.Spine1, b.Spine1, resp * 0.8, 0, 0);

  if (o.Head && b.Head) {
    rotacionarOssoNoEspacoPersonagem(o.Head, b.Head, p.cabeca.rotation.x, p.cabeca.rotation.y, 0);
  }

  p.raiz.updateMatrixWorld(true);
  atualizarAcessorio(p);
}

// Pose da mulher usando rotacoes limpas sobre a bindPose: agachada chorando -> levantando sem apoiar as maos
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

  // Abaixa o quadril ate o chao quando agachada e sobe devagar
  modelo.position.set(p.baseX, p.baseY - agachado * 0.58, p.baseZ);

  // Dobra coxas e joelhos (relativo a bindPose)
  if (o.LeftUpLeg && b.LeftUpLeg) rotacionarOssoNoEspacoPersonagem(o.LeftUpLeg, b.LeftUpLeg, agachado * 1.45, -agachado * 0.12, 0);
  if (o.RightUpLeg && b.RightUpLeg) rotacionarOssoNoEspacoPersonagem(o.RightUpLeg, b.RightUpLeg, agachado * 1.45, agachado * 0.12, 0);
  if (o.LeftLeg && b.LeftLeg) rotacionarOssoNoEspacoPersonagem(o.LeftLeg, b.LeftLeg, -agachado * 2.10, 0, 0);
  if (o.RightLeg && b.RightLeg) rotacionarOssoNoEspacoPersonagem(o.RightLeg, b.RightLeg, -agachado * 2.10, 0, 0);

  // Tronco encolhido sobre os joelhos -> ereto ao levantar
  if (o.Spine && b.Spine) rotacionarOssoNoEspacoPersonagem(o.Spine, b.Spine, agachado * 0.35 + choro, 0, 0);
  if (o.Spine1 && b.Spine1) rotacionarOssoNoEspacoPersonagem(o.Spine1, b.Spine1, agachado * 0.32 + choro, 0, 0);
  if (o.Spine2 && b.Spine2) rotacionarOssoNoEspacoPersonagem(o.Spine2, b.Spine2, agachado * 0.25, 0, choro * 0.5);

  // Bracos cobrindo o rosto no choro -> caem moles na bindPose ao levantar
  if (o.LeftArm && b.LeftArm) rotacionarOssoNoEspacoPersonagem(o.LeftArm, b.LeftArm, agachado * 1.15, agachado * 0.25, agachado * 0.15);
  if (o.RightArm && b.RightArm) rotacionarOssoNoEspacoPersonagem(o.RightArm, b.RightArm, agachado * 1.15, -agachado * 0.25, -agachado * 0.15);
  if (o.LeftForeArm && b.LeftForeArm) rotacionarOssoNoEspacoPersonagem(o.LeftForeArm, b.LeftForeArm, agachado * 1.55, 0, 0);
  if (o.RightForeArm && b.RightForeArm) rotacionarOssoNoEspacoPersonagem(o.RightForeArm, b.RightForeArm, agachado * 1.55, 0, 0);

  // Cabeca abaixada no choro -> vira direto para o farol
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
  if (o.LeftArm && b.LeftArm) rotacionarOssoNoEspacoPersonagem(o.LeftArm, b.LeftArm, 0.72, 0.18, 0.25);
  if (o.RightArm && b.RightArm) rotacionarOssoNoEspacoPersonagem(o.RightArm, b.RightArm, 0.72, -0.18, -0.25);
  if (o.Head && b.Head) rotacionarOssoNoEspacoPersonagem(o.Head, b.Head, p.cabeca.rotation.x, p.cabeca.rotation.y, 0);

  p.raiz.updateMatrixWorld(true);
}

function atualizarAcessorio(p) {
  const o = p.ossos;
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
    p.grupoOlhos.position.set(_posCabeca.x, _posCabeca.y + 0.11, _posCabeca.z - 0.12);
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
  atualizarAcessorio(p);
  return 0;
}
import * as THREE from "/node_modules/three/build/three.module.js";
import { GLTFLoader } from "/node_modules/three/examples/jsm/loaders/GLTFLoader.js";

const _qMundo = new THREE.Quaternion();
const _qPai = new THREE.Quaternion();
const _qLocal = new THREE.Quaternion();
const _eulerTemp = new THREE.Euler();
const _vLocalOsso = new THREE.Vector3();
const _vAlvoPai = new THREE.Vector3();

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

function apontarOssoParaDirecaoMundo(osso, ossoFilho, dirMundo) {
  if (!osso || !ossoFilho || !osso.parent) return;
  if (ossoFilho.position.lengthSq() < 1e-8) return;

  osso.parent.updateWorldMatrix(true, false);
  osso.parent.getWorldQuaternion(_qPai);

  _vLocalOsso.copy(ossoFilho.position).normalize();
  _vAlvoPai.copy(dirMundo).normalize().applyQuaternion(_qPai.invert()).normalize();

  osso.quaternion.setFromUnitVectors(_vLocalOsso, _vAlvoPai);
}

// Mapeia os ossos do metarig do protagonista2.glb (e mantem compatibilidade caso outro GLB seja passado)
function normalizarNomeOsso(nomeBruto) {
  const mapaMetarig = {
    "spine_01": "Hips",
    "spine.001_02": "Spine",
    "spine.002_03": "Spine1",
    "spine.003_04": "Spine2",
    "spine.004_05": "Neck",
    "spine.005_06": "Neck2",
    "spine.006_07": "Head",
    "spine.006_end_029": "HeadTop_End",
    "shoulder.L_08": "LeftShoulder",
    "upper_arm.L_09": "LeftArm",
    "forearm.L_010": "LeftForeArm",
    "hand.L_011": "LeftHand",
    "hand.L_end_030": "LeftHandEnd",
    "shoulder.R_012": "RightShoulder",
    "upper_arm.R_013": "RightArm",
    "forearm.R_014": "RightForeArm",
    "hand.R_015": "RightHand",
    "hand.R_end_031": "RightHandEnd",
    "thigh.L_00": "LeftUpLeg",
    "shin.L_020": "LeftLeg",
    "foot.L_021": "LeftFoot",
    "toe.L_022": "LeftToe_End",
    "thigh.R_024": "RightUpLeg",
    "shin.R_025": "RightLeg",
    "foot.R_026": "RightFoot",
    "toe.R_027": "RightToe_End"
  };
  return mapaMetarig[nomeBruto] || nomeBruto.replace(/^mixamorig:?/i, "");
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

  const corPadrao = ehCriatura
    ? 0x05070c
    : ehMulher
      ? 0x94a3b8
      : 0x334155;

  const raiz = new THREE.Group();
  const suporteModelo = new THREE.Group();
  // O GLTF do Sketchfab/Blender olha para +Z; gira PI para olhar para -Z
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

        // Calcula escala real usando a caixa da malha para evitar problemas de escala interna do metarig (324.53)
        suporteModelo.updateMatrixWorld(true);
        const boxInicial = new THREE.Box3().setFromObject(cenaModelo);
        const tamBox = boxInicial.getSize(new THREE.Vector3());
        const escala = alturaAlvo / (tamBox.y || 1);

        if (ehCriatura) {
          cenaModelo.scale.set(escala * 0.84, escala, escala * 0.84);
        } else if (ehMulher) {
          cenaModelo.scale.set(escala * 0.88, escala, escala * 0.88);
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

        // Adaptacoes visuais da variacao "mulher" sobre a malha do protagonista2.glb
        if (ehMulher) {
          const invEscala = 1 / (escala * 324.53);
          const matCabelo = new THREE.MeshStandardMaterial({
            color: 0x0f172a,
            roughness: 0.88,
            flatShading: true
          });
          const matVestido = new THREE.MeshStandardMaterial({
            color: 0x64748b,
            roughness: 0.82,
            flatShading: true
          });

          if (personagem.ossos.Head) {
            const cabelo = new THREE.Group();
            cabelo.scale.setScalar(invEscala);
            // Coque + mechas longas caindo atras e nas laterais da cabeca esferica
            const topo = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), matCabelo);
            topo.position.set(0, 0.14, -0.02);
            const cauda = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.38, 8), matCabelo);
            cauda.position.set(0, -0.02, -0.10);
            cauda.rotation.x = 0.25;
            cabelo.add(topo, cauda);
            personagem.ossos.Head.add(cabelo);
          }

          if (personagem.ossos.Hips) {
            const vestido = new THREE.Group();
            vestido.scale.setScalar(invEscala);
            const saia = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.22, 0.42, 10), matVestido);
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
    destino.y += 0.11;
  } else {
    p.raiz.getWorldPosition(destino);
    destino.y += p.alturaAlvo * 0.90;
  }
  return destino;
}

export function aplicarExpressao(p) {
  const o = p.ossos;
  if (!o.Head) return;
  const baseHead = p.bindPose.Head || o.Head.quaternion.clone();
  rotacionarOssoNoEspacoPersonagem(o.Head, baseHead, p.cabeca.rotation.x, p.cabeca.rotation.y, 0);
}

const _dirCima = new THREE.Vector3(0, 1, 0);
const _dirBaixo = new THREE.Vector3(0, -1, 0);
const _dirBracoE = new THREE.Vector3(0.08, -1, 0.03).normalize();
const _dirBracoD = new THREE.Vector3(-0.08, -1, 0.03).normalize();
const _posMao = new THREE.Vector3();
const _posCabeca = new THREE.Vector3();

// Postura parada firme (restaura bindPose para evitar qualquer movimento residual nas pernas)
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

  const resp = Math.sin(t * 2.0) * 0.012;
  apontarOssoParaDirecaoMundo(o.Spine, o.Spine1, new THREE.Vector3(0, 1, resp));
  apontarOssoParaDirecaoMundo(o.Spine1, o.Spine2, new THREE.Vector3(0, 1, resp));
  apontarOssoParaDirecaoMundo(o.Spine2, o.Neck, _dirCima);
  apontarOssoParaDirecaoMundo(o.Neck, o.Head, _dirCima);

  apontarOssoParaDirecaoMundo(o.LeftUpLeg, o.LeftLeg, _dirBaixo);
  apontarOssoParaDirecaoMundo(o.RightUpLeg, o.RightLeg, _dirBaixo);
  apontarOssoParaDirecaoMundo(o.LeftLeg, o.LeftFoot, _dirBaixo);
  apontarOssoParaDirecaoMundo(o.RightLeg, o.RightFoot, _dirBaixo);

  apontarOssoParaDirecaoMundo(o.LeftArm, o.LeftForeArm, _dirBracoE);
  apontarOssoParaDirecaoMundo(o.RightArm, o.RightForeArm, _dirBracoD);
  apontarOssoParaDirecaoMundo(o.LeftForeArm, o.LeftHand, _dirBaixo);
  apontarOssoParaDirecaoMundo(o.RightForeArm, o.RightHand, _dirBaixo);

  if (b.Head) {
    rotacionarOssoNoEspacoPersonagem(o.Head, b.Head, p.cabeca.rotation.x, p.cabeca.rotation.y, 0);
  }

  p.raiz.updateMatrixWorld(true);
  atualizarAcessorio(p, false, 6.5, t);
}

// Pose da mulher: agachada chorando na beira da cerca -> levantando devagar sem apoiar as maos
export function animarFiguraAgachada(p, t, progressoLevantar = 0) {
  const o = p.ossos;
  const b = p.bindPose;
  const modelo = p.suporteModelo.children[0];
  if (!o.Hips || !modelo) return;

  const u = Math.max(0, Math.min(1, progressoLevantar));
  const agachado = 1 - u;
  const choro = agachado * Math.sin(t * 14) * 0.045;

  Object.entries(b).forEach(([nome, quat]) => {
    if (o[nome]) o[nome].quaternion.copy(quat);
  });

  modelo.position.set(p.baseX, p.baseY - agachado * 0.56, p.baseZ);

  const dirCoxaE = new THREE.Vector3(-0.16 * agachado, -1 + agachado * 0.92, agachado * 0.98).normalize();
  const dirCoxaD = new THREE.Vector3(0.16 * agachado, -1 + agachado * 0.92, agachado * 0.98).normalize();
  const dirCanela = new THREE.Vector3(0, -1, -agachado * 0.25).normalize();

  apontarOssoParaDirecaoMundo(o.LeftUpLeg, o.LeftLeg, dirCoxaE);
  apontarOssoParaDirecaoMundo(o.RightUpLeg, o.RightLeg, dirCoxaD);
  apontarOssoParaDirecaoMundo(o.LeftLeg, o.LeftFoot, dirCanela);
  apontarOssoParaDirecaoMundo(o.RightLeg, o.RightFoot, dirCanela);

  const dirColuna = new THREE.Vector3(choro * 0.4, 1, agachado * 0.55 + choro).normalize();
  const dirPescoco = new THREE.Vector3(0, 1, agachado * 0.35).normalize();
  apontarOssoParaDirecaoMundo(o.Spine, o.Spine1, dirColuna);
  apontarOssoParaDirecaoMundo(o.Spine1, o.Spine2, dirColuna);
  apontarOssoParaDirecaoMundo(o.Spine2, o.Neck, dirPescoco);
  apontarOssoParaDirecaoMundo(o.Neck, o.Head, dirPescoco);

  if (agachado > 0.04) {
    const dirBracoE = new THREE.Vector3(0.25 * agachado, -1 + agachado * 0.45, agachado * 0.85).normalize();
    const dirBracoD = new THREE.Vector3(-0.25 * agachado, -1 + agachado * 0.45, agachado * 0.85).normalize();
    const dirAntebracoE = new THREE.Vector3(-0.35 * agachado, agachado * 0.95 - (1 - agachado), agachado * 0.35).normalize();
    const dirAntebracoD = new THREE.Vector3(0.35 * agachado, agachado * 0.95 - (1 - agachado), agachado * 0.35).normalize();

    apontarOssoParaDirecaoMundo(o.LeftArm, o.LeftForeArm, dirBracoE);
    apontarOssoParaDirecaoMundo(o.RightArm, o.RightForeArm, dirBracoD);
    apontarOssoParaDirecaoMundo(o.LeftForeArm, o.LeftHand, dirAntebracoE);
    apontarOssoParaDirecaoMundo(o.RightForeArm, o.RightHand, dirAntebracoD);
  } else {
    apontarOssoParaDirecaoMundo(o.LeftArm, o.LeftForeArm, new THREE.Vector3(0.07, -1, 0.02));
    apontarOssoParaDirecaoMundo(o.RightArm, o.RightForeArm, new THREE.Vector3(-0.07, -1, 0.02));
    apontarOssoParaDirecaoMundo(o.LeftForeArm, o.LeftHand, new THREE.Vector3(0.02, -1, 0.04));
    apontarOssoParaDirecaoMundo(o.RightForeArm, o.RightHand, new THREE.Vector3(-0.02, -1, 0.04));
  }

  if (b.Head) {
    rotacionarOssoNoEspacoPersonagem(
      o.Head,
      b.Head,
      agachado * 0.45 + p.cabeca.rotation.x,
      p.cabeca.rotation.y,
      u * 0.05
    );
  }

  p.raiz.updateMatrixWorld(true);
}

export function animarPilotoMoto(p, t) {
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

  modelo.position.set(p.baseX, p.baseY - 0.36, p.baseZ);

  const vib = Math.sin(t * 42) * 0.008;
  rotacionarOssoNoEspacoPersonagem(o.Hips, b.Hips, -0.10, 0, 0);
  rotacionarOssoNoEspacoPersonagem(o.Spine, b.Spine, 0.22 + vib, 0, 0);
  rotacionarOssoNoEspacoPersonagem(o.Spine1, b.Spine1, 0.16, 0, 0);
  rotacionarOssoNoEspacoPersonagem(o.Spine2, b.Spine2, 0.10, 0, 0);
  rotacionarOssoNoEspacoPersonagem(o.Neck, b.Neck, -0.25, 0, 0);

  rotacionarOssoNoEspacoPersonagem(o.LeftUpLeg, b.LeftUpLeg, 0.85, -0.28, -0.22);
  rotacionarOssoNoEspacoPersonagem(o.RightUpLeg, b.RightUpLeg, 0.85, 0.28, 0.22);
  rotacionarOssoNoEspacoPersonagem(o.LeftLeg, b.LeftLeg, -1.25, 0, 0);
  rotacionarOssoNoEspacoPersonagem(o.RightLeg, b.RightLeg, -1.25, 0, 0);

  rotacionarOssoNoEspacoPersonagem(o.LeftArm, b.LeftArm, 0.72, 0.18, 0.25);
  rotacionarOssoNoEspacoPersonagem(o.RightArm, b.RightArm, 0.72, -0.18, -0.25);
  rotacionarOssoNoEspacoPersonagem(o.LeftForeArm, b.LeftForeArm, 0.35, 0.15, 0);
  rotacionarOssoNoEspacoPersonagem(o.RightForeArm, b.RightForeArm, 0.35, -0.15, 0);

  rotacionarOssoNoEspacoPersonagem(o.Head, b.Head, p.cabeca.rotation.x, p.cabeca.rotation.y, 0);
  p.raiz.updateMatrixWorld(true);
}

function atualizarAcessorio(p, andando, freq, t) {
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

  if (p.comLanterna) {
    const bal = Math.sin(t * freq) * 0.03;
    rotacionarOssoNoEspacoPersonagem(o.RightArm, b.RightArm, 0.45 + bal, -0.10, -0.05);
    rotacionarOssoNoEspacoPersonagem(o.RightForeArm, b.RightForeArm, 1.15, -0.18, 0.08);
  }

  const baseHead = p.mixer ? o.Head.quaternion.clone() : b.Head;
  rotacionarOssoNoEspacoPersonagem(o.Head, baseHead, p.cabeca.rotation.x, p.cabeca.rotation.y, 0);
  p.raiz.updateMatrixWorld(true);
  atualizarAcessorio(p, andando, freq, t);
  return 0;
}
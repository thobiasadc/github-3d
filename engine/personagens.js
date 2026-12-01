import * as THREE from "/node_modules/three/build/three.module.js";
import { GLTFLoader } from "/node_modules/three/examples/jsm/loaders/GLTFLoader.js";
import { FBXLoader } from "/node_modules/three/examples/jsm/loaders/FBXLoader.js";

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
  const limpo = nomeBruto.replace(/^mixamorig:?/i, "").replace(/\./g, "");
  const mapaFbx = {
    Abdomen: "Spine",
    Torso: "Spine1",
    Chest: "Spine2",
    Head_end: "HeadTop_End",
    ShoulderL: "LeftShoulder",
    UpperArmL: "LeftArm",
    LowerArmL: "LeftForeArm",
    WristL: "LeftHand",
    ShoulderR: "RightShoulder",
    UpperArmR: "RightArm",
    LowerArmR: "RightForeArm",
    WristR: "RightHand",
    UpperLegL: "LeftUpLeg",
    LowerLegL: "LeftLeg",
    LowerLegL_end: "LeftFoot",
    FootL: "LeftFoot",
    UpperLegR: "RightUpLeg",
    LowerLegR: "RightLeg",
    LowerLegR_end: "RightFoot",
    FootR: "RightFoot"
  };
  return mapaFbx[limpo] || limpo;
}

export function criarPersonagem({
  tipo = "humano",
  modeloUrl = "/assets/personagens/protagonista.glb",
  corOlho = 0xff1e1e,
  corRoupa = 0x262b36,
  comLanterna = false,
  preservarMateriais = true,
  alturaCustom = null,
  scene = null
} = {}) {
  const ehCriatura = tipo === "criatura";
  const ehFbx = /\.fbx$/i.test(modeloUrl);
  const alturaAlvo = alturaCustom || (ehCriatura ? 2.35 : ehFbx ? 1.68 : 1.80);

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
    tipo: ehCriatura ? "criatura_glb" : ehFbx ? "fbx" : "glb",
    ehCriatura,
    ehFbx,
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
    acoes: {},
    acaoAtivaNome: "",
    pronto: null
  };

  const loader = ehFbx ? new FBXLoader() : new GLTFLoader();
  personagem.pronto = new Promise((resolve) => {
    loader.load(
      modeloUrl,
      (resultado) => {
        const cenaModelo = ehFbx ? resultado : resultado.scene;
        const clipes = resultado.animations || [];

        const matCriatura = new THREE.MeshStandardMaterial({
          color: 0x05070c,
          roughness: 0.92,
          metalness: 0.04,
          flatShading: true
        });

        cenaModelo.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            obj.frustumCulled = false;

            if (ehCriatura || !preservarMateriais) {
              obj.material = matCriatura;
            } else {
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              mats.forEach((m) => {
                if (m) {
                  m.side = THREE.DoubleSide;
                  m.transparent = false;
                  m.opacity = 1.0;
                  m.needsUpdate = true;
                }
              });
            }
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

        if (!ehCriatura && clipes.length > 0) {
          const mixer = new THREE.AnimationMixer(cenaModelo);
          personagem.mixer = mixer;

          const buscar = (re) => clipes.find((c) => re.test(c.name));
          const mapa = {
            idle: buscar(/\|idle(_neutral)?$/i) || clipes[0],
            walk: buscar(/\|walk$/i) || clipes[0],
            run: buscar(/\|run$/i) || clipes[0]
          };

          Object.entries(mapa).forEach(([k, clipe]) => {
            if (clipe) {
              personagem.acoes[k] = mixer.clipAction(clipe);
            }
          });
        }

        // Mede altura real pelos ossos no espaco mundial (funciona tanto em metros quanto centimetros)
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
          cenaModelo.scale.setScalar(escala);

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

// Restaura a bindPose ereta natural (trava pernas e elimina o bug de "andar parado")
export function aplicarPosturaParada(p, t) {
  const o = p.ossos;
  const b = p.bindPose;
  const modelo = p.suporteModelo.children[0];
  if (!o.Hips || !modelo) return;

  if (p.mixer) {
    p.mixer.stopAllAction();
    p.acaoAtivaNome = "";
  }

  Object.entries(b).forEach(([nome, quat]) => {
    if (o[nome]) o[nome].quaternion.copy(quat);
  });

  modelo.position.set(p.baseX, p.baseY, p.baseZ);

  const resp = Math.sin(t * 2.0) * 0.014;
  if (o.Spine && b.Spine) rotacionarOssoNoEspacoPersonagem(o.Spine, b.Spine, resp, 0, 0);
  if (o.Spine1 && b.Spine1) rotacionarOssoNoEspacoPersonagem(o.Spine1, b.Spine1, resp * 0.8, 0, 0);

  if (o.Head && b.Head) {
    rotacionarOssoNoEspacoPersonagem(o.Head, b.Head, p.cabeca.rotation.x, p.cabeca.rotation.y, 0);
  }

  p.raiz.updateMatrixWorld(true);
  atualizarAcessorio(p);
}

// Pose da mulher.fbx: agachada chorando na beira da cerca -> levantando sem apoiar as maos
export function animarFiguraAgachada(p, t, progressoLevantar = 0) {
  const o = p.ossos;
  const b = p.bindPose;
  const modelo = p.suporteModelo.children[0];
  if (!o.Hips || !modelo) return;

  if (p.mixer) {
    p.mixer.stopAllAction();
    p.acaoAtivaNome = "";
  }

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

  if (o.LeftArm && b.LeftArm) rotacionarOssoNoEspacoPersonagem(o.LeftArm, b.LeftArm, agachado * 1.15, agachado * 0.25, agachado * 0.15);
  if (o.RightArm && b.RightArm) rotacionarOssoNoEspacoPersonagem(o.RightArm, b.RightArm, agachado * 1.15, -agachado * 0.25, -agachado * 0.15);
  if (o.LeftForeArm && b.LeftForeArm) rotacionarOssoNoEspacoPersonagem(o.LeftForeArm, b.LeftForeArm, agachado * 1.55, 0, 0);
  if (o.RightForeArm && b.RightForeArm) rotacionarOssoNoEspacoPersonagem(o.RightForeArm, b.RightForeArm, agachado * 1.55, 0, 0);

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

  if (p.mixer) {
    p.mixer.stopAllAction();
    p.acaoAtivaNome = "";
  }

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

  if (p.mixer) {
    const alvoAcao = freq >= 9.5 ? "run" : "walk";
    const act = p.acoes[alvoAcao];
    if (act) {
      if (p.acaoAtivaNome !== alvoAcao) {
        p.mixer.stopAllAction();
        act.reset().play();
        p.acaoAtivaNome = alvoAcao;
      }
      act.setEffectiveWeight(pesoSuave);
      const vel = alvoAcao === "run" ? 1.25 : 1.05;
      p.mixer.setTime(t * vel);
    }
  }

  const baseHead = (p.mixer && o.Head) ? o.Head.quaternion.clone() : b.Head;
  if (o.Head && baseHead) {
    rotacionarOssoNoEspacoPersonagem(o.Head, baseHead, p.cabeca.rotation.x, p.cabeca.rotation.y, 0);
  }
  p.raiz.updateMatrixWorld(true);
  atualizarAcessorio(p);
  return 0;
}
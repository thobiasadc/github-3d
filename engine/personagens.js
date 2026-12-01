import * as THREE from "/node_modules/three/build/three.module.js";
import { GLTFLoader } from "/node_modules/three/examples/jsm/loaders/GLTFLoader.js";
import { FBXLoader } from "/node_modules/three/examples/jsm/loaders/FBXLoader.js";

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

function normalizarNomeOsso(nomeBruto) {
  const limpo = nomeBruto.replace(/^mixamorig:?/i, "");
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
  modeloUrl = "/assets/personagens/protagonista3.glb",
  corOlho = 0xff1e1e,
  corRoupa = 0x262b36,
  comLanterna = false,
  preservarMateriais = null,
  alturaCustom = null,
  scene = null
} = {}) {
  const ehCriatura = tipo === "criatura";
  const ehFbx = /\.fbx$/i.test(modeloUrl);
  const manterMatOriginais = preservarMateriais !== null ? preservarMateriais : ehFbx;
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

        const matCorpo = new THREE.MeshStandardMaterial({
          color: ehCriatura ? 0x05070c : corRoupa,
          roughness: ehCriatura ? 0.92 : 0.80,
          metalness: 0.08,
          flatShading: true
        });

        cenaModelo.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            obj.frustumCulled = false;
            if (!manterMatOriginais || ehCriatura) {
              obj.material = matCorpo;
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
            walk: buscar(/\|walk$/i) || clipes[0],
            run: buscar(/\|run$/i) || clipes[0]
          };

          Object.entries(mapa).forEach(([k, clipe]) => {
            if (clipe) {
              personagem.acoes[k] = mixer.clipAction(clipe);
            }
          });
        }

        // Calcula altura real pelos ossos (evita erro de centimetros vs metros do Box3 no FBX)
        suporteModelo.updateMatrixWorld(true);
        const posTopo = new THREE.Vector3();
        const posPe = new THREE.Vector3();
        const ossoTopo = personagem.ossos.HeadTop_End || personagem.ossos.Head;
        const ossoPe = personagem.ossos.LeftToe_End || personagem.ossos.LeftFoot;

        if (ossoTopo && ossoPe) {
          ossoTopo.getWorldPosition(posTopo);
          ossoPe.getWorldPosition(posPe);
          const altOssos = Math.max(0.1, posTopo.y - posPe.y);
          const escala = alturaAlvo / altOssos;
          cenaModelo.scale.setScalar(escala);

          suporteModelo.updateMatrixWorld(true);
          ossoPe.getWorldPosition(posPe);
          const posQuadril = new THREE.Vector3();
          personagem.ossos.Hips.getWorldPosition(posQuadril);

          personagem.baseX = -posQuadril.x;
          personagem.baseY = -posPe.y + 0.015;
          personagem.baseZ = -posQuadril.z;
          cenaModelo.position.set(personagem.baseX, personagem.baseY, personagem.baseZ);
        }

        resolve(personagem);
      },
      undefined,
      () => resolve(personagem)
    );
  });

  return personagem;
}

export function aplicarExpressao(p) {
  const o = p.ossos;
  if (!o.Head) return;
  const baseHead = o.Head.quaternion.clone();
  rotacionarOssoNoEspacoPersonagem(o.Head, baseHead, p.cabeca.rotation.x, p.cabeca.rotation.y, 0);
}

const _dirCima = new THREE.Vector3(0, 1, 0);
const _dirBaixo = new THREE.Vector3(0, -1, 0);
const _dirBracoE = new THREE.Vector3(0.08, -1, 0.03).normalize();
const _dirBracoD = new THREE.Vector3(-0.08, -1, 0.03).normalize();

// Trava pernas e quadril em postura parada firme (evita o efeito de "andar parado")
export function aplicarPosturaParada(p, t) {
  const o = p.ossos;
  const b = p.bindPose;
  const modelo = p.suporteModelo.children[0];
  if (!o.Hips || !modelo) return;

  if (p.mixer && p.acaoAtivaNome) {
    Object.values(p.acoes).forEach((act) => act.stop());
    p.acaoAtivaNome = "";
  }

  modelo.position.set(p.baseX, p.baseY, p.baseZ);
  if (b.Hips) o.Hips.quaternion.copy(b.Hips);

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
}

// Pose da mulher: agachada chorando -> levantando sem apoiar as maos na terra com bracos moles
export function animarFiguraAgachada(p, t, progressoLevantar = 0) {
  const o = p.ossos;
  const b = p.bindPose;
  const modelo = p.suporteModelo.children[0];
  if (!o.Hips || !modelo) return;

  const u = Math.max(0, Math.min(1, progressoLevantar));
  const agachado = 1 - u;
  const choro = agachado * Math.sin(t * 14) * 0.04;

  modelo.position.set(p.baseX, p.baseY - agachado * 0.56, p.baseZ);
  if (b.Hips) o.Hips.quaternion.copy(b.Hips);

  const dirCoxaE = new THREE.Vector3(-0.15 * agachado, -1 + agachado * 0.92, agachado * 0.98).normalize();
  const dirCoxaD = new THREE.Vector3(0.15 * agachado, -1 + agachado * 0.92, agachado * 0.98).normalize();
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

  if (p.mixer && p.acaoAtivaNome) {
    Object.values(p.acoes).forEach((act) => act.stop());
    p.acaoAtivaNome = "";
  }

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

export function animarCaminhada(p, t, andando = true, freq = 6.5) {
  const o = p.ossos;
  const b = p.bindPose;
  const modelo = p.suporteModelo.children[0];
  if (!o.Hips) return 0;

  if (!andando) {
    aplicarPosturaParada(p, t);
    return 0;
  }

  if (modelo) {
    modelo.position.set(p.baseX, p.baseY, p.baseZ);
  }

  if (p.mixer) {
    const alvoAcao = freq >= 9.5 ? "run" : "walk";
    if (p.acoes[alvoAcao]) {
      if (p.acaoAtivaNome !== alvoAcao) {
        Object.values(p.acoes).forEach((act) => act.stop());
        p.acoes[alvoAcao].reset().play();
        p.acaoAtivaNome = alvoAcao;
      }
      const vel = alvoAcao === "run" ? 1.2 : 1.05;
      p.mixer.setTime(t * vel);
    }
  }

  const baseHead = p.mixer ? o.Head.quaternion.clone() : b.Head;
  rotacionarOssoNoEspacoPersonagem(o.Head, baseHead, p.cabeca.rotation.x, p.cabeca.rotation.y, 0);
  p.raiz.updateMatrixWorld(true);
  return 0;
}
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
    FootL: "LeftFoot",
    UpperLegR: "RightUpLeg",
    LowerLegR: "RightLeg",
    FootR: "RightFoot",
    Index1R: "RightHandIndex1",
    Index2R: "RightHandIndex2",
    Index3R: "RightHandIndex3",
    Middle1R: "RightHandMiddle1",
    Middle2R: "RightHandMiddle2",
    Middle3R: "RightHandMiddle3",
    Ring1R: "RightHandRing1",
    Ring2R: "RightHandRing2",
    Ring3R: "RightHandRing3",
    Pinky1R: "RightHandPinky1",
    Pinky2R: "RightHandPinky2",
    Pinky3R: "RightHandPinky3",
    Thumb1R: "RightHandThumb1",
    Thumb2R: "RightHandThumb2",
    Thumb3R: "RightHandThumb3"
  };
  return mapaFbx[limpo] || limpo;
}

export function criarPersonagem({
  tipo = "humano",
  modeloUrl = "/assets/personagens/protagonista3.glb",
  corOlho = 0xff1e1e,
  corRoupa = 0x262b36,
  comLanterna = false,
  comMochila = false,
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
    const caboLanterna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.019, 0.017, 0.15, 10),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45, metalness: 0.4, flatShading: true })
    );
    caboLanterna.rotation.x = Math.PI / 2;
    caboLanterna.position.z = 0.015;
    grupoLanterna.add(caboLanterna);

    const lente = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.012, 10),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    lente.rotation.x = Math.PI / 2;
    lente.position.z = 0.095;
    grupoLanterna.add(lente);

    lanterna = new THREE.SpotLight(0xe0f2fe, 80, 36, Math.PI / 4.8, 0.45, 1.0);
    lanterna.position.set(0, 0, 0.105);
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
    const olhoE = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.013, 0.020), matOlho);
    olhoE.position.set(-0.038, 0, 0);
    const olhoD = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.013, 0.020), matOlho);
    olhoD.position.set(0.038, 0, 0);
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
    dedosD: [],
    grupoLanterna,
    grupoOlhos,
    offsetFrenteOlhos: 0.12,
    offsetAlturaOlhos: 0.07,
    bracoD: bracoDProxy,
    lanterna,
    alvoLanterna,
    comLanterna,
    alturaAlvo,
    baseY: 0,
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

              if (/^RightHand(Index|Middle|Ring|Pinky|Thumb)[123]$/.test(chave)) {
                personagem.dedosD.push({ osso: obj, bind: obj.quaternion.clone(), chave });
              }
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
            run: buscar(/\|run$/i) || clipes[0],
            death: buscar(/\|death$/i)
          };

          Object.entries(mapa).forEach(([k, clipe]) => {
            if (clipe) {
              personagem.acoes[k] = mixer.clipAction(clipe);
            }
          });

          if (personagem.acoes.idle) {
            personagem.acoes.idle.play();
            personagem.acaoAtivaNome = "idle";
            mixer.setTime(0);
          }
        }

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

          personagem.baseY = -posPe.y + 0.015;
          cenaModelo.position.set(-posQuadril.x, personagem.baseY, -posQuadril.z);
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

// Pose especial da mulher: agachada chorando na beira da cerca -> levantando sem usar as maos
export function animarFiguraAgachada(p, t, progressoLevantar = 0) {
  const o = p.ossos;
  const b = p.bindPose;
  if (!o.Hips) return;

  const u = Math.max(0, Math.min(1, progressoLevantar));
  const agachado = 1 - u;
  const choro = agachado * Math.sin(t * 14) * 0.045;

  // Abaixa o quadril perto da terra quando agachada e sobe devagar sem apoio
  if (p.suporteModelo.children[0]) {
    p.suporteModelo.children[0].position.y = p.baseY - agachado * 0.64;
  }

  // Zera torcao base e aplica flexao de joelhos/quadril
  o.Hips.quaternion.copy(b.Hips);
  rotacionarOssoNoEspacoPersonagem(o.LeftUpLeg, b.LeftUpLeg, -agachado * 1.48, 0.12 * agachado, 0);
  rotacionarOssoNoEspacoPersonagem(o.RightUpLeg, b.RightUpLeg, -agachado * 1.48, -0.12 * agachado, 0);
  rotacionarOssoNoEspacoPersonagem(o.LeftLeg, b.LeftLeg, agachado * 2.15, 0, 0);
  rotacionarOssoNoEspacoPersonagem(o.RightLeg, b.RightLeg, agachado * 2.15, 0, 0);
  rotacionarOssoNoEspacoPersonagem(o.LeftFoot, b.LeftFoot, -agachado * 0.62, 0, 0);
  rotacionarOssoNoEspacoPersonagem(o.RightFoot, b.RightFoot, -agachado * 0.62, 0, 0);

  // Tronco encolhido sobre os joelhos -> fica totalmente ereto ao levantar
  rotacionarOssoNoEspacoPersonagem(o.Spine, b.Spine, agachado * 0.38 + choro, 0, 0);
  rotacionarOssoNoEspacoPersonagem(o.Spine1, b.Spine1, agachado * 0.34 + choro, 0, 0);
  rotacionarOssoNoEspacoPersonagem(o.Spine2, b.Spine2, agachado * 0.25, 0, choro * 0.6);
  rotacionarOssoNoEspacoPersonagem(o.Neck, b.Neck, agachado * 0.28, 0, 0);

  // Bracos: cobrindo o rosto/joelhos -> caem completamente moles ao lado do corpo
  if (agachado > 0.05) {
    rotacionarOssoNoEspacoPersonagem(o.LeftArm, b.LeftArm, -agachado * 1.25, agachado * 0.35, agachado * 0.15);
    rotacionarOssoNoEspacoPersonagem(o.RightArm, b.RightArm, -agachado * 1.25, -agachado * 0.35, -agachado * 0.15);
    rotacionarOssoNoEspacoPersonagem(o.LeftForeArm, b.LeftForeArm, -agachado * 1.75, -agachado * 0.45, 0);
    rotacionarOssoNoEspacoPersonagem(o.RightForeArm, b.RightForeArm, -agachado * 1.75, agachado * 0.45, 0);
  } else {
    // Bracos moles caidos na vertical ao lado do corpo
    apontarOssoParaDirecaoMundo(o.LeftArm, o.LeftForeArm, new THREE.Vector3(0.06, -1, 0.02));
    apontarOssoParaDirecaoMundo(o.RightArm, o.RightForeArm, new THREE.Vector3(-0.06, -1, 0.02));
    apontarOssoParaDirecaoMundo(o.LeftForeArm, o.LeftHand, new THREE.Vector3(0.02, -1, 0.03));
    apontarOssoParaDirecaoMundo(o.RightForeArm, o.RightHand, new THREE.Vector3(-0.02, -1, 0.03));
  }

  // Cabeca: abaixada no choro -> vira seco direto para a luz do farol
  rotacionarOssoNoEspacoPersonagem(
    o.Head,
    b.Head,
    agachado * 0.42 + p.cabeca.rotation.x,
    p.cabeca.rotation.y,
    u * 0.06
  );

  p.raiz.updateMatrixWorld(true);
}

// Pose do piloto sentado na moto com maos no guidao
export function animarPilotoMoto(p, t) {
  const o = p.ossos;
  const b = p.bindPose;
  if (!o.Hips) return;

  if (p.suporteModelo.children[0]) {
    p.suporteModelo.children[0].position.y = p.baseY - 0.34;
  }

  const vib = Math.sin(t * 42) * 0.008;
  rotacionarOssoNoEspacoPersonagem(o.Hips, b.Hips, -0.12, 0, 0);
  rotacionarOssoNoEspacoPersonagem(o.Spine, b.Spine, 0.18 + vib, 0, 0);
  rotacionarOssoNoEspacoPersonagem(o.Spine1, b.Spine1, 0.14, 0, 0);
  rotacionarOssoNoEspacoPersonagem(o.Spine2, b.Spine2, 0.08, 0, 0);
  rotacionarOssoNoEspacoPersonagem(o.Neck, b.Neck, -0.22, 0, 0);

  // Pernas montadas na moto
  rotacionarOssoNoEspacoPersonagem(o.LeftUpLeg, b.LeftUpLeg, 0.85, -0.28, -0.22);
  rotacionarOssoNoEspacoPersonagem(o.RightUpLeg, b.RightUpLeg, 0.85, 0.28, 0.22);
  rotacionarOssoNoEspacoPersonagem(o.LeftLeg, b.LeftLeg, -1.25, 0, 0);
  rotacionarOssoNoEspacoPersonagem(o.RightLeg, b.RightLeg, -1.25, 0, 0);

  // Bracos estendidos segurando o guidao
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
  if (!o.Hips) return 0;

  if (p.suporteModelo.children[0]) {
    p.suporteModelo.children[0].position.y = p.baseY;
  }

  if (p.mixer) {
    let alvoAcao = "idle";
    if (andando) {
      alvoAcao = freq >= 9.5 ? "run" : "walk";
    }
    if (!p.acoes[alvoAcao]) {
      alvoAcao = Object.keys(p.acoes)[0] || "";
    }
    if (alvoAcao && p.acaoAtivaNome !== alvoAcao) {
      Object.values(p.acoes).forEach((act) => act.stop());
      p.acoes[alvoAcao].reset().play();
      p.acaoAtivaNome = alvoAcao;
    }
    const vel = alvoAcao === "run" ? 1.2 : alvoAcao === "walk" ? 1.05 : 1.0;
    p.mixer.setTime(t * vel);
  }

  const baseHead = p.mixer ? o.Head.quaternion.clone() : b.Head;
  rotacionarOssoNoEspacoPersonagem(o.Head, baseHead, p.cabeca.rotation.x, p.cabeca.rotation.y, 0);
  p.raiz.updateMatrixWorld(true);
  return 0;
}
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
  const limpo = nomeBruto.replace(/^.*[\/:]/, "").replace(/^mixamorig/i, "");
  const mapaArmature = {
    "Abdomen": "Spine",
    "Torso": "Spine1",
    "Chest": "Spine2",
    "Head_end": "HeadTop_End",
    "Shoulder.L": "LeftShoulder",
    "UpperArm.L": "LeftArm",
    "LowerArm.L": "LeftForeArm",
    "Wrist.L": "LeftHand",
    "Shoulder.R": "RightShoulder",
    "UpperArm.R": "RightArm",
    "LowerArm.R": "RightForeArm",
    "Wrist.R": "RightHand",
    "UpperLeg.L": "LeftUpLeg",
    "LowerLeg.L": "LeftLeg",
    "Foot.L": "LeftFoot",
    "Foot.L_end": "LeftToe_End",
    "UpperLeg.R": "RightUpLeg",
    "LowerLeg.R": "RightLeg",
    "Foot.R": "RightFoot",
    "Foot.R_end": "RightToe_End"
  };
  return mapaArmature[limpo] || limpo.replace(/\./g, "");
}

export function criarPersonagem({
  tipo = "humano",
  modeloUrl = "/assets/personagens/protagonista.glb",
  corOlho = 0xff1e1e,
  corRoupa = null,
  comLanterna = false,
  preservarMateriais = null,
  alturaCustom = null,
  scene = null
} = {}) {
  const ehCriatura = tipo === "criatura";
  const ehMulher = tipo === "mulher";
  const alturaAlvo = alturaCustom || (ehCriatura ? 2.35 : ehMulher ? 1.65 : 1.80);
  const manterMatOriginais = preservarMateriais !== null ? preservarMateriais : (!ehCriatura && corRoupa === null);
  const corPadrao = ehCriatura ? 0x05070c : ehMulher ? 0xdbe4ee : (corRoupa || 0x3b4859);

  const raiz = new THREE.Group();
  const suporteModelo = new THREE.Group();
  // CharacterArmature ja olha para -Z; mantem alinhado sem inverter costas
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
    acoes: {},
    acaoAtivaNome: "",
    pronto: null
  };

  const loader = new GLTFLoader();
  personagem.pronto = new Promise((resolve) => {
    loader.load(
      modeloUrl,
      (gltf) => {
        const cenaModelo = gltf.scene;
        const clipes = gltf.animations || [];

        const matCustom = new THREE.MeshStandardMaterial({
          color: corPadrao,
          roughness: ehCriatura ? 0.92 : 0.72,
          metalness: 0.08,
          flatShading: true
        });

        cenaModelo.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            obj.frustumCulled = false;
            if (!manterMatOriginais || ehCriatura) {
              obj.material = matCustom;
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

        // Registra as animacoes nativas CharacterArmature|*
        if (!ehCriatura && clipes.length > 0) {
          const mixer = new THREE.AnimationMixer(cenaModelo);
          personagem.mixer = mixer;

          const buscar = (nomeExato) => clipes.find((c) => c.name === nomeExato);
          const acaoIdle = buscar("CharacterArmature|Idle_Neutral") || buscar("CharacterArmature|Idle") || clipes[0];
          const acaoWalk = buscar("CharacterArmature|Walk") || clipes[0];
          const acaoRun = buscar("CharacterArmature|Run") || acaoWalk;

          if (acaoIdle) personagem.acoes.idle = mixer.clipAction(acaoIdle);
          if (acaoWalk) personagem.acoes.walk = mixer.clipAction(acaoWalk);
          if (acaoRun) personagem.acoes.run = mixer.clipAction(acaoRun);

          Object.values(personagem.acoes).forEach((act) => {
            act.setLoop(THREE.LoopRepeat, Infinity);
          });
        }

        // Neutraliza o scale: 100.00 do CharacterArmature usando Box3 e ossos
        suporteModelo.updateMatrixWorld(true);
        const boxInicial = new THREE.Box3().setFromObject(cenaModelo);
        const tamBox = boxInicial.getSize(new THREE.Vector3());

        const posTopo = new THREE.Vector3();
        const posPe = new THREE.Vector3();
        const ossoTopo = personagem.ossos.HeadTop_End || personagem.ossos.Head;
        const ossoPe = personagem.ossos.LeftToe_End || personagem.ossos.LeftFoot;

        let altRef = tamBox.y || 1;
        if (ossoTopo && ossoPe) {
          ossoTopo.getWorldPosition(posTopo);
          ossoPe.getWorldPosition(posPe);
          const altOssos = Math.abs(posTopo.y - posPe.y);
          altRef = Math.max(altOssos, tamBox.y || 0.1);
        }

        const escala = alturaAlvo / altRef;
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

        // Variacao mulher: cabelo escuro e saia acoplados
        if (ehMulher) {
          const invEscala = 1 / (escala * 100);
          const matCabelo = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.88, flatShading: true });
          const matSaia = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.82, flatShading: true });

          if (personagem.ossos.Head) {
            const cabelo = new THREE.Group();
            cabelo.scale.setScalar(invEscala);
            const topo = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), matCabelo);
            topo.position.set(0, 0.12, -0.02);
            const cauda = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.44, 8), matCabelo);
            cauda.position.set(0, -0.05, -0.09);
            cauda.rotation.x = 0.22;
            cabelo.add(topo, cauda);
            personagem.ossos.Head.add(cabelo);
          }

          if (personagem.ossos.Hips) {
            const vestido = new THREE.Group();
            vestido.scale.setScalar(invEscala);
            const saia = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.23, 0.44, 10), matSaia);
            saia.position.set(0, -0.10, 0);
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

function tocarAcao(p, nome, t, peso = 1.0) {
  if (!p.mixer || !p.acoes[nome]) return false;
  const act = p.acoes[nome];
  if (p.acaoAtivaNome !== nome) {
    Object.entries(p.acoes).forEach(([k, a]) => {
      if (k !== nome) a.stop();
    });
    act.reset().play();
    p.acaoAtivaNome = nome;
  }
  act.enabled = true;
  act.setEffectiveWeight(peso);
  p.mixer.setTime(t);
  return true;
}

// Parado: usa CharacterArmature|Idle_Neutral com pernas firmes e sem andar no lugar
export function aplicarPosturaParada(p, t) {
  const o = p.ossos;
  const b = p.bindPose;
  const modelo = p.suporteModelo.children[0];
  if (!o.Hips || !modelo) return;

  modelo.position.set(p.baseX, p.baseY, p.baseZ);

  if (!tocarAcao(p, "idle", t, 1.0)) {
    Object.entries(b).forEach(([nome, quat]) => {
      if (o[nome]) o[nome].quaternion.copy(quat);
    });
  }

  if (o.Head && b.Head) {
    rotacionarOssoNoEspacoPersonagem(o.Head, o.Head.quaternion.clone(), p.cabeca.rotation.x, -p.cabeca.rotation.y, 0);
  }

  p.raiz.updateMatrixWorld(true);
  atualizarAcessorio(p);
}

// Mulher agachada chorando na beira da cerca -> levantando devagar sem apoiar as maos
export function animarFiguraAgachada(p, t, progressoLevantar = 0) {
  const o = p.ossos;
  const b = p.bindPose;
  const modelo = p.suporteModelo.children[0];
  if (!o.Hips || !modelo) return;

  if (p.mixer && p.acaoAtivaNome) {
    Object.values(p.acoes).forEach((a) => a.stop());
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

  if (agachado > 0.02) {
    if (o.LeftArm && b.LeftArm) rotacionarOssoNoEspacoPersonagem(o.LeftArm, b.LeftArm, agachado * 1.15, agachado * 0.25, -1.35 + agachado * 0.70);
    if (o.RightArm && b.RightArm) rotacionarOssoNoEspacoPersonagem(o.RightArm, b.RightArm, agachado * 1.15, -agachado * 0.25, 1.35 - agachado * 0.70);
    if (o.LeftForeArm && b.LeftForeArm) rotacionarOssoNoEspacoPersonagem(o.LeftForeArm, b.LeftForeArm, agachado * 1.55, 0, 0);
    if (o.RightForeArm && b.RightForeArm) rotacionarOssoNoEspacoPersonagem(o.RightForeArm, b.RightForeArm, agachado * 1.55, 0, 0);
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

  if (p.mixer && p.acaoAtivaNome) {
    Object.values(p.acoes).forEach((a) => a.stop());
    p.acaoAtivaNome = "";
  }

  Object.entries(b).forEach(([nome, quat]) => {
    if (o[nome]) o[nome].quaternion.copy(quat);
  });

  modelo.position.set(p.baseX, p.baseY - 0.34, p.baseZ);

  const vib = Math.sin(t * 42) * 0.007;
  if (o.Spine && b.Spine) rotacionarOssoNoEspacoPersonagem(o.Spine, b.Spine, 0.20 + vib, 0, 0);
  if (o.LeftUpLeg && b.LeftUpLeg) rotacionarOssoNoEspacoPersonagem(o.LeftUpLeg, b.LeftUpLeg, 0.82, -0.22, -0.18);
  if (o.RightUpLeg && b.RightUpLeg) rotacionarOssoNoEspacoPersonagem(o.RightUpLeg, b.RightUpLeg, 0.82, 0.22, 0.18);
  if (o.LeftLeg && b.LeftLeg) rotacionarOssoNoEspacoPersonagem(o.LeftLeg, b.LeftLeg, -1.20, 0, 0);
  if (o.RightLeg && b.RightLeg) rotacionarOssoNoEspacoPersonagem(o.RightLeg, b.RightLeg, -1.20, 0, 0);

  // Bracos e cotovelos projetados para frente segurando firme o guidao da moto
  if (o.LeftArm && b.LeftArm) rotacionarOssoNoEspacoPersonagem(o.LeftArm, b.LeftArm, 0.95 + vib, 0.15, -0.55);
  if (o.RightArm && b.RightArm) rotacionarOssoNoEspacoPersonagem(o.RightArm, b.RightArm, 0.95 + vib, -0.15, 0.55);
  if (o.LeftForeArm && b.LeftForeArm) rotacionarOssoNoEspacoPersonagem(o.LeftForeArm, b.LeftForeArm, 0.78, 0.10, 0);
  if (o.RightForeArm && b.RightForeArm) rotacionarOssoNoEspacoPersonagem(o.RightForeArm, b.RightForeArm, 0.78, -0.10, 0);

  if (o.Head && b.Head) rotacionarOssoNoEspacoPersonagem(o.Head, b.Head, p.cabeca.rotation.x - 0.12, -p.cabeca.rotation.y, 0);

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
    p.grupoOlhos.position.set(_posCabeca.x, _posCabeca.y + 0.10, _posCabeca.z - 0.12);
  }
}

export function animarCaminhada(p, t, andando = true, freq = 6.5, pesoSuave = 1.0) {
  const o = p.ossos;
  const modelo = p.suporteModelo.children[0];
  if (!o.Hips) return 0;

  if (!andando || pesoSuave <= 0.02) {
    aplicarPosturaParada(p, t);
    return 0;
  }

  if (modelo) {
    modelo.position.set(p.baseX, p.baseY, p.baseZ);
  }

  const nomeAcao = freq >= 9.5 ? "run" : "walk";
  const vel = nomeAcao === "run" ? 1.35 : 1.05;
  tocarAcao(p, nomeAcao, t * vel, pesoSuave);

  if (o.Head) {
    rotacionarOssoNoEspacoPersonagem(o.Head, o.Head.quaternion.clone(), p.cabeca.rotation.x, -p.cabeca.rotation.y, 0);
  }

  p.raiz.updateMatrixWorld(true);
  atualizarAcessorio(p);
  return 0;
}
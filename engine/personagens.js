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
  modeloUrl = "/assets/personagens/protagonista3.glb",
  corOlho = 0xff1e1e,
  comLanterna = false,
  comMochila = true,
  scene = null
} = {}) {
  const ehCriatura = tipo === "criatura";
  const alturaAlvo = ehCriatura ? 2.35 : 1.80;

  const raiz = new THREE.Group();
  const suporteModelo = new THREE.Group();
  // O GLTF olha para +Z; gira PI para olhar para -Z (frente da estrada)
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

    // Cabo cilíndrico dentro da mão fechada + cabeça refletora apontando para frente (+Z no lookAt)
    const caboLanterna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.019, 0.017, 0.15, 10),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45, metalness: 0.4, flatShading: true })
    );
    caboLanterna.rotation.x = Math.PI / 2;
    caboLanterna.position.z = 0.015;
    grupoLanterna.add(caboLanterna);

    const cabecaLanterna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.021, 0.055, 10),
      new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.35, metalness: 0.5, flatShading: true })
    );
    cabecaLanterna.rotation.x = Math.PI / 2;
    cabecaLanterna.position.z = 0.105;
    grupoLanterna.add(cabecaLanterna);

    const lente = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.012, 10),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    lente.rotation.x = Math.PI / 2;
    lente.position.z = 0.134;
    grupoLanterna.add(lente);

    lanterna = new THREE.SpotLight(0xe0f2fe, 80, 36, Math.PI / 4.8, 0.45, 1.0);
    lanterna.position.set(0, 0, 0.145);
    lanterna.castShadow = true;
    lanterna.shadow.mapSize.set(1024, 1024);

    alvoLanterna = new THREE.Object3D();
    if (scene) scene.add(alvoLanterna);
    lanterna.target = alvoLanterna;
    grupoLanterna.add(lanterna);

    grupoLanterna.position.set(0.24, 1.15, -0.22);
    raiz.add(grupoLanterna);
  }

  let grupoOlhos = null;
  if (ehCriatura) {
    grupoOlhos = new THREE.Group();
    const matOlho = new THREE.MeshBasicMaterial({ color: corOlho });

    const olhoE = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.013, 0.020), matOlho);
    olhoE.position.set(-0.038, 0, 0);
    olhoE.rotation.z = -0.10;
    const olhoD = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.013, 0.020), matOlho);
    olhoD.position.set(0.038, 0, 0);
    olhoD.rotation.z = 0.10;

    grupoOlhos.add(olhoE, olhoD);
    grupoOlhos.position.set(0, alturaAlvo * 0.915, -0.12);
    raiz.add(grupoOlhos);
  }

  const personagem = {
    tipo: ehCriatura ? "criatura_glb" : "glb",
    ehCriatura,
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

        // Paleta sertaneja: tom terroso/cáqui escuro para o viajante; preto fosco para o vulto
        const matCorpo = ehCriatura
          ? new THREE.MeshStandardMaterial({
              color: 0x05070c,
              roughness: 0.92,
              metalness: 0.04,
              flatShading: true
            })
          : new THREE.MeshStandardMaterial({
              color: 0x5c4d3c,
              roughness: 0.84,
              metalness: 0.06,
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
            personagem.ossos[chave] = obj;
            personagem.bindPose[chave] = obj.quaternion.clone();

            if (/^RightHand(Index|Middle|Ring|Pinky|Thumb)[123]$/.test(chave)) {
              personagem.dedosD.push({ osso: obj, bind: obj.quaternion.clone(), chave });
            }
          }
        });

        suporteModelo.add(cenaModelo);

        // Apenas humanos usam o mixer; a criatura fica em postura ereta controlada pelos ossos
        const clipes = gltf.animations || [];
        if (!ehCriatura && clipes.length > 0) {
          const mixer = new THREE.AnimationMixer(cenaModelo);
          personagem.mixer = mixer;

          const buscar = (re) => clipes.find((c) => re.test(c.name)) || clipes[0];
          const mapa = {
            idle: buscar(/\|idle$/i),
            walk: buscar(/\|walk$/i),
            run: buscar(/\|run$/i),
            death: buscar(/\|death$/i),
            working: buscar(/\|working$/i)
          };

          Object.entries(mapa).forEach(([k, clipe]) => {
            if (clipe) {
              const act = mixer.clipAction(clipe);
              if (k === "death") {
                act.setLoop(THREE.LoopOnce, 1);
                act.clampWhenFinished = true;
              }
              personagem.acoes[k] = act;
            }
          });

          if (personagem.acoes.walk) {
            personagem.acoes.walk.play();
            personagem.acaoAtivaNome = "walk";
            mixer.setTime(0);
          }
        }

        suporteModelo.updateMatrixWorld(true);

        const posTopo = new THREE.Vector3();
        const posPe = new THREE.Vector3();
        if (personagem.ossos.HeadTop_End && personagem.ossos.LeftToe_End) {
          personagem.ossos.HeadTop_End.getWorldPosition(posTopo);
          personagem.ossos.LeftToe_End.getWorldPosition(posPe);
          const altOssos = Math.max(0.1, posTopo.y - posPe.y);
          const escala = alturaAlvo / altOssos;

          if (ehCriatura) {
            cenaModelo.scale.set(escala * 0.80, escala, escala * 0.82);
          } else {
            cenaModelo.scale.setScalar(escala);
          }

          suporteModelo.updateMatrixWorld(true);
          personagem.ossos.LeftToe_End.getWorldPosition(posPe);
          const posQuadril = new THREE.Vector3();
          personagem.ossos.Hips.getWorldPosition(posQuadril);

          cenaModelo.position.set(-posQuadril.x, -posPe.y + 0.015, -posQuadril.z);

          // Acessórios acoplados aos ossos (compensando a escala interna do Armature)
          const invEscala = 1 / (escala * 69.18);

          if (!ehCriatura && personagem.ossos.Head) {
            // Chapéu sertanejo de aba larga em couro envelhecido
            const matCouro = new THREE.MeshStandardMaterial({
              color: 0x4a321f,
              roughness: 0.86,
              flatShading: true
            });
            const chapeu = new THREE.Group();
            chapeu.scale.setScalar(invEscala);

            const aba = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.016, 12), matCouro);
            aba.position.set(0, 0.145, 0.005);
            aba.rotation.x = -0.06;
            const copa = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.105, 10), matCouro);
            copa.position.set(0, 0.195, 0.005);
            copa.rotation.x = -0.06;
            const fita = new THREE.Mesh(
              new THREE.CylinderGeometry(0.117, 0.117, 0.022, 10),
              new THREE.MeshStandardMaterial({ color: 0x26170d, roughness: 0.9, flatShading: true })
            );
            fita.position.set(0, 0.158, 0.005);
            fita.rotation.x = -0.06;

            chapeu.add(aba, copa, fita);
            personagem.ossos.Head.add(chapeu);
          }

          if (!ehCriatura && comMochila && personagem.ossos.Spine2) {
            const matLona = new THREE.MeshStandardMaterial({
              color: 0x3b3528,
              roughness: 0.9,
              flatShading: true
            });
            const mochila = new THREE.Group();
            mochila.scale.setScalar(invEscala);

            const corpoMochila = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.14), matLona);
            corpoMochila.position.set(0, 0.06, -0.15);
            const bolso = new THREE.Mesh(
              new THREE.BoxGeometry(0.20, 0.16, 0.05),
              new THREE.MeshStandardMaterial({ color: 0x2b261c, roughness: 0.9, flatShading: true })
            );
            bolso.position.set(0, 0.01, -0.23);

            mochila.add(corpoMochila, bolso);
            personagem.ossos.Spine2.add(mochila);
          }

          if (ehCriatura && personagem.ossos.Head) {
            // Véu/capuz sombrio rente à cabeça para apagar o formato de cabelo humano
            const capuz = new THREE.Group();
            capuz.scale.setScalar(invEscala);

            const mantoCabeca = new THREE.Mesh(
              new THREE.ConeGeometry(0.14, 0.28, 7),
              matCorpo
            );
            mantoCabeca.position.set(0, 0.125, -0.02);
            mantoCabeca.rotation.x = -0.22;

            const gola = new THREE.Mesh(
              new THREE.CylinderGeometry(0.125, 0.19, 0.16, 7),
              matCorpo
            );
            gola.position.set(0, 0.01, -0.01);

            capuz.add(mantoCabeca, gola);
            personagem.ossos.Head.add(capuz);
          }

          if (personagem.ossos.Head && personagem.ossos.HeadTop_End) {
            const pHead = new THREE.Vector3();
            const pTop = new THREE.Vector3();
            personagem.ossos.Head.getWorldPosition(pHead);
            personagem.ossos.HeadTop_End.getWorldPosition(pTop);
            const altCabeca = Math.max(0.15, pTop.y - pHead.y);
            personagem.offsetAlturaOlhos = altCabeca * 0.44;
            personagem.offsetFrenteOlhos = altCabeca * 0.56;
          }
        }

        animarCaminhada(personagem, 0, !ehCriatura, 6.5);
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
  const baseHead = p.mixer ? o.Head.quaternion.clone() : p.bindPose.Head;
  const tiltCriatura = p.ehCriatura ? 0.08 : 0;
  rotacionarOssoNoEspacoPersonagem(o.Head, baseHead, p.cabeca.rotation.x, p.cabeca.rotation.y, tiltCriatura);
}

const _posPulso = new THREE.Vector3();
const _posDedo = new THREE.Vector3();
const _posCabeca = new THREE.Vector3();
const _qDedoTemp = new THREE.Quaternion();
const _eDedoTemp = new THREE.Euler();

export function animarCaminhada(p, t, andando = true, freq = 6.5) {
  const o = p.ossos;
  const b = p.bindPose;
  if (!o.Hips) return 0;

  if (p.ehCriatura) {
    // Postura ereta, alta e imóvel (sem agachar em posição de luta)
    const resp = Math.sin(t * 1.6) * 0.015;
    rotacionarOssoNoEspacoPersonagem(o.Hips, b.Hips, 0, 0, 0);
    rotacionarOssoNoEspacoPersonagem(o.Spine, b.Spine, resp, 0, 0);
    rotacionarOssoNoEspacoPersonagem(o.Spine1, b.Spine1, resp, 0, 0);
    rotacionarOssoNoEspacoPersonagem(o.Spine2, b.Spine2, 0.06 + resp, 0, 0);
    rotacionarOssoNoEspacoPersonagem(o.Neck, b.Neck, 0.05, 0, 0);

    // Pernas completamente esticadas e paralelas
    rotacionarOssoNoEspacoPersonagem(o.LeftUpLeg, b.LeftUpLeg, -0.06, -0.18, 0.08);
    rotacionarOssoNoEspacoPersonagem(o.RightUpLeg, b.RightUpLeg, 0.10, 0.05, -0.10);
    rotacionarOssoNoEspacoPersonagem(o.LeftLeg, b.LeftLeg, 0.28, 0, 0);
    rotacionarOssoNoEspacoPersonagem(o.RightLeg, b.RightLeg, 0.28, 0, 0);

    // Braços longos caídos rentes ao corpo
    rotacionarOssoNoEspacoPersonagem(o.LeftArm, b.LeftArm, -0.35, 0, -0.05);
    rotacionarOssoNoEspacoPersonagem(o.RightArm, b.RightArm, -0.35, 0, 0.05);
    rotacionarOssoNoEspacoPersonagem(o.LeftForeArm, b.LeftForeArm, 0, 0, -0.36);
    rotacionarOssoNoEspacoPersonagem(o.RightForeArm, b.RightForeArm, 0, 0, 0.36);
    if (o.LeftHand) o.LeftHand.scale.set(1.25, 1.38, 1.25);
    if (o.RightHand) o.RightHand.scale.set(1.25, 1.38, 1.25);
  } else if (p.mixer) {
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

  // Braço direito dobrado para frente e dedos fechados em punho na lanterna
  if (p.comLanterna) {
    const microBalanco = andando ? Math.sin(t * freq) * 0.03 : Math.sin(t * 2.2) * 0.012;
    rotacionarOssoNoEspacoPersonagem(o.RightArm, b.RightArm, 0.42 + microBalanco, -0.12, -0.05);
    rotacionarOssoNoEspacoPersonagem(o.RightForeArm, b.RightForeArm, 1.15, -0.22, 0.12);
    rotacionarOssoNoEspacoPersonagem(o.RightHand, b.RightHand, -0.15, 0.25, -0.15);

    // Dobra local de cada falange para fechar a mão em torno do cilindro da lanterna
    for (const d of p.dedosD) {
      d.osso.quaternion.copy(d.bind);
      if (d.chave.includes("Thumb")) {
        _eDedoTemp.set(0.65, 0.25, -0.45, "XYZ");
      } else if (d.chave.endsWith("1")) {
        _eDedoTemp.set(1.25, 0, 0, "XYZ");
      } else if (d.chave.endsWith("2")) {
        _eDedoTemp.set(1.45, 0, 0, "XYZ");
      } else {
        _eDedoTemp.set(1.15, 0, 0, "XYZ");
      }
      _qDedoTemp.setFromEuler(_eDedoTemp);
      d.osso.quaternion.multiply(_qDedoTemp);
    }
  }

  const baseHead = p.mixer ? o.Head.quaternion.clone() : b.Head;
  const tiltCriatura = p.ehCriatura ? 0.08 : 0;
  rotacionarOssoNoEspacoPersonagem(o.Head, baseHead, p.cabeca.rotation.x, p.cabeca.rotation.y, tiltCriatura);

  p.raiz.updateMatrixWorld(true);

  if (p.comLanterna && p.grupoLanterna && o.RightHand) {
    o.RightHand.getWorldPosition(_posPulso);
    const refDedo = o.RightHandIndex2 || o.RightHandIndex1;
    if (refDedo) {
      refDedo.getWorldPosition(_posDedo);
      // Posiciona o cabo exatamente no vão interno entre a palma e a falange dobrada
      _posPulso.lerp(_posDedo, 0.48);
    }
    p.raiz.worldToLocal(_posPulso);
    _posPulso.x -= 0.018;
    _posPulso.y -= 0.012;
    p.grupoLanterna.position.copy(_posPulso);
    if (p.alvoLanterna) {
      p.grupoLanterna.lookAt(p.alvoLanterna.position);
    }
  }

  if (p.ehCriatura && o.Head && p.grupoOlhos) {
    o.Head.getWorldPosition(_posCabeca);
    p.raiz.worldToLocal(_posCabeca);
    p.grupoOlhos.position.set(
      _posCabeca.x,
      _posCabeca.y + p.offsetAlturaOlhos,
      _posCabeca.z - p.offsetFrenteOlhos
    );
  }

  return 0;
}
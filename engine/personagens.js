import * as THREE from "/node_modules/three/build/three.module.js";
import { GLTFLoader } from "/node_modules/three/examples/jsm/loaders/GLTFLoader.js";

// ============================================================================
// PERSONAGEM BASE UNIFICADO (.GLB RIGGED PARA HUMANOS E MONSTROS)
// ============================================================================
export function criarPersonagem({
  tipo = "humano",
  modeloUrl = "/assets/personagens/protagonista.glb",
  corOlho = 0xff2424,
  comLanterna = false,
  scene = null
} = {}) {
  const ehCriatura = tipo === "criatura";
  const alturaAlvo = ehCriatura ? 2.25 : 1.80;

  const raiz = new THREE.Group();
  const suporteModelo = new THREE.Group();
  // O GLTF olha para +Z; gira PI para alinhar com -Z (frente padrao do palco)
  suporteModelo.rotation.y = Math.PI;
  raiz.add(suporteModelo);

  // Proxies de compatibilidade para rotacao de cabeca e braco nos cenarios
  const cabecaProxy = new THREE.Group();
  cabecaProxy.position.y = alturaAlvo * 0.93;
  raiz.add(cabecaProxy);

  const bracoDProxy = { ombroPivo: new THREE.Group(), cotoveloPivo: new THREE.Group() };
  bracoDProxy.ombroPivo.position.set(0.24, alturaAlvo * 0.76, 0);
  raiz.add(bracoDProxy.ombroPivo);

  let lanterna = null;
  let alvoLanterna = null;
  let grupoLanterna = null;

  if (comLanterna) {
    grupoLanterna = new THREE.Group();

    const corpoLanterna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.030, 0.024, 0.17, 8),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, flatShading: true })
    );
    corpoLanterna.rotation.x = Math.PI / 2;
    grupoLanterna.add(corpoLanterna);

    const lente = new THREE.Mesh(
      new THREE.CylinderGeometry(0.027, 0.027, 0.014, 8),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    lente.rotation.x = Math.PI / 2;
    lente.position.z = 0.088;
    grupoLanterna.add(lente);

    lanterna = new THREE.SpotLight(0xe0f2fe, 62, 32, Math.PI / 5.2, 0.48, 1.1);
    lanterna.position.set(0, 0, 0.10);
    lanterna.castShadow = true;
    lanterna.shadow.mapSize.set(1024, 1024);

    alvoLanterna = new THREE.Object3D();
    if (scene) scene.add(alvoLanterna);
    lanterna.target = alvoLanterna;
    grupoLanterna.add(lanterna);

    // Posicao provisoria ate o osso da mao direita carregar
    grupoLanterna.position.set(0.24, 0.95, -0.18);
    raiz.add(grupoLanterna);
  }

  const personagem = {
    tipo: ehCriatura ? "criatura_glb" : "glb",
    raiz,
    suporteModelo,
    cabeca: cabecaProxy,
    ossoCabeca: null,
    ossoMaoD: null,
    ossoAntebracoD: null,
    ossoBracoD: null,
    grupoLanterna,
    bracoD: bracoDProxy,
    lanterna,
    alvoLanterna,
    comLanterna,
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

        // Normaliza altura (1.80m humano / 2.25m monstro) e apoia os pes em y = 0
        const box = new THREE.Box3().setFromObject(cenaModelo);
        const tamanho = box.getSize(new THREE.Vector3());
        const escala = alturaAlvo / (tamanho.y || 1);

        if (ehCriatura) {
          // Proporcao ligeiramente mais esguia e alta para silhueta de monstro
          cenaModelo.scale.set(escala * 0.94, escala, escala * 0.94);
        } else {
          cenaModelo.scale.setScalar(escala);
        }

        const boxAjustada = new THREE.Box3().setFromObject(cenaModelo);
        const centro = boxAjustada.getCenter(new THREE.Vector3());
        cenaModelo.position.set(-centro.x, -boxAjustada.min.y, -centro.z);

        const matMonstro = ehCriatura
          ? new THREE.MeshStandardMaterial({
              color: 0x06080d,
              roughness: 0.92,
              metalness: 0.05,
              flatShading: true
            })
          : null;

        cenaModelo.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            if (ehCriatura) {
              obj.material = matMonstro;
            } else if (obj.material) {
              obj.material.flatShading = true;
              obj.material.needsUpdate = true;
            }
          }

          if (obj.isBone) {
            const nome = obj.name;
            if (!personagem.ossoCabeca && /head/i.test(nome) && !/end|top/i.test(nome)) {
              personagem.ossoCabeca = obj;
            }
            if (!personagem.ossoMaoD && /(hand.*r|r.*hand|righthand)/i.test(nome) && !/thumb|index|middle|ring|pinky|end/i.test(nome)) {
              personagem.ossoMaoD = obj;
            }
            if (!personagem.ossoAntebracoD && /(lowerarm.*r|forearm.*r|rightforearm)/i.test(nome)) {
              personagem.ossoAntebracoD = obj;
            }
            if (!personagem.ossoBracoD && /(upperarm.*r|arm.*r|rightarm)/i.test(nome) && !/lower|fore/i.test(nome)) {
              personagem.ossoBracoD = obj;
            }
          }
        });

        suporteModelo.add(cenaModelo);
        raiz.updateMatrixWorld(true);

        // Acopla a lanterna diretamente no osso da mao direita do esqueleto
        if (comLanterna && grupoLanterna && personagem.ossoMaoD) {
          raiz.remove(grupoLanterna);
          personagem.ossoMaoD.add(grupoLanterna);

          // Compensa a escala do modelo para manter o tamanho real da lanterna na mao
          const invEscala = 1 / escala;
          grupoLanterna.scale.setScalar(invEscala);
          grupoLanterna.position.set(0, 0.06 * invEscala, 0.02 * invEscala);
          grupoLanterna.rotation.set(Math.PI / 2, 0, 0);
        }

        // Adiciona olhos vermelhos brilhantes acoplados ao osso da cabeca do monstro
        if (ehCriatura && personagem.ossoCabeca) {
          const matOlho = new THREE.MeshBasicMaterial({ color: corOlho });
          const grupoOlhos = new THREE.Group();

          // Converte a altura exata dos olhos no rosto (+Z no GLTF) para o espaco local do osso Head
          const pontoRostoWorld = new THREE.Vector3(0, alturaAlvo * 0.915, 0.115);
          suporteModelo.localToWorld(pontoRostoWorld);
          personagem.ossoCabeca.worldToLocal(pontoRostoWorld);

          const invEscala = 1 / escala;
          grupoOlhos.position.copy(pontoRostoWorld);
          grupoOlhos.scale.setScalar(invEscala);

          const olhoE = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.024, 0.024), matOlho);
          olhoE.position.set(-0.056, 0, 0);
          const olhoD = olhoE.clone();
          olhoD.position.x = 0.056;

          const brilhoOlhos = new THREE.PointLight(corOlho, 1.4, 2.2);
          brilhoOlhos.position.set(0, 0, 0.08);

          grupoOlhos.add(olhoE, olhoD, brilhoOlhos);
          personagem.ossoCabeca.add(grupoOlhos);
        }

        const clipes = gltf.animations || [];
        if (clipes.length > 0) {
          const mixer = new THREE.AnimationMixer(cenaModelo);
          personagem.mixer = mixer;

          const buscarClipe = (padrao) =>
            clipes.find((c) => padrao.test(c.name)) || clipes[0];

          const mapa = {
            idle: buscarClipe(/idle/i),
            walk: buscarClipe(/walk/i),
            run: buscarClipe(/run(?!ningjump)/i),
            death: buscarClipe(/death/i),
            standing: buscarClipe(/standing/i),
            sitting: buscarClipe(/sitting/i)
          };

          Object.entries(mapa).forEach(([chave, clipe]) => {
            if (clipe) {
              const act = mixer.clipAction(clipe);
              if (chave === "death") {
                act.setLoop(THREE.LoopOnce, 1);
                act.clampWhenFinished = true;
              }
              personagem.acoes[chave] = act;
            }
          });

          const inicial = ehCriatura ? "idle" : "walk";
          if (personagem.acoes[inicial]) {
            personagem.acoes[inicial].play();
            personagem.acaoAtivaNome = inicial;
          }
        }

        resolve(personagem);
      },
      undefined,
      (err) => {
        console.error("Erro ao carregar GLB:", err);
        resolve(personagem);
      }
    );
  });

  return personagem;
}

export function aplicarExpressao(p, expressao = "neutro", t = 0) {
  if (!p.ossoCabeca) return;
  const tremor = expressao === "assustado" ? Math.sin(t * 24) * 0.025 : 0;
  p.ossoCabeca.rotation.y = p.cabeca.rotation.y + tremor;
  p.ossoCabeca.rotation.x = p.cabeca.rotation.x + (expressao === "assustado" ? -0.08 : 0);
}

export function animarCaminhada(p, t, andando = true, freq = 6.5) {
  if (!p.mixer) return 0;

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

  const velocidade = alvoAcao === "run" ? 1.25 : alvoAcao === "walk" ? 1.05 : 1.0;
  p.mixer.setTime(t * velocidade);

  // Mantem a rotacao da cabeca e leve inclinacao do braco da lanterna apos o mixer
  if (p.ossoCabeca) {
    p.ossoCabeca.rotation.y += p.cabeca.rotation.y;
    p.ossoCabeca.rotation.x += p.cabeca.rotation.x;
  }

  if (p.comLanterna && p.ossoAntebracoD) {
    p.ossoAntebracoD.rotation.x -= 0.55;
  }

  return 0;
}
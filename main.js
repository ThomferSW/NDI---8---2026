import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createScreen2026 } from './screen2026.js';
import { VIEWS, REF_ASPECT, viewPose, makeTransition, poseAt, verticalFov } from './lib.js';

const DURATION = 1600;      // ms
const BLUR_GAIN = 0.22;     // intensité du flou de mouvement

// ---------- Renderer / scène / caméra ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0d14);
const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 500);
camera.rotation.order = 'YXZ';

// ---------- Éclairages ----------
scene.add(new THREE.HemisphereLight(0xdde6ff, 0x554433, 0.9));
const sun = new THREE.DirectionalLight(0xffffff, 1.4);
sun.position.set(6, 12, 4);
scene.add(sun);
// une lumière douce devant chaque bureau (cadrages 1, 2, 3)
const desk = (hex, i, o) => {
  const p = VIEWS[i].position;
  const l = new THREE.PointLight(hex, 18, 14, 1.6);
  l.position.set(p[0] + o[0], p[1] + o[1], p[2] + o[2]);
  scene.add(l);
};
desk(0xffd9a8, 0, [0, 1.5, 1]);
desk(0xcfe4ff, 1, [0, 1.5, 1]);
desk(0x9fc4ff, 2, [0, 1.5, 1]);

// ---------- Chargement du .glb ----------
const loadingEl = document.getElementById('loading');
const showErr = (m) => { loadingEl.classList.add('erreur'); loadingEl.textContent = 'Erreur : ' + m; };
addEventListener('error', (e) => showErr(e.message));
addEventListener('unhandledrejection', (e) => showErr(String(e.reason)));
new GLTFLoader().load('./ordinateurs.glb', (gltf) => {
  gltf.scene.traverse((o) => {
    if (o.isLight) o.visible = false; // on garde nos propres éclairages
    if (o.isMesh && o.material) {
      o.material.envMapIntensity = 0.6;
      if (o.material.transparent) o.material.depthWrite = false;
    }
  });
  scene.add(gltf.scene);
  setupMacbookScreen(gltf.scene);
  setupHolo(gltf.scene);
  document.getElementById('loading').remove();
}, (p) => { if (p.total) loadingEl.textContent = 'Chargement… ' + Math.round(p.loaded / p.total * 100) + ' %'; },
(e) => showErr('impossible de charger ordinateurs.glb (' + (e.message || e) + ')'));

// ---------- Post-traitement : flou de mouvement ----------
const MotionBlur = {
  uniforms: { tDiffuse: { value: null }, uDir: { value: new THREE.Vector2() } },
  vertexShader: `varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 uDir; varying vec2 vUv;
    void main(){
      vec4 c = vec4(0.); const int N = 24;
      for(int i=0;i<N;i++){
        float t = float(i)/float(N-1) - 0.5;
        c += texture2D(tDiffuse, vUv + uDir * t);
      }
      gl_FragColor = c / float(N);
    }`,
};
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const blurPass = new ShaderPass(MotionBlur);
composer.addPass(blurPass);
composer.addPass(new OutputPass());

// ---------- Écran holographique (iframe en CSS3D) ----------
const HOLO_SRC = './ecran-holographique.html?integre';
const IFW = 1280;
const cssR = new CSS3DRenderer();
cssR.domElement.id = 'css';
document.body.insertBefore(cssR.domElement, document.getElementById('dim').nextSibling);
const cssScene = new THREE.Scene();
const wrap = (d) => ((d + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let holo = null, full = false, hovering = false;
let macbookScreen = null;

function setupHolo(root) {
  const mesh = root.getObjectByName('Plan');
  if (!mesh) return console.warn('Mesh "Plan" introuvable');
  // matériau d'écran : verre sombre translucide (celui de Blender s'exporte en blanc opaque)
  mesh.material = new THREE.MeshBasicMaterial({ color: 0x07182e, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false });
  const beam = root.getObjectByName('Cône001') || root.getObjectByName('Cône.001');
  if (beam) beam.material = new THREE.MeshBasicMaterial({ color: 0x6fe3ff, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const box = new THREE.Box3().setFromObject(mesh);
  const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const thinX = size.x < size.z;                       // axe de la normale
  const W = thinX ? size.z : size.x, H = size.y;
  const cam0 = new THREE.Vector3(...VIEWS[2].position);
  const n = thinX ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
  if (n.dot(cam0.clone().sub(c)) < 0) n.negate();      // face tournée vers le bureau 3
  const x = new THREE.Vector3(0, 1, 0).cross(n).normalize(), y = n.clone().cross(x);

  const el = document.createElement('div');
  el.className = 'holo';
  el.style.width = IFW + 'px';
  el.style.height = Math.round(IFW * H / W) + 'px';
  el.innerHTML = `<iframe src="${HOLO_SRC}" title="Halo"></iframe><div class="crt"></div><div class="badge">▶ Cliquer pour ouvrir</div>`;
  const obj = new CSS3DObject(el);
  obj.position.copy(c).addScaledVector(n, 0.02);
  obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, n));
  obj.scale.setScalar(W / IFW);
  cssScene.add(obj);

  // pose « plein écran » : l'écran remplit le cadre 16:9
  const hfov = VIEWS[2].hfov;
  const Wv = Math.max(W, H * REF_ASPECT) * 1.03;
  const d = Wv / 2 / Math.tan(hfov / 2);
  const f = n.clone().negate();
  holo = { mesh, el, box: box.clone().expandByScalar(0.5), full: {
    position: c.clone().addScaledVector(n, d).toArray(),
    yaw: Math.atan2(-f.x, -f.z), pitch: 0, roll: 0, hfov } };
}

function setupMacbookScreen(root) {
  const macbook = root.getObjectByName('Cube013') || root.getObjectByName('Cube.013');
  if (!macbook) {
    console.warn('MacBook introuvable dans ordinateurs.glb');
    return;
  }

  let screenMesh = null;
  macbook.traverse((object) => {
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    if (object.isMesh && materials.some((material) => material && material.name === 'ECRAN')) {
      screenMesh = object;
    }
  });
  if (!screenMesh) {
    console.warn('Surface de l’écran du MacBook introuvable');
    return;
  }

  const geometry = screenMesh.geometry.clone();
  const positions = geometry.attributes.position;
  let minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < positions.count; i++) {
    minY = Math.min(minY, positions.getY(i));
    maxY = Math.max(maxY, positions.getY(i));
    minZ = Math.min(minZ, positions.getZ(i));
    maxZ = Math.max(maxZ, positions.getZ(i));
  }
  // Remplace les UV d’atlas du GLB par des coordonnées couvrant tout l’écran.
  const uv = new Float32Array(positions.count * 2);
  for (let i = 0; i < positions.count; i++) {
    uv[i * 2] = (maxZ - positions.getZ(i)) / (maxZ - minZ);
    uv[i * 2 + 1] = (positions.getY(i) - minY) / (maxY - minY);
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  screenMesh.geometry = geometry;

  const preview = createScreen2026({ onDestroy: openGame });
  screenMesh.material = new THREE.MeshBasicMaterial({
    map: preview.texture,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  macbookScreen = { mesh: screenMesh, preview, animateUntil: 0 };
}

function hitMacbookScreen(event) {
  if (!macbookScreen || tr || full || index !== 1) return null;
  ndc.set((event.clientX / innerWidth) * 2 - 1, -(event.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  return raycaster.intersectObject(macbookScreen.mesh, true)[0] || null;
}

// ---------- Casse-briques : « détruire le site » ----------
function openGame() {
  if (document.getElementById('game-overlay')) return;
  if (macbookScreen) {   // capture de l'écran 2026 : le jeu en fait ses briques
    const now = performance.now() / 1000;
    macbookScreen.preview.update(now);
    try { window.siteSnapshot = macbookScreen.preview.canvas.toDataURL('image/png'); }
    catch (e) { console.warn('Capture impossible :', e); }
  }
  const o = document.createElement('div');
  o.id = 'game-overlay';
  o.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#000';
  const f = document.createElement('iframe');
  f.src = 'casse-briques/index.html';
  f.style.cssText = 'width:100%;height:100%;border:0';
  const q = document.createElement('button');
  q.textContent = '✕ Quitter';
  q.style.cssText = 'position:absolute;top:16px;right:16px;z-index:1;padding:8px 16px;border-radius:99px;border:1px solid #fff8;background:#0008;color:#fff;cursor:pointer';
  o.append(f, q);
  document.body.appendChild(o);
  f.addEventListener('load', () => f.contentWindow.focus());

  const close = () => { o.remove(); removeEventListener('message', onMsg); };
  const onMsg = (e) => {
    if (e.source === f.contentWindow && e.data?.type === 'breakout-win') {
      close();
      // site détruit : l'écran du MacBook devient noir
      if (macbookScreen) macbookScreen.mesh.material = new THREE.MeshBasicMaterial({ color: 0x000000 });
    }
  };
  q.onclick = close;
  addEventListener('message', onMsg);
}

function setHover(v) {
  if (v === hovering || !holo) return;
  hovering = v;
  holo.el.classList.toggle('hover', v);
  renderer.domElement.classList.toggle('pointer', v);
}
function hit(e) {
  if (!holo || tr || full || index !== 2) return false;
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  return raycaster.intersectObject(holo.mesh, true).length > 0;
}
renderer.domElement.addEventListener('pointermove', (event) => {
  if (index === 1) {
    setHover(false);
    renderer.domElement.classList.toggle('pointer', !!hitMacbookScreen(event));
  } else {
    setHover(hit(event));
  }
});
renderer.domElement.addEventListener('click', (event) => {
  const screenHit = hitMacbookScreen(event);
  if (screenHit && screenHit.uv) {
    const now = performance.now() / 1000;
    macbookScreen.preview.click(screenHit.uv.x, screenHit.uv.y, now);
    macbookScreen.preview.update(now);
    macbookScreen.animateUntil = now + 0.65;
    return;
  }
  if (hit(event)) enterFull();
});
function flyTo(b, ms, done) {
  const a = current;
  tr = { a, b, dyaw: wrap(b.yaw - a.yaw), duration: ms, start: performance.now(), done };
  lock(true);
}
function enterFull() {
  setHover(false);
  document.getElementById('dim').classList.add('on');
  document.body.classList.add('full');
  flyTo(holo.full, 1300, () => { full = true; holo.el.classList.add('live'); });
}
function exitFull() {
  if (!full || tr) return;
  full = false;
  holo.el.classList.remove('live');
  document.getElementById('dim').classList.remove('on');
  flyTo(viewPose(VIEWS[2]), 1300, () => document.body.classList.remove('full'));
}
document.getElementById('back').onclick = exitFull;
const lock = (b) => document.querySelectorAll('.arrow').forEach((x) => (x.disabled = b));

// ---------- Pose caméra ----------
function applyPose(p) {
  camera.position.set(...p.position);
  camera.rotation.set(p.pitch, p.yaw, p.roll);
  camera.fov = verticalFov(p.hfov, camera.aspect);
  camera.updateProjectionMatrix();
}

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h);
  composer.setSize(w, h);
  cssR.setSize(w, h);
  camera.aspect = w / h;
  applyPose(current);
}

// ---------- État / navigation ----------
let index = 0;
let current = viewPose(VIEWS[0]);
let tr = null;
let prev = current;

const label = document.getElementById('label');
const dots = document.getElementById('dots');
dots.innerHTML = VIEWS.map(() => '<i></i>').join('');
function updateUI() {
  label.querySelector('small').textContent = VIEWS[index].subtitle;
  label.querySelector('b').textContent = VIEWS[index].title;
  [...dots.children].forEach((d, i) => d.classList.toggle('on', i === index));
}

function go(dir) {            // dir > 0 : droite, dir < 0 : gauche
  if (tr || full) return;
  const to = (index + (dir > 0 ? 1 : VIEWS.length - 1)) % VIEWS.length;
  tr = makeTransition(index, to, dir, DURATION);
  tr.start = performance.now();
  const target = to;
  tr.done = () => { index = target; updateUI(); };
  lock(true);
}
document.getElementById('next').onclick = () => go(1);
document.getElementById('prev').onclick = () => go(-1);
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') exitFull();
  if (e.key === 'ArrowRight') go(1);
  if (e.key === 'ArrowLeft') go(-1);
});
addEventListener('resize', resize);

// ---------- Boucle ----------
function frame(now) {
  requestAnimationFrame(frame);
  if (macbookScreen && now / 1000 < macbookScreen.animateUntil) {
    macbookScreen.preview.update(now / 1000);
  }
  if (tr) {
    const t = (now - tr.start) / tr.duration;
    current = poseAt(tr, t);
    if (t >= 1) {
      current = { ...tr.b, position: [...tr.b.position] };
      const done = tr.done;
      tr = null;
      done && done();
      lock(full);
    }
  }
  applyPose(current);

  // vitesse angulaire -> vecteur de flou en espace écran
  const dYaw = current.yaw - prev.yaw;
  const dPitch = current.pitch - prev.pitch;
  const vf = THREE.MathUtils.degToRad(camera.fov);
  const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
  const sx = (-dYaw / hf) * BLUR_GAIN * 8;     // yaw positif = la scène défile vers la droite
  const sy = (dPitch / vf) * BLUR_GAIN * 8;
  blurPass.uniforms.uDir.value.set(sx, sy);
  prev = current;

  // flou CSS + visibilité de l'écran holographique
  cssR.domElement.style.setProperty('--flou', Math.min(10, Math.hypot(sx, sy) * innerWidth * 0.12).toFixed(1) + 'px');
  if (holo) {
    camera.updateMatrixWorld();
    const fr = new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    cssR.domElement.classList.toggle('cache', !fr.intersectsBox(holo.box));
    cssR.render(cssScene, camera);
  }
  composer.render();
}

updateUI();
resize();
requestAnimationFrame(frame);
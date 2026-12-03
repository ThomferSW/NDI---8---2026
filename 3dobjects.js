import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const viewer = document.querySelector("#model-viewer");
const status = document.querySelector("#model-status");
const scene = new THREE.Scene();
scene.background = new THREE.Color("#f2f2f2");

const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 100);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.domElement.tabIndex = 0;
renderer.domElement.setAttribute("aria-label", "Modèle 3D du PC 2006. Flèches gauche et droite pour tourner, haut et bas pour zoomer.");
viewer.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight("#ffffff", "#777777", 2));
const keyLight = new THREE.DirectionalLight("#ffffff", 2.5);
keyLight.position.set(-4, 8, 6);
keyLight.castShadow = true;
scene.add(keyLight);

const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshStandardMaterial({ color: "#e5e5e5", roughness: 0.85 })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.02;
floor.receiveShadow = true;
scene.add(floor);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enablePan = false;
controls.zoomSpeed = 1.8;
let model = null;
let modelRadius = 0;
let initialRotationY = 0;
const maxKeyboardRotation = THREE.MathUtils.degToRad(35);

function getFramingDistance() {
    const verticalHalfFov = THREE.MathUtils.degToRad(camera.fov) / 2;
    const horizontalHalfFov = Math.atan(Math.tan(verticalHalfFov) * camera.aspect);
    return modelRadius / Math.sin(Math.min(verticalHalfFov, horizontalHalfFov));
}

function updateZoomLimits() {
    const framingDistance = getFramingDistance();
    controls.minDistance = framingDistance * 0.2;
    controls.maxDistance = framingDistance * 4;
}

function zoomViewer(factor) {
    const offset = camera.position.clone().sub(controls.target);
    const distance = THREE.MathUtils.clamp(
        offset.length() * factor,
        controls.minDistance,
        controls.maxDistance
    );
    camera.position.copy(controls.target).add(offset.setLength(distance));
    controls.update();
}

renderer.domElement.addEventListener("keydown", (event) => {
    if (!model) return;
    const step = 0.12;
    if (event.key === "ArrowLeft") {
        model.rotation.y = Math.max(initialRotationY - maxKeyboardRotation, model.rotation.y - step);
    } else if (event.key === "ArrowRight") {
        model.rotation.y = Math.min(initialRotationY + maxKeyboardRotation, model.rotation.y + step);
    } else if (event.key === "ArrowUp") {
        zoomViewer(0.8);
    } else if (event.key === "ArrowDown") {
        zoomViewer(1.25);
    }
    else return;
    event.preventDefault();
});

function resizeViewer() {
    const width = viewer.clientWidth;
    const height = viewer.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    if (modelRadius) {
        updateZoomLimits();
        const offset = camera.position.clone().sub(controls.target);
        if (offset.length() < controls.minDistance) {
            camera.position.copy(controls.target).add(offset.setLength(controls.minDistance));
        }
        controls.update();
    }
}
window.addEventListener("resize", resizeViewer);
resizeViewer();

const loader = new GLTFLoader();
const modelFile = "./pc2006.glb";
loader.load(
    modelFile,
    (gltf) => {
        model = gltf.scene;
        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        modelRadius = size.length() / 2;
        model.position.set(-center.x, -bounds.min.y, -center.z);
        model.traverse((object) => {
            if (object.isMesh) {
                object.castShadow = true;
                object.receiveShadow = true;
            }
        });
        scene.add(model);

        const targetY = size.y / 2;
        controls.target.set(0, targetY, 0);
        updateZoomLimits();
        const distance = getFramingDistance() * 1.3;
        const viewDirection = new THREE.Vector3(0.55, 0.38, 0.75).normalize();
        camera.position.copy(controls.target).addScaledVector(viewDirection, distance);
        initialRotationY = model.rotation.y;
        controls.update();
        status.textContent = "Model 3D chargé.";
    },
    undefined,
    (error) => {
        console.error(`Impossible de charger ${modelFile}.`, error);
        status.textContent = "PC 2006 n’a pas pu être chargé. Vérifiez le fichier pc2006.glb.";
    }
);

function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
}
animate();

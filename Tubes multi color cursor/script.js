let scene, camera, renderer, composer, bloomPass;
let mouseHistory = [];
const maxPoints = 35; // How long will the trail or tube be?
let tubeMesh = null;

// Initially 3 different colors for the default multicolor array
let currentColors = ['#ff007f', '#7f00ff', '#00f0ff']; 
let currentTexture = null;

let mouse3D = new THREE.Vector3(0, 0, 0);

function init() {
    const container = document.getElementById("canvas-container");

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 50;

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const renderScene = new THREE.RenderPass(scene, camera);
    bloomPass = new THREE.UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 2.5, 0.6, 0.1);
    
    composer = new THREE.EffectComposer(renderer);
    composer.addPass(renderScene);
    composer.addPass(bloomPass);

    // Initially 3 different colors for the default multicolor array
    updateGradientTexture(currentColors);

    for (let i = 0; i < maxPoints; i++) {
        mouseHistory.push(new THREE.Vector3(0, 0, 0));
    }

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('resize', onWindowResize);

    // Clicking will generate 3 new random colors and update the multicolor set
    document.body.addEventListener('click', () => {
        const colors = randomColors(3); // Generate 3 new random colors
        currentColors = colors;
        
        // Update the gradient texture with the new colors
        updateGradientTexture(currentColors);
        
        // Randomize the bloom effect
        bloomPass.strength = Math.random() * 1.5 + 2.0; 
    });
}

// 🎨 Length-wise multicolor texture creation function (Canvas Gradient)
function updateGradientTexture(colorsArray) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 1;
    const ctx = canvas.getContext('2d');
    
    // Creating a linear gradient from left to right
    const gradient = ctx.createLinearGradient(0, 0, 256, 0);
    colorsArray.forEach((color, index) => {
        gradient.addColorStop(index / (colorsArray.length - 1), color);
    });
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 1);
    
    // Convert the created gradient to a Three.js texture
    currentTexture = new THREE.CanvasTexture(canvas);
}

function randomColors(count) {
    return new Array(count).fill(0).map(() => {
        return (
            "#" + 
            Math.floor(Math.random() * 16777215)
                .toString(16)
                .padStart(6, "0")
        );
    });
}

function onMouseMove(event) {
    let vec = new THREE.Vector3();
    let pos = new THREE.Vector3();
    
    vec.set(
        (event.clientX / window.innerWidth) * 2 - 1,
        -(event.clientY / window.innerHeight) * 2 + 1,
        0.5
    );
    
    vec.unproject(camera);
    vec.sub(camera.position).normalize();
    let distance = -camera.position.z / vec.z;
    pos.copy(camera.position).add(vec.multiplyScalar(distance));
    
    mouse3D.copy(pos);
}

function updateTube() {
    if (tubeMesh) scene.remove(tubeMesh);

    mouseHistory.shift();
    mouseHistory.push(mouse3D.clone());

    const curve = new THREE.CatmullRomCurve3(mouseHistory);
    
    // Tube geometry (curve, segments, radius, radial segments)
    const geometry = new THREE.TubeGeometry(curve, 40, 0.9, 12, false);
    
    // Instead of color, use the map (texture) we created
    const material = new THREE.MeshBasicMaterial({
        map: currentTexture,
        side: THREE.DoubleSide
    });

    tubeMesh = new THREE.Mesh(geometry, material);
    scene.add(tubeMesh);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    requestAnimationFrame(animate);
    updateTube();
    composer.render();
}

init();
animate();
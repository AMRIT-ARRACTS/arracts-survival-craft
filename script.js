// Setup Three.js scene
const scene = new THREE.Scene();

// Camera setup for "video type animation" moving forward
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.z = 50;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x0a1a0f, 1); // Dark nature green background
document.getElementById('canvas-container').appendChild(renderer.domElement);

// Add fog to create depth and a cinematic feel
scene.fog = new THREE.FogExp2(0x0a1a0f, 0.015);

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
directionalLight.position.set(1, 1, 1);
scene.add(directionalLight);

const pointLight = new THREE.PointLight(0x4CAF50, 2, 100);
pointLight.position.set(0, 0, 20);
scene.add(pointLight);

// Create abstract "nature" particles (leaves/fireflies)
const particleCount = 2000;
const geometry = new THREE.BufferGeometry();
const positions = [];
const velocities = [];
const colors = [];

const colorPalette = [
    new THREE.Color(0x4CAF50), // Green
    new THREE.Color(0x8BC34A), // Light Green
    new THREE.Color(0xCDEB8B), // Pale Green
    new THREE.Color(0xFFC107)  // Amber/Firefly
];

for (let i = 0; i < particleCount; i++) {
    // Random positions spread out in a tunnel-like fashion
    const x = (Math.random() - 0.5) * 100;
    const y = (Math.random() - 0.5) * 100;
    const z = (Math.random() - 0.5) * 200;

    positions.push(x, y, z);

    // Random velocities for floating effect
    velocities.push(
        (Math.random() - 0.5) * 0.05,
        (Math.random() - 0.5) * 0.05,
        Math.random() * 0.2 + 0.1 // Moving towards camera
    );

    // Assign random color from palette
    const color = colorPalette[Math.floor(Math.random() * colorPalette.length)];
    colors.push(color.r, color.g, color.b);
}

geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

// Create a custom texture for particles (soft circle)
const canvas = document.createElement('canvas');
canvas.width = 16;
canvas.height = 16;
const context = canvas.getContext('2d');
const gradient = context.createRadialGradient(8, 8, 0, 8, 8, 8);
gradient.addColorStop(0, 'rgba(255,255,255,1)');
gradient.addColorStop(1, 'rgba(255,255,255,0)');
context.fillStyle = gradient;
context.fillRect(0, 0, 16, 16);
const texture = new THREE.CanvasTexture(canvas);

const material = new THREE.PointsMaterial({
    size: 0.8,
    vertexColors: true,
    map: texture,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
});

const particles = new THREE.Points(geometry, material);
scene.add(particles);

// Mouse interaction for parallax effect
let mouseX = 0;
let mouseY = 0;
let targetX = 0;
let targetY = 0;

const windowHalfX = window.innerWidth / 2;
const windowHalfY = window.innerHeight / 2;

document.addEventListener('mousemove', (event) => {
    mouseX = (event.clientX - windowHalfX) * 0.05;
    mouseY = (event.clientY - windowHalfY) * 0.05;
});

// Animation loop
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();
    const time = clock.getElapsedTime();

    // Smooth camera movement based on mouse
    targetX = mouseX * 0.1;
    targetY = mouseY * 0.1;

    camera.position.x += (targetX - camera.position.x) * 0.05;
    camera.position.y += (-targetY - camera.position.y) * 0.05;

    // Slight continuous forward movement to simulate flying through
    // camera.position.z -= 0.1;

    // Instead of moving camera endlessly, let's move particles towards camera
    const positions = particles.geometry.attributes.position.array;

    for(let i = 0; i < particleCount; i++) {
        const i3 = i * 3;

        // Add swirling motion
        positions[i3] += Math.sin(time * 0.5 + positions[i3+1]) * 0.05 + velocities[i3]; // x
        positions[i3+1] += Math.cos(time * 0.5 + positions[i3]) * 0.05 + velocities[i3+1]; // y
        positions[i3+2] += velocities[i3+2]; // z

        // Reset particle if it passes camera
        if(positions[i3+2] > 60) {
            positions[i3+2] = -140;
            positions[i3] = (Math.random() - 0.5) * 100;
            positions[i3+1] = (Math.random() - 0.5) * 100;
        }
    }

    particles.geometry.attributes.position.needsUpdate = true;

    // Slowly rotate entire particle system
    particles.rotation.z = time * 0.05;

    // Pulse the point light
    pointLight.intensity = 2 + Math.sin(time * 2) * 1;

    renderer.render(scene, camera);
}

// Handle window resize
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Start animation
animate();

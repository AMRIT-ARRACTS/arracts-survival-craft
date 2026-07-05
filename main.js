// Scene Setup
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb); // Sky blue
scene.fog = new THREE.Fog(0x87ceeb, 10, 50);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
dirLight.position.set(-10, 20, 10);
dirLight.castShadow = true;
scene.add(dirLight);

// Ground
const groundGeometry = new THREE.PlaneGeometry(100, 1000);
const groundMaterial = new THREE.MeshLambertMaterial({ color: 0x228B22 }); // Forest green
const ground = new THREE.Mesh(groundGeometry, groundMaterial);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Constants
const LANE_WIDTH = 2;
const LANES = [-LANE_WIDTH, 0, LANE_WIDTH]; // Left, Center, Right
const PLAYER_SPEED = 0.2; // Forward speed (simulated by moving obstacles backwards)

// Player
const playerGeometry = new THREE.BoxGeometry(1, 1, 1);
const playerMaterial = new THREE.MeshLambertMaterial({ color: 0xff0000 }); // Red
const player = new THREE.Mesh(playerGeometry, playerMaterial);
player.castShadow = true;
scene.add(player);

// Player State
let currentLane = 1; // Start in center lane
let isJumping = false;
let jumpVelocity = 0;
const gravity = -0.01;
const jumpPower = 0.25;

player.position.set(LANES[currentLane], 0.5, 5); // Start at z=5
camera.position.set(0, 3, 10);
camera.lookAt(0, 0, 0);

// Game State
let gameActive = true;
let score = 0;
let speedMultiplier = 1;
let obstacles = [];
let coins = [];

// UI Elements
const scoreElement = document.getElementById('score');
const gameOverElement = document.getElementById('game-over');
const finalScoreElement = document.getElementById('final-score');
const restartBtn = document.getElementById('restart-btn');

restartBtn.addEventListener('click', resetGame);

// Controls
window.addEventListener('keydown', (e) => {
    if (!gameActive) return;

    if (e.key === 'ArrowLeft' || e.key === 'a') {
        if (currentLane > 0) currentLane--;
    } else if (e.key === 'ArrowRight' || e.key === 'd') {
        if (currentLane < 2) currentLane++;
    } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === ' ') {
        if (!isJumping) {
            isJumping = true;
            jumpVelocity = jumpPower;
        }
    }
});

// Touch controls for mobile
let touchStartX = 0;
let touchStartY = 0;
window.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
});
window.addEventListener('touchend', (e) => {
    if (!gameActive) return;
    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;

    const dx = touchEndX - touchStartX;
    const dy = touchEndY - touchStartY;

    if (Math.abs(dx) > Math.abs(dy)) {
        // Horizontal swipe
        if (dx > 30 && currentLane < 2) currentLane++;
        else if (dx < -30 && currentLane > 0) currentLane--;
    } else {
        // Vertical swipe
        if (dy < -30 && !isJumping) {
            isJumping = true;
            jumpVelocity = jumpPower;
        }
    }
});

// Shared Geometries and Materials for optimization
const obstacleGeometry = new THREE.BoxGeometry(1, 1, 1);
const obstacleMaterial = new THREE.MeshLambertMaterial({ color: 0x8B4513 }); // Saddle brown

const coinGeometry = new THREE.CylinderGeometry(0.3, 0.3, 0.1, 16);
const coinMaterial = new THREE.MeshLambertMaterial({ color: 0xFFD700 }); // Gold

// Obstacle Spawning
function spawnObstacle() {
    if (!gameActive) return;

    const obstacle = new THREE.Mesh(obstacleGeometry, obstacleMaterial);

    const laneIndex = Math.floor(Math.random() * 3);
    obstacle.position.set(LANES[laneIndex], 0.5, -40); // Spawn far ahead
    obstacle.castShadow = true;

    scene.add(obstacle);
    obstacles.push(obstacle);
}

// Coin Spawning
function spawnCoin() {
    if (!gameActive) return;

    const coin = new THREE.Mesh(coinGeometry, coinMaterial);
    coin.rotation.x = Math.PI / 2;

    const laneIndex = Math.floor(Math.random() * 3);
    // Sometimes put coin in the air
    const yPos = Math.random() > 0.5 ? 2 : 0.5;
    coin.position.set(LANES[laneIndex], yPos, -40);

    scene.add(coin);
    coins.push(coin);
}

setInterval(spawnObstacle, 1500);
setInterval(spawnCoin, 1000);

// Collision Detection (simple AABB)
function checkCollisions() {
    const playerBox = new THREE.Box3().setFromObject(player);
    // Make player hitbox slightly smaller to be forgiving
    playerBox.expandByScalar(-0.1);

    for (let i = 0; i < obstacles.length; i++) {
        const obsBox = new THREE.Box3().setFromObject(obstacles[i]);
        if (playerBox.intersectsBox(obsBox)) {
            gameOver();
            return;
        }
    }

    for (let i = coins.length - 1; i >= 0; i--) {
        const coinBox = new THREE.Box3().setFromObject(coins[i]);
        if (playerBox.intersectsBox(coinBox)) {
            // Collect coin
            scene.remove(coins[i]);
            coins.splice(i, 1);
            score += 50;
            scoreElement.textContent = `Score: ${Math.floor(score)}`;
        }
    }
}

function gameOver() {
    gameActive = false;
    gameOverElement.style.display = 'block';
    finalScoreElement.textContent = Math.floor(score);
}

function resetGame() {
    // Clear obstacles and coins
    obstacles.forEach(obs => scene.remove(obs));
    coins.forEach(coin => scene.remove(coin));
    obstacles = [];
    coins = [];

    // Reset player
    currentLane = 1;
    player.position.set(LANES[currentLane], 0.5, 5);
    isJumping = false;
    jumpVelocity = 0;

    // Reset game state
    score = 0;
    speedMultiplier = 1;
    scoreElement.textContent = 'Score: 0';
    gameOverElement.style.display = 'none';
    gameActive = true;
}

// Animation Loop
function animate() {
    requestAnimationFrame(animate);

    if (gameActive) {
        // Player Lane Movement (smooth transition)
        const targetX = LANES[currentLane];
        player.position.x += (targetX - player.position.x) * 0.1;

        // Player Jump
        if (isJumping) {
            player.position.y += jumpVelocity;
            jumpVelocity += gravity;

            if (player.position.y <= 0.5) {
                player.position.y = 0.5;
                isJumping = false;
                jumpVelocity = 0;
            }
        }

        // Move Obstacles
        const currentSpeed = PLAYER_SPEED * speedMultiplier;
        for (let i = obstacles.length - 1; i >= 0; i--) {
            obstacles[i].position.z += currentSpeed;
            if (obstacles[i].position.z > 10) {
                scene.remove(obstacles[i]);
                obstacles.splice(i, 1);
            }
        }

        // Move Coins
        for (let i = coins.length - 1; i >= 0; i--) {
            coins[i].position.z += currentSpeed;
            coins[i].rotation.y += 0.05; // Spin coin
            if (coins[i].position.z > 10) {
                scene.remove(coins[i]);
                coins.splice(i, 1);
            }
        }

        // Update Score and Difficulty
        score += 0.1 * speedMultiplier;
        scoreElement.textContent = `Score: ${Math.floor(score)}`;
        speedMultiplier += 0.0001; // Gradually increase speed

        checkCollisions();
    }

    // Move camera to follow player (if needed, currently static relative to player Z)
    // camera.position.x = player.position.x * 0.5; // Slight camera pan

    renderer.render(scene, camera);
}

// Window Resize Handling
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();

const socket = io();

const canvas = document.getElementById('gravity-canvas');
const ctx = canvas.getContext('2d');
const energyFill = document.getElementById('energy-fill');
const energyLabel = document.getElementById('energy-label');
const body = document.body;
const leaderboardUl = document.getElementById('leaderboard-ul');
const qrImg = document.getElementById('qr-img');
const joinUrlStr = document.getElementById('join-url');
const antigravityAlert = document.getElementById('antigravity-alert');

let width, height;
function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
}
window.addEventListener('resize', resize);
resize();

// Particle System
const particles = [];
const NUM_PARTICLES = 300;
let isAntigravity = false;
let globalEnergy = 0;

class Particle {
    constructor() {
        this.reset();
        this.y = Math.random() * height; // initial scatter
    }
    
    reset() {
        this.x = Math.random() * width;
        this.y = height + Math.random() * 50;
        this.size = Math.random() * 3 + 1;
        this.vx = (Math.random() - 0.5) * 2;
        this.vy = -Math.random() * 2 - 1; // initial upward velocity
        this.color = Math.random() > 0.5 ? '#7b2cbf' : '#00f5d4';
        this.baseColor = this.color;
        this.life = Math.random();
    }

    update() {
        // Physics
        let gravity = isAntigravity ? -0.2 : 0.05; // Normally particles fall slightly, or go up in antigravity
        
        // Add random drift based on energy
        const drift = (Math.random() - 0.5) * (globalEnergy / 20);
        this.vx += drift;
        this.vx *= 0.98; // Friction
        
        this.vy += gravity;
        
        if (!isAntigravity && this.vy > 5) this.vy = 5; // terminal velocity going down
        
        this.x += this.vx;
        this.y += this.vy;

        // Bounce off walls horizontally
        if (this.x < 0 || this.x > width) this.vx *= -1;

        // Reset if it goes too far down (normal mode) or too far up (antigravity mode)
        if (!isAntigravity && this.y > height + 50) {
            this.reset();
        } else if (isAntigravity && this.y < -50) {
            this.y = height + 50;
            this.vy = -Math.random() * 10 - 5; // shoot up fast
            this.vx = (Math.random() - 0.5) * 5;
            this.color = '#ffffff'; // Flash white during jump
        }
        
        // Return color to base slowly
        if (this.color === '#ffffff') {
            setTimeout(() => this.color = this.baseColor, 200);
        }
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        
        // Add glow
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        
        ctx.fill();
        ctx.shadowBlur = 0; // reset
    }
    
    pulse(power) {
        // A jump occurred! Give particles an upward boost
        const distToFloor = height - this.y;
        if (distToFloor < 300) { // Only affect particles near the bottom
            this.vy -= (power * 0.5) + (Math.random() * 5);
            this.color = '#ffffff';
        }
    }
}

// Initialize particles
for (let i = 0; i < NUM_PARTICLES; i++) {
    particles.push(new Particle());
}

// Render loop
function animate() {
    // Clear screen with a slight fade for trails
    ctx.fillStyle = 'rgba(10, 10, 20, 0.3)';
    ctx.fillRect(0, 0, width, height);

    particles.forEach(p => {
        p.update();
        p.draw();
    });

    requestAnimationFrame(animate);
}

animate();

// --- SOCKET EVENTS --- //

socket.on('init', (data) => {
    if (data.qrCodeUrl) {
        qrImg.src = data.qrCodeUrl;
        joinUrlStr.innerText = data.joinUrl;
    }
});

socket.on('state_update', (data) => {
    globalEnergy = window.parseFloat(data.energy).toFixed(1);
    
    // Update Energy UI
    energyFill.style.width = `${data.energy}%`;
    energyLabel.innerText = `${Math.floor(data.energy)}%`;

    // Antigravity Moment Trigger logic
    if (data.energy >= 100 && !isAntigravity) {
        triggerAntigravity();
    } else if (data.energy < 80 && isAntigravity) {
        stopAntigravity();
    }

    // Update Leaderboard
    leaderboardUl.innerHTML = '';
    if (data.leaderBoard.length === 0) {
        leaderboardUl.innerHTML = '<li>Waiting for jumps...</li>';
    } else {
        data.leaderBoard.forEach((player, index) => {
            const li = document.createElement('li');
            li.innerHTML = `<span>#${index+1} P-${player.id}</span> <span>${player.height}</span>`;
            leaderboardUl.appendChild(li);
        });
    }
});

socket.on('pulse', (data) => {
    // A jump event occurred from someone
    particles.forEach(p => p.pulse(data.power));
});

// Effects
function triggerAntigravity() {
    isAntigravity = true;
    body.classList.add('antigravity-active');
    antigravityAlert.style.display = 'block';
    console.log("ANTIGRAVITY TRIGGERED!");
    // Push everything up dynamically
    particles.forEach(p => {
        p.vy = -15 - Math.random() * 10;
        p.color = '#ffffff';
    });
}

function stopAntigravity() {
    isAntigravity = false;
    body.classList.remove('antigravity-active');
    antigravityAlert.style.display = 'none';
}

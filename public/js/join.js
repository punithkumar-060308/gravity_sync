const socket = io();

const energyFill = document.getElementById('energy-fill');
const energyLabel = document.getElementById('energy-label');
const jumpCircle = document.getElementById('jump-circle');
const jumpHeightVal = document.getElementById('jump-height-val');
const jumpButton = document.getElementById('jump-button');
const debugLog = document.getElementById('debug-log');

let userBestJump = 0;
let isSensorEnabled = false;

// We calculate jump height by looking at acceleration spikes
let lastAccl = 0;
let lastJumpTime = 0;
const DEBOUNCE_MS = 600; // minimum time between jump detections
const JUMP_THRESHOLD = 15; // tuning parameter for "good jump"

socket.on('connect', () => {
    debugLog.innerText = `Connected! Waiting for motion...`;
});

socket.on('state_update', (data) => {
    // Sync the crowd energy
    energyFill.style.width = `${data.energy}%`;
    energyLabel.innerText = `${Math.floor(data.energy)}%`;
});

function handleMotion(event) {
    if (!event.accelerationIncludingGravity) return;
    
    // We roughly use the magnitude of acceleration
    const acc = event.accelerationIncludingGravity;
    const magnitude = Math.sqrt(acc.x*acc.x + acc.y*acc.y + acc.z*acc.z);
    
    debugLog.innerText = `Acc Mag: ${magnitude.toFixed(2)}`;

    const now = Date.now();
    
    // If the magnitude spikes significantly above gravity (~9.8 m/s^2)
    if (magnitude > JUMP_THRESHOLD && (now - lastJumpTime > DEBOUNCE_MS)) {
        // Calculated proxy score for jump
        const jumpScore = Math.floor(magnitude * 2.5);
        
        lastJumpTime = now;
        lastAccl = magnitude;
        
        triggerJumpVisual(jumpScore);
        
        // Emit to server
        socket.emit('jump_event', { height: jumpScore });
        
        if (jumpScore > userBestJump) {
            userBestJump = jumpScore;
        }
    }
}

// Request permission (Required for iOS 13+)
jumpButton.addEventListener('click', () => {
    if (typeof DeviceMotionEvent.requestPermission === 'function') {
        DeviceMotionEvent.requestPermission()
            .then(permissionState => {
                if (permissionState === 'granted') {
                    window.addEventListener('devicemotion', handleMotion);
                    jumpButton.innerText = "TAP HERE TO SIMULATE JUMP";
                    isSensorEnabled = true;
                    // Provide a tap fallback just in case
                    jumpButton.onclick = simulateJump; 
                } else {
                    debugLog.innerText = "Permission denied.";
                    jumpButton.innerText = "TAP HERE TO SIMULATE JUMP";
                    jumpButton.onclick = simulateJump;
                }
            })
            .catch(console.error);
    } else {
        // Non-iOS 13+ devices
        window.addEventListener('devicemotion', handleMotion);
        jumpButton.innerText = "TAP HERE TO SIMULATE JUMP";
        isSensorEnabled = true;
        jumpButton.onclick = simulateJump;
    }
});

function simulateJump(e) {
    e.preventDefault();
    const mockPower = Math.floor(Math.random() * 20) + 10;
    triggerJumpVisual(mockPower);
    socket.emit('jump_event', { height: mockPower });
}

function triggerJumpVisual(score) {
    // Vibrate phone if supported
    if (navigator.vibrate) {
        navigator.vibrate(100);
    }

    jumpHeightVal.innerText = score;
    
    // Scale animation
    jumpCircle.style.transform = 'scale(1.3)';
    jumpCircle.style.borderColor = '#00f5d4';
    jumpCircle.style.boxShadow = '0 0 50px rgba(0, 245, 212, 0.8)';
    
    setTimeout(() => {
        jumpCircle.style.transform = 'scale(1)';
        jumpCircle.style.borderColor = '#7b2cbf';
        jumpCircle.style.boxShadow = '0 0 30px rgba(123, 44, 191, 0.4)';
    }, 200);
}

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const os = require('os');
const qrcode = require('qrcode');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Serve static files from 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.get('/', (req, res) => {
    res.redirect('/display');
});

app.get('/display', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'display.html'));
});

app.get('/join', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'join.html'));
});

// App State
let crowdEnergy = 0;
const ENERGY_DECAY_RATE = 0.5; // Energy decays over time
const MAX_ENERGY = 100;
let leaderBoard = new Map(); // socket.id -> { id, height }

// Helper function to get local IP
function getLocalIp() {
    const interfaces = os.networkInterfaces();
    for (const devName in interfaces) {
        const iface = interfaces[devName];
        for (let i = 0; i < iface.length; i++) {
            const alias = iface[i];
            if (alias.family === 'IPv4' && alias.address !== '127.0.0.1' && !alias.internal) {
                return alias.address;
            }
        }
    }
    return '127.0.0.1';
}

const localIp = getLocalIp();
const port = process.env.PORT || 3000;
let qrCodeDataUrl = '';

// Generate QR Code for Mobile Joining
qrcode.toDataURL(`http://${localIp}:${port}/join`, {
    color: {
        dark: '#ffffff',
        light: '#00000000'
    }
}, (err, url) => {
    if (!err) qrCodeDataUrl = url;
});

io.on('connection', (socket) => {
    console.log(`Client connected: ${socket.id}`);

    // Send initial config/state to the new client
    socket.emit('init', {
        id: socket.id,
        qrCodeUrl: qrCodeDataUrl,
        joinUrl: `http://${localIp}:${port}/join`
    });

    socket.on('jump_event', (data) => {
        // data should contain { height: Number }
        const jumpHeight = data.height || 0;
        
        // Add to crowd energy
        crowdEnergy += 2; // Arbitrary value, scale as needed for the crowd size
        if (crowdEnergy > MAX_ENERGY) crowdEnergy = MAX_ENERGY;

        // Update leaderboard
        const currentBest = leaderBoard.get(socket.id)?.height || 0;
        if (jumpHeight > currentBest) {
            leaderBoard.set(socket.id, {
                id: socket.id.substring(0, 4), // Simple short display ID
                height: jumpHeight
            });
        }

        // Broadcast a generic ripple event to visuals (no payload needed)
        io.emit('pulse', { x: Math.random(), y: 1.0, power: jumpHeight });
    });

    socket.on('disconnect', () => {
        console.log(`Client disconnected: ${socket.id}`);
        leaderBoard.delete(socket.id);
    });
});

// Broadcast energy and leaderboard state regularly
setInterval(() => {
    // Energy decay
    if (crowdEnergy > 0) {
        crowdEnergy -= ENERGY_DECAY_RATE;
    }
    if (crowdEnergy < 0) crowdEnergy = 0;

    // Get top 5 jumpers
    const topJumpers = Array.from(leaderBoard.values())
        .sort((a, b) => b.height - a.height)
        .slice(0, 5);

    io.emit('state_update', {
        energy: crowdEnergy,
        leaderBoard: topJumpers
    });
}, 100);

server.listen(port, () => {
    console.log(`GravitySync Event Server listening on port ${port}`);
    console.log(`Display Screen: http://localhost:${port}/display`);
    console.log(`Mobile Join URL: http://${localIp}:${port}/join`);
});

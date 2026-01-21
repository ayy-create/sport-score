const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http, {
    cors: {
        origin: "*", // This allows your GitHub Pages site to connect to Render
        methods: ["GET", "POST"]
    }
});

// 1. DATA STORAGE
// This object keeps track of all active games
const rooms = {}; 

// 2. UNIQUE CODE GENERATOR
// Generates a random 4-6 character string like "AX79"
function generateRoomCode() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    // --- OPTION 1: CREATE A MATCH ---
    socket.on('createGame', (gameType) => {
        const code = generateRoomCode();
        
        // Create the room in our data storage
        rooms[code] = {
            type: gameType,
            players: [socket.id],
            createdAt: Date.now()
        };

        socket.join(code);
        socket.emit('gameCreated', { roomCode: code, gameType: gameType });
        console.log(`New ${gameType} created with code: ${code}`);
    });

    // --- OPTION 2: JOIN A MATCH ---
    socket.on('joinGame', (code) => {
        const room = rooms[code.toUpperCase()];

        if (room) {
            socket.join(code);
            room.players.push(socket.id);
            
            // Tell the joiner they are in
            socket.emit('gameJoined', { roomCode: code, gameType: room.type });
            
            // Tell everyone in that room that a new player arrived
            io.to(code).emit('playerUpdate', `Player 2 joined! Match is ready.`);
            console.log(`User joined room: ${code}`);
        } else {
            socket.emit('errorMsg', 'Game code not found. Double check the spelling!');
        }
    });

    socket.on('disconnect', () => {
        console.log('User disconnected');
    });
});

// Start the server
const PORT = process.env.PORT || 3000;
http.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

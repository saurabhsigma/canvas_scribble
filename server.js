const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Word lists by difficulty
const wordLists = {
    easy: ['cat', 'dog', 'car', 'sun', 'moon', 'tree', 'house', 'book', 'ball', 'fish', 'bird', 'cake', 'apple', 'flower', 'star'],
    medium: ['elephant', 'butterfly', 'mountain', 'rainbow', 'bicycle', 'guitar', 'camera', 'sandwich', 'umbrella', 'treasure', 'dinosaur', 'volcano', 'castle', 'pyramid', 'rocket'],
    hard: ['astronaut', 'microscope', 'democracy', 'architecture', 'psychology', 'refrigerator', 'encyclopedia', 'helicopter', 'thunderstorm', 'equilibrium', 'metamorphosis', 'photography', 'constellation', 'ventriloquist', 'chrysanthemum']
};

// Store rooms and their data
const rooms = new Map();

// Room structure with game logic
class Room {
    constructor(id, name, adminId, adminName, rounds = 3, difficulty = 'medium') {
        this.id = id;
        this.name = name;
        this.admin = adminId;
        this.users = new Map();
        this.canvas = [];
        this.chat = [];
        
        // Game settings
        this.rounds = rounds;
        this.difficulty = difficulty;
        this.currentRound = 0;
        this.gameStarted = false;
        this.gameEnded = false;
        
        // Round state
        this.currentDrawer = null;
        this.currentWord = '';
        this.roundStartTime = null;
        this.roundDuration = 120000; // 120 seconds
        this.roundTimer = null;
        this.guessedUsers = new Set();
        this.roundScores = {};
        
        // Player queue
        this.playerQueue = [];
        this.currentPlayerIndex = 0;
        
        this.users.set(adminId, { 
            id: adminId, 
            name: adminName, 
            isAdmin: true,
            score: 0,
            hasGuessed: false
        });
    }
    
    addUser(userId, userName) {
        this.users.set(userId, {
            id: userId,
            name: userName,
            isAdmin: false,
            score: 0,
            hasGuessed: false
        });
        
        if (!this.gameStarted) {
            this.playerQueue.push(userId);
        }
    }
    
    removeUser(userId) {
        this.users.delete(userId);
        this.playerQueue = this.playerQueue.filter(id => id !== userId);
        
        if (this.currentDrawer === userId && this.gameStarted) {
            this.endRound();
        }
    }
    
    startGame() {
        if (this.users.size < 2) return false;
        
        this.gameStarted = true;
        this.currentRound = 1;
        this.playerQueue = Array.from(this.users.keys());
        this.currentPlayerIndex = 0;
        
        // Reset all user scores and states
        for (let user of this.users.values()) {
            user.score = 0;
            user.hasGuessed = false;
        }
        
        this.startRound();
        return true;
    }
    
    startRound() {
        if (this.currentRound > this.rounds) {
            this.endGame();
            return;
        }
        
        // Clear canvas and reset states
        this.canvas = [];
        this.guessedUsers.clear();
        this.roundScores = {};
        
        // Reset user states for new round
        for (let user of this.users.values()) {
            user.hasGuessed = false;
        }
        
        // Select drawer
        this.currentDrawer = this.playerQueue[this.currentPlayerIndex];
        this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.playerQueue.length;
        
        // Select random word
        const words = wordLists[this.difficulty];
        this.currentWord = words[Math.floor(Math.random() * words.length)];
        
        // Start timer
        this.roundStartTime = Date.now();
        this.roundTimer = setTimeout(() => {
            this.endRound();
        }, this.roundDuration);
    }
    
    endRound() {
        if (this.roundTimer) {
            clearTimeout(this.roundTimer);
            this.roundTimer = null;
        }
        
        this.currentRound++;
        
        setTimeout(() => {
            if (this.currentRound <= this.rounds) {
                this.startRound();
            } else {
                this.endGame();
            }
        }, 3000); // 3 second pause between rounds
    }
    
    endGame() {
        this.gameEnded = true;
        this.gameStarted = false;
        
        // Calculate final rankings
        const rankings = Array.from(this.users.values())
            .sort((a, b) => b.score - a.score)
            .map((user, index) => ({
                rank: index + 1,
                name: user.name,
                score: user.score
            }));
            
        return rankings;
    }
    
    checkGuess(userId, guess) {
        if (userId === this.currentDrawer || this.guessedUsers.has(userId)) {
            return false;
        }
        
        const isCorrect = guess.toLowerCase().trim() === this.currentWord.toLowerCase();
        
        if (isCorrect) {
            this.guessedUsers.add(userId);
            const user = this.users.get(userId);
            user.hasGuessed = true;
            
            // Award points based on position
            let points = 0;
            const position = this.guessedUsers.size;
            if (position === 1) points = 100;
            else if (position === 2) points = 50;
            else if (position === 3) points = 25;
            
            user.score += points;
            this.roundScores[userId] = points;
            
            // Award points to drawer
            const drawer = this.users.get(this.currentDrawer);
            if (drawer) {
                drawer.score += 10; // Drawer gets 10 points per correct guess
            }
            
            // Check if all players have guessed
            if (this.guessedUsers.size === this.users.size - 1) {
                this.endRound();
            }
            
            return { correct: true, points, position };
        }
        
        return { correct: false };
    }
    
    getGameState() {
        const timeLeft = this.roundStartTime ? 
            Math.max(0, this.roundDuration - (Date.now() - this.roundStartTime)) : 0;
            
        return {
            gameStarted: this.gameStarted,
            gameEnded: this.gameEnded,
            currentRound: this.currentRound,
            totalRounds: this.rounds,
            currentDrawer: this.currentDrawer,
            currentWord: this.currentWord,
            timeLeft: Math.ceil(timeLeft / 1000),
            users: Array.from(this.users.values()),
            guessedUsers: Array.from(this.guessedUsers)
        };
    }
}

io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    // Create room
    socket.on('create-room', (data) => {
        const { roomName, userName, rounds = 3, difficulty = 'medium' } = data;
        const roomId = generateRoomId();
        const room = new Room(roomId, roomName, socket.id, userName, rounds, difficulty);
        rooms.set(roomId, room);
        
        socket.join(roomId);
        socket.roomId = roomId;
        socket.userName = userName;
        
        socket.emit('room-created', { 
            roomId, 
            isAdmin: true,
            gameState: room.getGameState()
        });
        
        console.log(`Room ${roomId} created by ${userName} - ${rounds} rounds, ${difficulty} difficulty`);
    });

    // Join room
    socket.on('join-room', (data) => {
        const { roomId, userName } = data;
        const room = rooms.get(roomId);
        
        if (!room) {
            socket.emit('room-error', 'Room not found');
            return;
        }
        
        if (room.gameStarted) {
            socket.emit('room-error', 'Game already in progress');
            return;
        }
        
        socket.join(roomId);
        socket.roomId = roomId;
        socket.userName = userName;
        
        room.addUser(socket.id, userName);
        
        socket.emit('room-joined', { 
            roomId,
            isAdmin: false,
            gameState: room.getGameState(),
            canvasData: room.canvas,
            chatHistory: room.chat
        });
        
        socket.to(roomId).emit('user-joined', {
            gameState: room.getGameState()
        });
        
        console.log(`${userName} joined room ${roomId}`);
    });

    // Start game (admin only)
    socket.on('start-game', () => {
        const room = rooms.get(socket.roomId);
        if (room && room.admin === socket.id) {
            if (room.startGame()) {
                io.to(socket.roomId).emit('game-started', {
                    gameState: room.getGameState()
                });
                
                // Send word to drawer
                socket.to(room.currentDrawer).emit('drawing-word', {
                    word: room.currentWord
                });
            } else {
                socket.emit('room-error', 'Need at least 2 players to start');
            }
        }
    });

    // Handle drawing (only current drawer)
    socket.on('draw', (data) => {
        const room = rooms.get(socket.roomId);
        if (room && room.currentDrawer === socket.id) {
            room.canvas.push({
                ...data,
                userId: socket.id,
                timestamp: Date.now()
            });
            
            socket.to(socket.roomId).emit('draw', data);
        }
    });

    // Handle chat messages and guesses
    socket.on('chat-message', (data) => {
        const room = rooms.get(socket.roomId);
        if (!room) return;
        
        const message = {
            id: Date.now(),
            userId: socket.id,
            userName: socket.userName,
            message: data.message,
            timestamp: new Date().toLocaleTimeString(),
            isGuess: false,
            isCorrect: false
        };
        
        // Check if it's a guess during active game
        if (room.gameStarted && !room.gameEnded && socket.id !== room.currentDrawer) {
            const guessResult = room.checkGuess(socket.id, data.message);
            
            if (guessResult.correct) {
                message.isGuess = true;
                message.isCorrect = true;
                message.points = guessResult.points;
                message.message = `${socket.userName} guessed correctly! (+${guessResult.points} points)`;
                
                io.to(socket.roomId).emit('correct-guess', {
                    userId: socket.id,
                    userName: socket.userName,
                    points: guessResult.points,
                    position: guessResult.position,
                    gameState: room.getGameState()
                });
            } else {
                // Don't show incorrect guesses in chat, just as guesses
                message.isGuess = true;
                message.message = `${socket.userName}: ${data.message}`;
            }
        }
        
        room.chat.push(message);
        io.to(socket.roomId).emit('chat-message', message);
    });

    // Admin kick user
    socket.on('kick-user', (data) => {
        const room = rooms.get(socket.roomId);
        if (room && room.admin === socket.id && !room.gameStarted) {
            const { userId } = data;
            const kickedSocket = io.sockets.sockets.get(userId);
            
            if (kickedSocket) {
                room.removeUser(userId);
                kickedSocket.leave(socket.roomId);
                kickedSocket.emit('kicked');
                
                socket.to(socket.roomId).emit('user-left', {
                    gameState: room.getGameState()
                });
            }
        }
    });

    // Handle disconnect
    socket.on('disconnect', () => {
        if (socket.roomId) {
            const room = rooms.get(socket.roomId);
            if (room) {
                room.removeUser(socket.id);
                
                if (room.admin === socket.id) {
                    socket.to(socket.roomId).emit('room-closed');
                    rooms.delete(socket.roomId);
                    console.log(`Room ${socket.roomId} closed - admin left`);
                } else {
                    socket.to(socket.roomId).emit('user-left', {
                        gameState: room.getGameState()
                    });
                }
            }
        }
        console.log('User disconnected:', socket.id);
    });
});

function generateRoomId() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
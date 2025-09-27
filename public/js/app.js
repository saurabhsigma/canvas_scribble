// Socket.io connection
const socket = io();

// Global variables
let currentTool = 'draw';
let currentColor = '#000000';
let brushSize = 3;
let isDrawing = false;
let canvas, ctx;
let isAdmin = false;
let roomId = null;
let userName = null;
let gameState = null;
let timerInterval = null;
let isCurrentDrawer = false;

// DOM elements
const landingPage = document.getElementById('landing');
const canvasPage = document.getElementById('canvasPage');
const userNameInput = document.getElementById('userName');
const createRoomBtn = document.getElementById('createRoomBtn');
const joinRoomBtn = document.getElementById('joinRoomBtn');
const createRoomForm = document.getElementById('createRoomForm');
const joinRoomForm = document.getElementById('joinRoomForm');
const roomNameInput = document.getElementById('roomName');
const roomIdInput = document.getElementById('roomId');
const createRoomSubmit = document.getElementById('createRoomSubmit');
const joinRoomSubmit = document.getElementById('joinRoomSubmit');
const roundsSelect = document.getElementById('rounds');
const difficultySelect = document.getElementById('difficulty');

// Canvas page elements
const canvasElement = document.getElementById('canvas');
const drawBtn = document.getElementById('drawBtn');
const eraseBtn = document.getElementById('eraseBtn');
const clearBtn = document.getElementById('clearBtn');
const roomIdDisplay = document.getElementById('roomIdDisplay');
const userNameDisplay = document.getElementById('userNameDisplay');
const adminBadge = document.getElementById('adminBadge');
const scoreboard = document.getElementById('scoreboard');
const chatMessages = document.getElementById('chatMessages');
const chatInput = document.getElementById('chatInput');
const sendChatBtn = document.getElementById('sendChatBtn');

// Game UI elements
const gameStatus = document.getElementById('gameStatus');
const statusTitle = document.getElementById('statusTitle');
const statusMessage = document.getElementById('statusMessage');
const startGameBtn = document.getElementById('startGameBtn');
const roundDisplay = document.getElementById('roundDisplay');
const timer = document.getElementById('timer');
const currentWord = document.getElementById('currentWord');
const drawingWord = document.getElementById('drawingWord');
const wordToDraw = document.getElementById('wordToDraw');

// Color picker and brush size
const colorOptions = document.querySelectorAll('.color-option');
const brushSizeSlider = document.getElementById('brushSize');
const sizeDisplay = document.querySelector('.size-display');

// Modal elements
const errorModal = document.getElementById('errorModal');
const errorMessage = document.getElementById('errorMessage');
const errorOk = document.getElementById('errorOk');
const kickedModal = document.getElementById('kickedModal');
const kickedOk = document.getElementById('kickedOk');
const roundEndModal = document.getElementById('roundEndModal');
const roundEndTitle = document.getElementById('roundEndTitle');
const roundEndMessage = document.getElementById('roundEndMessage');
const revealedWord = document.getElementById('revealedWord');
const roundScores = document.getElementById('roundScores');
const roundEndOk = document.getElementById('roundEndOk');
const gameEndModal = document.getElementById('gameEndModal');
const finalRankings = document.getElementById('finalRankings');
const playAgainBtn = document.getElementById('playAgainBtn');
const leaveGameBtn = document.getElementById('leaveGameBtn');

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeEventListeners();
    initializeCanvas();
    initializeColorPicker();
    initializeBrushSize();
});

function initializeEventListeners() {
    // Landing page events
    createRoomBtn.addEventListener('click', showCreateRoomForm);
    joinRoomBtn.addEventListener('click', showJoinRoomForm);
    createRoomSubmit.addEventListener('click', createRoom);
    joinRoomSubmit.addEventListener('click', joinRoom);
    
    // Game control events
    startGameBtn.addEventListener('click', startGame);
    
    // Canvas page events
    drawBtn.addEventListener('click', () => setTool('draw'));
    eraseBtn.addEventListener('click', () => setTool('erase'));
    clearBtn.addEventListener('click', clearCanvas);
    
    // Chat events
    sendChatBtn.addEventListener('click', sendChatMessage);
    chatInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            sendChatMessage();
        }
    });
    
    // Modal events
    errorOk.addEventListener('click', closeErrorModal);
    kickedOk.addEventListener('click', () => {
        closeKickedModal();
        goToLanding();
    });
    roundEndOk.addEventListener('click', closeRoundEndModal);
    playAgainBtn.addEventListener('click', playAgain);
    leaveGameBtn.addEventListener('click', leaveGame);
    
    // Enter key handlers for forms
    userNameInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            if (createRoomForm.classList.contains('hidden') && joinRoomForm.classList.contains('hidden')) {
                createRoomBtn.click();
            }
        }
    });
    
    roomNameInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            createRoomSubmit.click();
        }
    });
    
    roomIdInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            joinRoomSubmit.click();
        }
    });
}

function initializeCanvas() {
    canvas = canvasElement;
    ctx = canvas.getContext('2d');
    
    // Set canvas properties
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = brushSize;
    
    // Mouse events
    canvas.addEventListener('mousedown', startDrawing);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stopDrawing);
    canvas.addEventListener('mouseout', stopDrawing);
    
    // Touch events for mobile
    canvas.addEventListener('touchstart', handleTouch);
    canvas.addEventListener('touchmove', handleTouch);
    canvas.addEventListener('touchend', stopDrawing);
}

function initializeColorPicker() {
    colorOptions.forEach(option => {
        option.addEventListener('click', function() {
            // Remove active class from all options
            colorOptions.forEach(opt => opt.classList.remove('active'));
            // Add active class to clicked option
            this.classList.add('active');
            // Update current color
            currentColor = this.dataset.color;
        });
    });
}

function initializeBrushSize() {
    brushSizeSlider.addEventListener('input', function() {
        brushSize = parseInt(this.value);
        sizeDisplay.textContent = brushSize + 'px';
        if (ctx) {
            ctx.lineWidth = brushSize;
        }
    });
}

// Form display functions
function showCreateRoomForm() {
    if (!validateUserName()) return;
    
    joinRoomForm.classList.add('hidden');
    createRoomForm.classList.remove('hidden');
    roomNameInput.focus();
}

function showJoinRoomForm() {
    if (!validateUserName()) return;
    
    createRoomForm.classList.add('hidden');
    joinRoomForm.classList.remove('hidden');
    roomIdInput.focus();
}

function validateUserName() {
    const name = userNameInput.value.trim();
    if (!name) {
        showError('Please enter your name');
        userNameInput.focus();
        return false;
    }
    userName = name;
    return true;
}

// Room management
function createRoom() {
    console.log('createRoom function called');
    console.log('userName:', userName);
    console.log('roomNameInput value:', roomNameInput.value);
    
    const roomName = roomNameInput.value.trim();
    if (!roomName) {
        console.log('Room name validation failed');
        showError('Please enter a room name');
        roomNameInput.focus();
        return;
    }
    
    const rounds = parseInt(roundsSelect.value);
    const difficulty = difficultySelect.value;
    
    console.log('Emitting create-room event with:', { roomName, userName, rounds, difficulty });
    socket.emit('create-room', {
        roomName: roomName,
        userName: userName,
        rounds: rounds,
        difficulty: difficulty
    });
}

function joinRoom() {
    const roomIdValue = roomIdInput.value.trim().toUpperCase();
    if (!roomIdValue) {
        showError('Please enter a room ID');
        roomIdInput.focus();
        return;
    }
    
    socket.emit('join-room', {
        roomId: roomIdValue,
        userName: userName
    });
}

function startGame() {
    socket.emit('start-game');
}

// Canvas drawing functions
function setTool(tool) {
    currentTool = tool;
    
    // Update button states
    drawBtn.classList.toggle('active', tool === 'draw');
    eraseBtn.classList.toggle('active', tool === 'erase');
    
    // Update cursor
    canvas.style.cursor = tool === 'draw' ? 'crosshair' : 'grab';
}

function clearCanvas() {
    if (!isCurrentDrawer) return;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Emit clear action to other users
    socket.emit('draw', {
        action: 'clear'
    });
}

function startDrawing(e) {
    if (!isCurrentDrawer) return;
    
    isDrawing = true;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    ctx.beginPath();
    ctx.moveTo(x, y);
    
    // Set drawing properties
    if (currentTool === 'draw') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = currentColor;
    } else if (currentTool === 'erase') {
        ctx.globalCompositeOperation = 'destination-out';
    }
    ctx.lineWidth = brushSize;
}

function draw(e) {
    if (!isDrawing || !isCurrentDrawer) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    ctx.lineTo(x, y);
    ctx.stroke();
    
    // Emit drawing data to other users
    socket.emit('draw', {
        x: x,
        y: y,
        tool: currentTool,
        color: currentColor,
        size: brushSize,
        isDrawing: isDrawing
    });
}

function stopDrawing() {
    if (isDrawing) {
        isDrawing = false;
        ctx.beginPath();
    }
}

function handleTouch(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent(e.type === 'touchstart' ? 'mousedown' : 
                                     e.type === 'touchmove' ? 'mousemove' : 'mouseup', {
        clientX: touch.clientX,
        clientY: touch.clientY
    });
    canvas.dispatchEvent(mouseEvent);
}

// Remote drawing (from other users)
function drawRemote(data) {
    if (data.action === 'clear') {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
    }
    
    const { x, y, tool, color, size, isDrawing } = data;
    
    if (tool === 'draw') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = color || '#000000';
    } else if (tool === 'erase') {
        ctx.globalCompositeOperation = 'destination-out';
    }
    
    ctx.lineWidth = size || 3;
    
    if (isDrawing) {
        ctx.lineTo(x, y);
        ctx.stroke();
    } else {
        ctx.beginPath();
        ctx.moveTo(x, y);
    }
}

// Chat functions
function sendChatMessage() {
    const message = chatInput.value.trim();
    if (!message) return;
    
    socket.emit('chat-message', { message: message });
    chatInput.value = '';
}

function addChatMessage(data) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message ${data.isGuess ? 'guess' : ''} ${data.isCorrect ? 'correct-guess' : ''}`;
    
    if (data.isGuess && data.isCorrect) {
        messageDiv.innerHTML = `
            <div class="message-header">
                <span class="username">System</span>
                <span class="timestamp">${data.timestamp}</span>
            </div>
            <div class="message-text">${data.message}</div>
        `;
    } else {
        messageDiv.innerHTML = `
            <div class="message-header">
                <span class="username">${data.userName}</span>
                <span class="timestamp">${data.timestamp}</span>
            </div>
            <div class="message-text">${escapeHtml(data.message)}</div>
        `;
    }
    
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Game state management
function updateGameUI(state) {
    gameState = state;
    isCurrentDrawer = state.currentDrawer === socket.id;
    
    // Update round display
    if (state.gameStarted) {
        roundDisplay.textContent = `Round ${state.currentRound} of ${state.totalRounds}`;
        gameStatus.classList.add('hidden');
        
        // Update timer
        updateTimer(state.timeLeft);
        
        // Update word display
        if (isCurrentDrawer) {
            currentWord.style.display = 'none';
            drawingWord.classList.remove('hidden');
        } else {
            drawingWord.classList.add('hidden');
            currentWord.style.display = 'block';
            currentWord.textContent = generateWordHint(state.currentWord);
        }
        
        // Enable/disable canvas drawing
        const canvasContainer = document.querySelector('.canvas-container');
        if (isCurrentDrawer) {
            canvasContainer.classList.remove('canvas-disabled');
        } else {
            canvasContainer.classList.add('canvas-disabled');
        }
        
    } else if (state.gameEnded) {
        showGameEndModal(state);
    } else {
        // Game not started
        gameStatus.classList.remove('hidden');
        statusTitle.textContent = 'Waiting for players...';
        statusMessage.textContent = isAdmin ? 'Click Start Game when ready!' : 'Admin will start the game soon';
        
        if (isAdmin && state.users.length >= 2) {
            startGameBtn.classList.remove('hidden');
        } else {
            startGameBtn.classList.add('hidden');
        }
    }
    
    // Update scoreboard
    updateScoreboard(state.users);
}

function updateTimer(timeLeft) {
    timer.textContent = timeLeft + 's';
    
    if (timeLeft <= 30) {
        timer.classList.add('warning');
    } else {
        timer.classList.remove('warning');
    }
}

function generateWordHint(word) {
    if (!word) return '_ _ _ _ _';
    return word.split('').map(() => '_').join(' ');
}

function updateScoreboard(users) {
    scoreboard.innerHTML = '';
    
    // Sort users by score
    const sortedUsers = users.sort((a, b) => b.score - a.score);
    
    sortedUsers.forEach(user => {
        const scoreItem = document.createElement('div');
        scoreItem.className = 'score-item';
        
        if (user.id === gameState?.currentDrawer) {
            scoreItem.classList.add('current-drawer');
        }
        if (user.hasGuessed) {
            scoreItem.classList.add('has-guessed');
        }
        
        const playerInfo = document.createElement('div');
        playerInfo.className = 'player-info';
        
        const playerName = document.createElement('span');
        playerName.className = 'player-name';
        playerName.textContent = user.name + (user.isAdmin ? ' (Admin)' : '');
        
        const playerStatus = document.createElement('span');
        playerStatus.className = 'player-status';
        
        if (user.id === gameState?.currentDrawer) {
            playerStatus.className += ' drawing';
            playerStatus.textContent = 'Drawing';
        } else if (user.hasGuessed) {
            playerStatus.className += ' guessed';
            playerStatus.textContent = '✓ Guessed';
        }
        
        playerInfo.appendChild(playerName);
        if (playerStatus.textContent) {
            playerInfo.appendChild(playerStatus);
        }
        
        const playerScore = document.createElement('span');
        playerScore.className = 'player-score';
        playerScore.textContent = user.score + ' pts';
        
        scoreItem.appendChild(playerInfo);
        scoreItem.appendChild(playerScore);
        scoreboard.appendChild(scoreItem);
    });
}

// Modal functions
function showGameEndModal(state) {
    const rankings = state.users
        .sort((a, b) => b.score - a.score)
        .map((user, index) => ({
            rank: index + 1,
            name: user.name,
            score: user.score
        }));
    
    finalRankings.innerHTML = '';
    
    rankings.forEach(ranking => {
        const rankingItem = document.createElement('div');
        rankingItem.className = 'ranking-item';
        
        if (ranking.rank === 1) rankingItem.classList.add('first');
        else if (ranking.rank === 2) rankingItem.classList.add('second');
        else if (ranking.rank === 3) rankingItem.classList.add('third');
        
        const rankNumber = document.createElement('span');
        rankNumber.className = 'rank-number';
        rankNumber.textContent = '#' + ranking.rank;
        
        const playerInfo = document.createElement('div');
        const playerName = document.createElement('span');
        playerName.textContent = ranking.name;
        const playerScore = document.createElement('span');
        playerScore.textContent = ranking.score + ' points';
        
        playerInfo.appendChild(playerName);
        playerInfo.appendChild(document.createElement('br'));
        playerInfo.appendChild(playerScore);
        
        rankingItem.appendChild(rankNumber);
        rankingItem.appendChild(playerInfo);
        finalRankings.appendChild(rankingItem);
    });
    
    gameEndModal.classList.add('active');
}

function playAgain() {
    gameEndModal.classList.remove('active');
    if (isAdmin) {
        startGame();
    }
}

function leaveGame() {
    gameEndModal.classList.remove('active');
    goToLanding();
}

// Page navigation
function goToCanvas() {
    landingPage.classList.remove('active');
    canvasPage.classList.add('active');
}

function goToLanding() {
    canvasPage.classList.remove('active');
    landingPage.classList.add('active');
    
    // Reset forms
    createRoomForm.classList.add('hidden');
    joinRoomForm.classList.add('hidden');
    userNameInput.value = '';
    roomNameInput.value = '';
    roomIdInput.value = '';
    
    // Reset canvas
    if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    
    // Reset variables
    isAdmin = false;
    roomId = null;
    userName = null;
    gameState = null;
    isCurrentDrawer = false;
    
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

function showError(message) {
    errorMessage.textContent = message;
    errorModal.classList.add('active');
}

function closeErrorModal() {
    errorModal.classList.remove('active');
}

function closeKickedModal() {
    kickedModal.classList.remove('active');
}

function closeRoundEndModal() {
    roundEndModal.classList.remove('active');
}

// Utility functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Socket event listeners
socket.on('room-created', (data) => {
    console.log('room-created event received:', data);
    roomId = data.roomId;
    isAdmin = data.isAdmin;
    
    roomIdDisplay.textContent = roomId;
    userNameDisplay.textContent = userName;
    
    if (isAdmin) {
        adminBadge.classList.remove('hidden');
    }
    
    updateGameUI(data.gameState);
    goToCanvas();
});

socket.on('room-joined', (data) => {
    console.log('room-joined event received:', data);
    roomId = data.roomId;
    isAdmin = data.isAdmin;
    
    roomIdDisplay.textContent = roomId;
    userNameDisplay.textContent = userName;
    
    if (isAdmin) {
        adminBadge.classList.remove('hidden');
    }
    
    updateGameUI(data.gameState);
    
    // Load existing canvas data and chat
    if (data.canvasData) {
        data.canvasData.forEach(drawData => drawRemote(drawData));
    }
    if (data.chatHistory) {
        data.chatHistory.forEach(addChatMessage);
    }
    
    goToCanvas();
});

socket.on('game-started', (data) => {
    updateGameUI(data.gameState);
});

socket.on('drawing-word', (data) => {
    wordToDraw.textContent = data.word;
});

socket.on('user-joined', (data) => {
    updateGameUI(data.gameState);
});

socket.on('user-left', (data) => {
    updateGameUI(data.gameState);
});

socket.on('correct-guess', (data) => {
    updateGameUI(data.gameState);
    
    // Show celebration for correct guess
    if (data.userId === socket.id) {
        // Player guessed correctly
        showError(`Correct! You earned ${data.points} points!`);
    }
});

socket.on('room-error', (message) => {
    console.log('room-error event received:', message);
    showError(message);
});

socket.on('draw', (data) => {
    drawRemote(data);
});

socket.on('chat-message', (data) => {
    addChatMessage(data);
});

socket.on('kicked', () => {
    kickedModal.classList.add('active');
});

socket.on('room-closed', () => {
    showError('The room has been closed by the admin.');
    setTimeout(() => {
        goToLanding();
    }, 2000);
});

socket.on('connect', () => {
    console.log('Connected to server with ID:', socket.id);
});

socket.on('disconnect', () => {
    console.log('Disconnected from server');
});

socket.on('connect_error', (error) => {
    console.error('Connection error:', error);
    showError('Failed to connect to server. Please refresh the page.');
});

// Handle page refresh/close
window.addEventListener('beforeunload', () => {
    if (roomId) {
        socket.disconnect();
    }
});
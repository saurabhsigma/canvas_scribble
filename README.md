# Multiplayer Canvas Drawing Game

A real-time collaborative drawing application where multiple users can draw together on the same canvas while chatting. Built with a sleek black glossy theme.

## Features

### 🎨 Real-time Drawing
- **Draw Tool**: Create strokes with black ink
- **Erase Tool**: Remove parts of the drawing
- **Live Synchronization**: See other users drawing in real-time

### 🏠 Room Management
- **Create Room**: Host a new drawing session
- **Join Room**: Enter an existing room with a 6-digit code
- **Admin Controls**: Room creators can kick users

### 💬 Integrated Chat
- Real-time messaging between users
- Chat history preserved for new joiners
- User identification with timestamps

### 🎯 User Experience
- **Black Glossy Theme**: Modern dark interface with blur effects
- **Responsive Design**: Works on desktop and mobile devices
- **Touch Support**: Draw with finger on mobile devices
- **Smooth Animations**: Polished UI transitions and effects

## Technology Stack

- **Backend**: Node.js, Express.js, Socket.io
- **Frontend**: HTML5 Canvas, Vanilla JavaScript, CSS3
- **Real-time Communication**: WebSockets via Socket.io
- **Styling**: Modern CSS with gradients, blur effects, and responsive design

## Installation & Setup

1. **Clone or navigate to the project directory**
   ```bash
   cd canvas
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the server**
   ```bash
   npm start
   ```

4. **Open your browser**
   Navigate to `http://localhost:3000`

## How to Use

### Creating a Room
1. Enter your name
2. Click "Create Room"
3. Enter a room name
4. Share the generated room ID with others

### Joining a Room
1. Enter your name
2. Click "Join Room"
3. Enter the 6-digit room ID
4. Start drawing together!

### Drawing Tools
- **Draw Button**: Use to draw with black ink
- **Erase Button**: Use to erase parts of the drawing
- **Mouse/Touch**: Click and drag to draw or erase

### Chat System
- Type messages in the chat input
- Press Enter or click Send
- See messages from all users in real-time

### Admin Features
- Room creators are automatically admins
- Admins can kick other users from the room
- Click the "Kick" button next to a user's name

## Project Structure

```
canvas/
├── server.js              # Main server with Socket.io handling
├── package.json           # Project dependencies and scripts
├── public/                # Frontend assets
│   ├── index.html        # Main HTML file
│   ├── css/
│   │   └── style.css     # Black glossy theme styles
│   └── js/
│       └── app.js        # Client-side JavaScript
└── .github/
    └── copilot-instructions.md
```

## API Events

### Client to Server
- `create-room` - Create a new drawing room
- `join-room` - Join an existing room
- `draw` - Send drawing data to other users
- `chat-message` - Send chat message
- `kick-user` - Admin kick user from room

### Server to Client
- `room-created` - Room successfully created
- `room-joined` - Successfully joined room
- `room-error` - Room operation error
- `user-joined` - New user joined room
- `user-left` - User left room
- `draw` - Receive drawing data from other users
- `chat-message` - Receive chat message
- `kicked` - User was kicked from room
- `room-closed` - Room was closed by admin

## Browser Support

- Chrome (recommended)
- Firefox
- Safari
- Edge
- Mobile browsers with touch support

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

ISC License - Feel free to use and modify as needed.

---

**Ready to start drawing together? Run `npm start` and visit `http://localhost:3000`!**# canvas_scribble

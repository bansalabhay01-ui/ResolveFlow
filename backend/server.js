const express = require('express');
const cors = require('cors');
const http = require('http'); // 1. Import Node's built-in HTTP module
const { Server } = require('socket.io'); // 2. Import Socket.io
require('dotenv').config();
const connectDB = require('./config/db');

// Connect to Database
connectDB();

const app = express();
const PORT = process.env.PORT || 5000;

// Create HTTP server wrapping our Express app
const server = http.createServer(app);

// Attach Socket.io server to the HTTP server
const io = new Server(server, {
  cors: {
    origin: '*', // Allows connections from any origin (e.g. React frontend)
    methods: ['GET', 'POST']
  }
});

// Middleware
app.use(cors()); // Allow cross-origin requests
app.use(express.json()); // Tells Express to parse incoming request bodies as JSON

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/tickets', require('./routes/ticketRoutes'));

// Root Route - our test endpoint
app.get('/', (req, res) => {
  res.send('Hello World! ResolveFlow server is up and running with WebSockets.');
});

// Socket.io Real-Time Event Handlers
io.on('connection', (socket) => {
  console.log(`🔌 Client connected to Socket.io: ${socket.id}`);

  // Event: Join a dedicated room for a specific ticket chat
  socket.on('joinTicket', (ticketId) => {
    socket.join(ticketId);
    console.log(`👥 Socket ${socket.id} joined ticket room: ${ticketId}`);
  });

  // Event: Handle message sending event
  socket.on('sendMessage', async ({ ticketId, senderId, text }) => {
    try {
      const Message = require('./models/Message');
      
      // 1. Save message to Database
      const message = await Message.create({
        ticket: ticketId,
        sender: senderId,
        text
      });

      // 2. Fetch with populated sender info to send to room
      const populatedMessage = await message.populate('sender', 'name email');

      // 3. Broadcast to all clients inside this ticket's room
      io.to(ticketId).emit('messageReceived', populatedMessage);
      console.log(`💬 Message broadcasted to room [${ticketId}]: "${text}"`);
    } catch (error) {
      console.error(`❌ Socket message error: ${error.message}`);
    }
  });

  socket.on('disconnect', () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
  });
});

// Start listening for web requests (HTTP + WebSockets)
server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

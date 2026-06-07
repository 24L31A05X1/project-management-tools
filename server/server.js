const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);

const authRoutes = require('./routes/authRoutes');
const taskRoutes = require('./routes/taskRoutes');

const io = new Server(server, {
    cors: {
        origin: "*"
    }
});

app.set('io', io);

app.use(cors());
app.use(express.json());

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);

// Serve Static Client Files
app.use(express.static(path.join(__dirname, '../client')));

// Catch-all fallback middleware to serve client (compatible with Express 5)
app.use((req, res, next) => {
    if (req.path.startsWith('/api')) {
        return next();
    }
    res.sendFile(path.join(__dirname, '../client/index.html'));
});

// Initialize DB Connection - Enforcing resource-friendly local JSON database
global.useMockDb = true;
console.log('------------------------------------------------------------------');
console.log('Resource-friendly local JSON database (db.json) active.');
console.log('------------------------------------------------------------------');

/* SOCKET.IO Realtime Connection */
io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
    });
});

const PORT = process.env.PORT || 5001;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
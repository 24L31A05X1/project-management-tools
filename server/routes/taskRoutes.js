const express = require('express');
const jwt = require('jsonwebtoken');
const Task = require('../models/task');
const router = express.Router();

const SECRET_KEY = 'SECRETKEY'; // Must match authRoutes.js

// Authentication Middleware
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ message: 'Access Token Required' });
    }
    
    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) {
            return res.status(403).json({ message: 'Invalid or Expired Token' });
        }
        req.user = user;
        next();
    });
}

// GET all tasks for user
router.get('/', authenticateToken, async (req, res) => {
    try {
        const tasks = await Task.find({ user: req.user.id });
        res.json(tasks);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST create a new task
router.post('/', authenticateToken, async (req, res) => {
    try {
        const { title, status } = req.body;
        const task = await Task.create({
            title,
            status: status || 'todo',
            user: req.user.id
        });
        
        // Broadcast real-time update
        const io = req.app.get('io');
        if (io) {
            io.emit('taskAdded', task);
        }
        
        res.status(201).json(task);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// PUT update a task
router.put('/:id', authenticateToken, async (req, res) => {
    try {
        const { title, status } = req.body;
        const task = await Task.findOne({ _id: req.params.id, user: req.user.id });
        
        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }
        
        if (title !== undefined) task.title = title;
        if (status !== undefined) task.status = status;
        
        await task.save();
        
        // Broadcast real-time update
        const io = req.app.get('io');
        if (io) {
            io.emit('taskUpdated', task);
        }
        
        res.json(task);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE a task
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user.id });
        
        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }
        
        // Broadcast real-time update
        const io = req.app.get('io');
        if (io) {
            io.emit('taskDeleted', req.params.id);
        }
        
        res.json({ message: 'Task deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;

const mongoose = require('mongoose');
const { MockTask } = require('./mockDbHelper');

const taskSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    status: {
        type: String,
        enum: ['todo', 'progress', 'done'],
        default: 'todo'
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, { timestamps: true });

const RealTask = mongoose.models.Task || mongoose.model('Task', taskSchema);

// Export proxy that swaps to MockTask if global.useMockDb is set
module.exports = new Proxy(RealTask, {
    get(target, prop) {
        if (global.useMockDb) {
            return MockTask[prop];
        }
        return target[prop];
    },
    construct(target, args) {
        if (global.useMockDb) {
            return new MockTask(...args);
        }
        return new RealTask(...args);
    }
});

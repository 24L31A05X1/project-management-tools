const mongoose = require('mongoose');
const { MockUser } = require('./mockDbHelper');

const userSchema = new mongoose.Schema({
    name: String,
    email: String,
    password: String
});

const RealUser = mongoose.models.User || mongoose.model('User', userSchema);

// Export proxy that swaps to MockUser if global.useMockDb is set
module.exports = new Proxy(RealUser, {
    get(target, prop) {
        if (global.useMockDb) {
            return MockUser[prop];
        }
        return target[prop];
    },
    construct(target, args) {
        if (global.useMockDb) {
            return new MockUser(...args);
        }
        return new RealUser(...args);
    }
});
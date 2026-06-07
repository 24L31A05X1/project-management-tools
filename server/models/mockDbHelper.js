const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, '../db.json');

function readDb() {
    if (!fs.existsSync(DB_FILE)) {
        const initialDb = { users: [], tasks: [] };
        fs.writeFileSync(DB_FILE, JSON.stringify(initialDb, null, 2));
        return initialDb;
    }
    try {
        return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
    } catch (e) {
        return { users: [], tasks: [] };
    }
}

function writeDb(data) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

class MockUser {
    constructor(data) {
        this._id = data._id || Math.random().toString(36).substr(2, 9);
        this.name = data.name;
        this.email = data.email;
        this.password = data.password;
    }

    static async findOne({ email }) {
        const db = readDb();
        const u = db.users.find(x => x.email === email);
        return u ? new MockUser(u) : null;
    }

    static async create(data) {
        const db = readDb();
        const newUser = {
            _id: Math.random().toString(36).substr(2, 9),
            name: data.name,
            email: data.email,
            password: data.password
        };
        db.users.push(newUser);
        writeDb(db);
        return new MockUser(newUser);
    }
}

class MockTask {
    constructor(data) {
        this._id = data._id || Math.random().toString(36).substr(2, 9);
        this.title = data.title;
        this.status = data.status || 'todo';
        this.user = data.user;
        this.createdAt = data.createdAt || new Date().toISOString();
        this.updatedAt = data.updatedAt || new Date().toISOString();
    }

    async save() {
        const db = readDb();
        const index = db.tasks.findIndex(t => t._id === this._id);
        this.updatedAt = new Date().toISOString();
        const taskData = {
            _id: this._id,
            title: this.title,
            status: this.status,
            user: this.user,
            createdAt: this.createdAt,
            updatedAt: this.updatedAt
        };
        if (index > -1) {
            db.tasks[index] = taskData;
        } else {
            db.tasks.push(taskData);
        }
        writeDb(db);
        return this;
    }

    static async find({ user }) {
        const db = readDb();
        const userTasks = db.tasks.filter(t => t.user === String(user));
        return userTasks.map(t => new MockTask(t));
    }

    static async create(data) {
        const t = new MockTask(data);
        await t.save();
        return t;
    }

    static async findOne({ _id, user }) {
        const db = readDb();
        const t = db.tasks.find(x => x._id === _id && String(x.user) === String(user));
        return t ? new MockTask(t) : null;
    }

    static async findOneAndDelete({ _id, user }) {
        const db = readDb();
        const index = db.tasks.findIndex(x => x._id === _id && String(x.user) === String(user));
        if (index > -1) {
            const removed = db.tasks.splice(index, 1)[0];
            writeDb(db);
            return new MockTask(removed);
        }
        return null;
    }
}

module.exports = {
    MockUser,
    MockTask
};

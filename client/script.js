const AUTH_API = '/api/auth';
const TASKS_API = '/api/tasks';

let tasks = [];
let socket;

// CHECK AUTHENTICATION
document.addEventListener('DOMContentLoaded', () => {
    const path = window.location.pathname;
    const isDashboard = path.includes('dashboard.html');
    const token = localStorage.getItem('token');
    const userJson = localStorage.getItem('user');

    if (isDashboard) {
        if (!token) {
            window.location.href = 'login.html';
            return;
        }
        
        // Show user name
        if (userJson) {
            const user = JSON.parse(userJson);
            const userEl = document.getElementById('userName');
            if (userEl) userEl.textContent = `👤 ${user.name}`;
        }

        // Initialize socket and tasks
        initSocket();
        loadTasks();
    } else {
        // If logged in and on index/login/register, redirect to dashboard
        if (token && (path.includes('login.html') || path.includes('register.html') || path.endsWith('/') || path.includes('index.html'))) {
            window.location.href = 'dashboard.html';
        }
    }
});

// REGISTER USER
async function register() {
    const nameInput = document.getElementById('name');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');

    if (!nameInput.value || !emailInput.value || !passwordInput.value) {
        alert('Please fill in all fields.');
        return;
    }

    try {
        const res = await fetch(`${AUTH_API}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: nameInput.value,
                email: emailInput.value,
                password: passwordInput.value
            })
        });

        const data = await res.json();
        alert(data.message);

        if (data.message === 'Registered Successfully') {
            window.location.href = 'login.html';
        }
    } catch (err) {
        console.error(err);
        alert('Server connection failed.');
    }
}

// LOGIN USER
async function login() {
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');

    if (!emailInput.value || !passwordInput.value) {
        alert('Please enter your email and password.');
        return;
    }

    try {
        const res = await fetch(`${AUTH_API}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: emailInput.value,
                password: passwordInput.value
            })
        });

        const data = await res.json();
        
        if (data.token) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            window.location.href = 'dashboard.html';
        } else {
            alert(data.message || 'Login failed.');
        }
    } catch (err) {
        console.error(err);
        alert('Server connection failed.');
    }
}

// LOGOUT
function logout() {
    localStorage.clear();
    window.location.href = 'login.html';
}

// INITIALIZE WEBSOCKETS
function initSocket() {
    if (typeof io === 'undefined') {
        console.warn('Socket.io script failed to load.');
        const statusEl = document.getElementById('connectionStatus');
        if (statusEl) {
            statusEl.textContent = 'Offline (WebSocket Disabled)';
            statusEl.className = 'status-badge disconnected';
        }
        return;
    }

    socket = io();

    const statusEl = document.getElementById('connectionStatus');

    socket.on('connect', () => {
        if (statusEl) {
            statusEl.textContent = 'Online';
            statusEl.className = 'status-badge connected';
        }
    });

    socket.on('disconnect', () => {
        if (statusEl) {
            statusEl.textContent = 'Offline';
            statusEl.className = 'status-badge disconnected';
        }
    });

    // Listen for realtime actions
    socket.on('taskAdded', (task) => {
        if (!tasks.some(t => t._id === task._id)) {
            tasks.push(task);
            renderTasks();
        }
    });

    socket.on('taskUpdated', (updatedTask) => {
        tasks = tasks.map(t => t._id === updatedTask._id ? updatedTask : t);
        renderTasks();
    });

    socket.on('taskDeleted', (taskId) => {
        tasks = tasks.filter(t => t._id !== taskId);
        renderTasks();
    });
}

// LOAD ALL TASKS
async function loadTasks() {
    const token = localStorage.getItem('token');
    try {
        const res = await fetch(TASKS_API, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        if (res.status === 401 || res.status === 403) {
            logout();
            return;
        }
        tasks = await res.json();
        renderTasks();
    } catch (err) {
        console.error('Failed to load tasks:', err);
    }
}

// ADD NEW TASK
async function addTask(status) {
    const input = document.getElementById(`${status}Input`);
    if (!input || !input.value.trim()) return;

    const token = localStorage.getItem('token');
    try {
        const res = await fetch(TASKS_API, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                title: input.value.trim(),
                status: status
            })
        });

        if (res.ok) {
            const newTask = await res.json();
            // Add locally if socket didn't already
            if (!tasks.some(t => t._id === newTask._id)) {
                tasks.push(newTask);
                renderTasks();
            }
            input.value = '';
        } else {
            console.error('Failed to add task');
        }
    } catch (err) {
        console.error(err);
    }
}

// UPDATE TASK STATUS
async function updateTaskStatus(taskId, newStatus) {
    const token = localStorage.getItem('token');
    try {
        const res = await fetch(`${TASKS_API}/${taskId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                status: newStatus
            })
        });

        if (res.ok) {
            const updatedTask = await res.json();
            tasks = tasks.map(t => t._id === taskId ? updatedTask : t);
            renderTasks();
        }
    } catch (err) {
        console.error(err);
    }
}

// DELETE TASK
async function deleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task?')) return;
    
    const token = localStorage.getItem('token');
    try {
        const res = await fetch(`${TASKS_API}/${taskId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (res.ok) {
            tasks = tasks.filter(t => t._id !== taskId);
            renderTasks();
        }
    } catch (err) {
        console.error(err);
    }
}

// KEYPRESS HELPER
function handleKeyPress(event, status) {
    if (event.key === 'Enter') {
        addTask(status);
    }
}

// RENDER TASKS TO UI
function renderTasks() {
    const todoList = document.getElementById('todoTasks');
    const progressList = document.getElementById('progressTasks');
    const doneList = document.getElementById('doneTasks');

    if (!todoList || !progressList || !doneList) return;

    todoList.innerHTML = '';
    progressList.innerHTML = '';
    doneList.innerHTML = '';

    let todoCount = 0;
    let progressCount = 0;
    let doneCount = 0;

    tasks.forEach(task => {
        const taskCard = document.createElement('div');
        taskCard.className = 'task-card';
        taskCard.draggable = true;
        taskCard.id = `task-${task._id}`;
        taskCard.setAttribute('ondragstart', `drag(event, '${task._id}')`);
        
        taskCard.innerHTML = `
            <div class="task-content">
                <span class="task-title">${escapeHTML(task.title)}</span>
                <span class="task-date">${new Date(task.createdAt || Date.now()).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}</span>
            </div>
            <button class="delete-task-btn" onclick="deleteTask('${task._id}')" title="Delete Task">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                </svg>
            </button>
        `;

        if (task.status === 'todo') {
            todoList.appendChild(taskCard);
            todoCount++;
        } else if (task.status === 'progress') {
            progressList.appendChild(taskCard);
            progressCount++;
        } else if (task.status === 'done') {
            doneList.appendChild(taskCard);
            doneCount++;
        }
    });

    // Update headers task counts
    document.getElementById('count-todo').textContent = todoCount;
    document.getElementById('count-progress').textContent = progressCount;
    document.getElementById('count-done').textContent = doneCount;
}

// DRAG AND DROP HANDLERS
function drag(event, taskId) {
    event.dataTransfer.setData("text/plain", taskId);
    event.currentTarget.classList.add('dragging');
}

// Drop validation and highlight
function allowDrop(event) {
    event.preventDefault();
    const board = event.currentTarget;
    board.classList.add('drag-hover');
}

function dragLeave(event) {
    const board = event.currentTarget;
    board.classList.remove('drag-hover');
}

function drop(event, status) {
    event.preventDefault();
    const board = event.currentTarget;
    board.classList.remove('drag-hover');
    
    const taskId = event.dataTransfer.getData("text/plain");
    
    // Remove dragging class locally
    const draggedEl = document.getElementById(`task-${taskId}`);
    if (draggedEl) draggedEl.classList.remove('dragging');

    // Find task
    const task = tasks.find(t => t._id === taskId);
    if (task && task.status !== status) {
        updateTaskStatus(taskId, status);
    }
}

// HELPER: ESCAPE HTML
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}
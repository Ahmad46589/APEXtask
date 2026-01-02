// --- Constants & Selectors ---
const appContainer = document.getElementById('app-container');
const authOverlay = document.getElementById('auth-overlay');
const authForm = document.getElementById('auth-form');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const tabLogin = document.getElementById('tab-login');
const tabSignup = document.getElementById('tab-signup');
const welcomeMsg = document.getElementById('welcome-msg');
const logoutBtn = document.getElementById('logout-btn');

const digitalClock = document.getElementById('digital-clock');
const dateDisplay = document.getElementById('date-display');
const clockColorInput = document.getElementById('clock-color');
const timezoneSelect = document.getElementById('timezone-select');

const taskList = document.getElementById('task-list');
const progressList = document.getElementById('progress-list');
const addTaskBtn = document.getElementById('add-task-btn');
const filterBtns = document.querySelectorAll('.filter-btn');

const taskModal = document.getElementById('task-modal');
const closeModal = document.querySelector('.close-modal');
const taskForm = document.getElementById('task-form');

const calendarGrid = document.getElementById('calendar-grid');
const monthYearDisplay = document.getElementById('calendar-month-year');
const prevMonthBtn = document.getElementById('prev-month');
const nextMonthBtn = document.getElementById('next-month');

const progressCircle = document.getElementById('progress-circle');
const progressText = document.getElementById('progress-text');
const completedCountEl = document.getElementById('completed-count');
const totalCountEl = document.getElementById('total-count');

// --- State ---
let currentUser = null;
let tasks = [];
let currentCalendarDate = new Date();
let isLoginMode = true;

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    initClock();
    initCalendar();
    renderTasks();
});

// --- Authentication ---
function checkAuth() {
    const storedUser = localStorage.getItem('currentUser');
    if (storedUser) {
        currentUser = JSON.parse(storedUser);
        loadUserData();
        showApp();
    } else {
        showAuth();
    }
}

tabLogin.addEventListener('click', () => {
    isLoginMode = true;
    tabLogin.classList.add('active');
    tabSignup.classList.remove('active');
    document.getElementById('auth-btn').textContent = 'Login';
});

tabSignup.addEventListener('click', () => {
    isLoginMode = false;
    tabSignup.classList.add('active');
    tabLogin.classList.remove('active');
    document.getElementById('auth-btn').textContent = 'Sign Up';
});

authForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();

    if (isLoginMode) {
        // Login Logic
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        const user = users.find(u => u.username === username && u.password === password);
        if (user) {
            currentUser = user;
            localStorage.setItem('currentUser', JSON.stringify(user));
            loadUserData();
            showApp();
        } else {
            alert('Invalid credentials!');
        }
    } else {
        // Signup Logic
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        if (users.find(u => u.username === username)) {
            alert('Username already exists!');
            return;
        }
        const newUser = { 
            username, 
            password, 
            settings: { 
                clockColor: '#BB86FC', 
                timezone: 'Asia/Damascus' 
            } 
        };
        users.push(newUser);
        localStorage.setItem('users', JSON.stringify(users));
        alert('Account created! Please login.');
        isLoginMode = true;
        tabLogin.click();
    }
    authForm.reset();
});

logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('currentUser');
    currentUser = null;
    showAuth();
});

function showApp() {
    authOverlay.classList.add('hidden');
    appContainer.classList.remove('hidden');
    welcomeMsg.textContent = `Welcome, ${currentUser.username}`;
    // Apply settings
    if (currentUser.settings) {
        clockColorInput.value = currentUser.settings.clockColor;
        digitalClock.style.color = currentUser.settings.clockColor;
        timezoneSelect.value = currentUser.settings.timezone;
    }
}

function showAuth() {
    authOverlay.classList.remove('hidden');
    appContainer.classList.add('hidden');
}

function loadUserData() {
    tasks = JSON.parse(localStorage.getItem(`tasks_${currentUser.username}`) || '[]');
    renderTasks();
    updateStats();
}

// --- Smart Clock ---
const timezones = [
    'Asia/Damascus', 'UTC', 'America/New_York', 'Europe/London', 'Asia/Tokyo'
];

// Populate Timezones
timezones.forEach(tz => {
    const option = document.createElement('option');
    option.value = tz;
    option.textContent = tz;
    timezoneSelect.appendChild(option);
});

function initClock() {
    setInterval(updateClock, 1000);
    
    clockColorInput.addEventListener('input', (e) => {
        const color = e.target.value;
        digitalClock.style.color = color;
        saveSettings({ clockColor: color });
    });

    timezoneSelect.addEventListener('change', (e) => {
        saveSettings({ timezone: e.target.value });
    });
}

function updateClock() {
    const tz = currentUser?.settings?.timezone || 'Asia/Damascus';
    const now = new Date();
    
    // 12-hour format with AM/PM
    const options = { 
        timeZone: tz, 
        hour12: true, 
        hour: 'numeric', 
        minute: '2-digit', 
        second: '2-digit' 
    };
    const timeString = new Intl.DateTimeFormat('en-US', options).format(now);
    
    const dateOptions = { timeZone: tz, weekday: 'short', month: 'short', day: 'numeric' };
    const dateString = new Intl.DateTimeFormat('en-US', dateOptions).format(now);

    digitalClock.textContent = timeString;
    dateDisplay.textContent = dateString;
}

function saveSettings(newSettings) {
    if (!currentUser) return;
    currentUser.settings = { ...currentUser.settings, ...newSettings };
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    
    // Update master user list as well
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const userIndex = users.findIndex(u => u.username === currentUser.username);
    if (userIndex !== -1) {
        users[userIndex] = currentUser;
        localStorage.setItem('users', JSON.stringify(users));
    }
}

// --- Task Management ---
addTaskBtn.addEventListener('click', () => {
    openModal();
});

closeModal.addEventListener('click', () => {
    taskModal.classList.add('hidden');
});

taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('task-id').value;
    const title = document.getElementById('task-title').value;
    const desc = document.getElementById('task-desc').value;
    const priority = document.getElementById('task-priority').value;
    const date = document.getElementById('task-date').value;
    const status = document.getElementById('task-status').value;

    if (id) {
        // Edit
        const index = tasks.findIndex(t => t.id === id);
        if (index !== -1) {
            tasks[index] = { ...tasks[index], title, desc, priority, date, status };
        }
    } else {
        // Add
        const newTask = {
            id: Date.now().toString(),
            title,
            desc,
            priority,
            date,
            status,
            createdAt: new Date().toISOString()
        };
        tasks.push(newTask);
    }

    saveTasks();
    renderTasks();
    updateStats();
    renderCalendar(); // Refresh calendar dots
    taskModal.classList.add('hidden');
});

function saveTasks() {
    localStorage.setItem(`tasks_${currentUser.username}`, JSON.stringify(tasks));
}

function deleteTask(id) {
    if (confirm('Delete this task?')) {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        renderTasks();
        updateStats();
        renderCalendar();
    }
}

function editTask(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    document.getElementById('task-id').value = task.id;
    document.getElementById('task-title').value = task.title;
    document.getElementById('task-desc').value = task.desc;
    document.getElementById('task-priority').value = task.priority;
    document.getElementById('task-date').value = task.date;
    document.getElementById('task-status').value = task.status;

    document.getElementById('modal-title').textContent = 'Edit Task';
    taskModal.classList.remove('hidden');
}

function openModal() {
    taskForm.reset();
    document.getElementById('task-id').value = '';
    document.getElementById('modal-title').textContent = 'Add New Task';
    // Default date today
    document.getElementById('task-date').valueAsDate = new Date();
    taskModal.classList.remove('hidden');
}

// Filter Logic
let currentFilter = 'all';
filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        renderTasks();
    });
});

function renderTasks() {
    taskList.innerHTML = '';
    progressList.innerHTML = '';

    const filtered = tasks.filter(t => {
        if (currentFilter === 'all') return true;
        if (currentFilter === 'pending') return t.status === 'pending';
        if (currentFilter === 'completed') return t.status === 'completed';
        if (currentFilter === 'high') return t.priority === 'high';
        return true;
    });

    filtered.forEach(task => {
        const card = createTaskElement(task);
        taskList.appendChild(card);
    });

    // Render In-Progress Section separately
    const inProgressTasks = tasks.filter(t => t.status === 'in-progress');
    if (inProgressTasks.length === 0) {
        progressList.innerHTML = '<p style="color:var(--text-muted); padding:1rem;">No tasks in progress.</p>';
    } else {
        inProgressTasks.forEach(task => {
            const card = createProgressCard(task);
            progressList.appendChild(card);
        });
    }
}

function createTaskElement(task) {
    const div = document.createElement('div');
    div.id = `task-card-${task.id}`;
    div.className = `task-card task-enter ${task.status === 'completed' ? 'completed' : ''}`;
    div.innerHTML = `
        <div class="task-badges">
            <span class="badge priority-${task.priority}">${task.priority}</span>
            <span class="badge" style="background:#333; color:#fff;">${task.status}</span>
        </div>
        <h3 class="task-title">${task.title}</h3>
        <p class="task-desc">${task.desc || 'No description'}</p>
        <div class="task-footer">
            <span><i class="far fa-calendar"></i> ${task.date}</span>
            <div class="task-actions">
                <button onclick="editTask('${task.id}')" title="Edit"><i class="fas fa-edit"></i></button>
                <button onclick="deleteTask('${task.id}')" class="delete-btn" title="Delete"><i class="fas fa-trash"></i></button>
            </div>
        </div>
    `;
    return div;
}

function createProgressCard(task) {
    const div = document.createElement('div');
    div.className = 'progress-card';
    // Simulate progress based on priority/random for demo or manual tracking could be added
    const progress = task.priority === 'high' ? 75 : task.priority === 'medium' ? 50 : 25;
    
    div.innerHTML = `
        <h3 class="task-title">${task.title}</h3>
        <p style="font-size:0.8rem; color:var(--text-muted);">Due: ${task.date}</p>
        <div class="progress-bar-container">
            <div class="progress-bar-fill" style="width: ${progress}%"></div>
        </div>
    `;
    return div;
}

// --- Calendar ---
function initCalendar() {
    renderCalendar();
    prevMonthBtn.addEventListener('click', () => {
        currentCalendarDate.setMonth(currentCalendarDate.getMonth() - 1);
        renderCalendar();
    });
    nextMonthBtn.addEventListener('click', () => {
        currentCalendarDate.setMonth(currentCalendarDate.getMonth() + 1);
        renderCalendar();
    });
}

function renderCalendar() {
    calendarGrid.innerHTML = '';
    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();
    
    monthYearDisplay.textContent = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(currentCalendarDate);

    const firstDay = new Date(year, month, 1).getDay(); // 0 = Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Headers
    const days = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    days.forEach(d => {
        const header = document.createElement('div');
        header.textContent = d;
        header.style.color = 'var(--text-muted)';
        header.style.fontSize = '0.8rem';
        calendarGrid.appendChild(header);
    });

    // Empty slots
    for (let i = 0; i < firstDay; i++) {
        const empty = document.createElement('div');
        empty.className = 'calendar-day empty';
        calendarGrid.appendChild(empty);
    }

    // Days
    const todayStr = new Date().toISOString().split('T')[0];

    for (let d = 1; d <= daysInMonth; d++) {
        const cell = document.createElement('div');
        cell.className = 'calendar-day';
        cell.textContent = d;
        
        // Format date string YYYY-MM-DD
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        
        if (dateStr === todayStr) {
            cell.classList.add('today');
        }

        // Check for tasks
        const hasTask = tasks.some(t => t.date === dateStr);
        if (hasTask) {
            cell.classList.add('has-task');
        }

        cell.addEventListener('click', () => {
            alert(`Tasks for ${dateStr}:\n` + 
                tasks.filter(t => t.date === dateStr).map(t => `- ${t.title}`).join('\n') || 'No tasks'
            );
        });

        calendarGrid.appendChild(cell);
    }
}

// --- Stats ---
function updateStats() {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    // Filter tasks for this month based on due date
    const monthlyTasks = tasks.filter(t => {
        const d = new Date(t.date);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });

    const total = monthlyTasks.length;
    const completed = monthlyTasks.filter(t => t.status === 'completed').length;
    
    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

    completedCountEl.textContent = completed;
    totalCountEl.textContent = total;
    progressText.textContent = `${percentage}%`;
    
    // Update circle stroke (100 = full circumference roughly)
    // Stroke-dasharray="current, 100"
    progressCircle.setAttribute('stroke-dasharray', `${percentage}, 100`);
}

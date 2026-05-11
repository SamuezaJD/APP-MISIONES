// Estado de la Aplicación
let tasks = [];
let editingTaskId = null;

// Elementos del DOM
const taskForm = document.getElementById('task-form');
const tasksContainer = document.getElementById('tasks-container');
const cloudStatus = document.getElementById('cloud-status');
const cloudStatusText = document.getElementById('cloud-status-text');
const template = document.getElementById('task-card-template');

// --- Configuración e Inicialización ---
function init() {
    // Intentar cargar de LocalStorage
    const savedTasks = localStorage.getItem('gamerTasks');
    if (savedTasks) {
        tasks = JSON.parse(savedTasks);
    }
    
    // Simular conexión a nube (Firebase Placeholder)
    setTimeout(() => {
        cloudStatus.classList.remove('offline');
        cloudStatus.classList.add('online');
        cloudStatusText.textContent = 'Sync: Local Storage';
    }, 1000);

    renderTasks();
}

// --- Algoritmo de Prioridad ---
function calculatePriorityScore(task) {
    let score = 0;

    // 2. Urgencia (Días restantes)
    const today = new Date();
    today.setHours(0,0,0,0);
    const dueDate = new Date(task.date);
    dueDate.setHours(0,0,0,0); // Normalizar a medianoche para cálculo justo
    
    const diffTime = dueDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    // Si la tarea está atrasada o es para hoy, sumar mucha urgencia
    if (diffDays <= 0) {
        score += 50; 
    } else if (diffDays <= 3) {
        score += 30; // Muy urgente (1-3 días)
    } else if (diffDays <= 7) {
        score += 15; // Urgente (4-7 días)
    }
    // Si faltan más de 7 días, no suma urgencia extra

    // Tareas realizadas van al fondo independientemente de su puntuación inicial
    if (task.status === 'realizada') {
        score = -100;
    }

    return { score, diffDays };
}

// --- Persistencia ---
function saveTasks() {
    localStorage.setItem('gamerTasks', JSON.stringify(tasks));
    renderTasks();
}

// --- Manejo de Eventos ---
taskForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const taskData = {
        type: document.getElementById('task-type').value,
        subject: document.getElementById('task-subject').value,
        date: document.getElementById('task-date').value,
        desc: document.getElementById('task-desc').value,
        status: document.getElementById('task-status').value,
    };

    if (editingTaskId) {
        // Actualizar tarea existente
        const index = tasks.findIndex(t => t.id === editingTaskId);
        if (index !== -1) {
            tasks[index] = { ...tasks[index], ...taskData };
        }
        editingTaskId = null;
        document.getElementById('submit-btn').textContent = 'Añadir Misión';
    } else {
        // Añadir nueva tarea
        const newTask = {
            id: Date.now().toString() + '-' + Math.random().toString(36).substring(2, 9),
            ...taskData,
            createdAt: new Date().toISOString()
        };
        tasks.push(newTask);
    }

    saveTasks();
    taskForm.reset();
});

// --- Renderizado ---
function renderTasks() {
    tasksContainer.innerHTML = '';

    if (tasks.length === 0) {
        tasksContainer.innerHTML = '<div class="empty-state">No hay misiones activas. ¡Todo despejado!</div>';
        return;
    }

    // Ordenar aplicando el algoritmo
    const sortedTasks = [...tasks].sort((a, b) => {
        const priorityA = calculatePriorityScore(a).score;
        const priorityB = calculatePriorityScore(b).score;
        return priorityB - priorityA; // De mayor a menor
    });

    sortedTasks.forEach(task => {
        const clone = template.content.cloneNode(true);
        const card = clone.querySelector('.task-card');
        
        // Calcular info de prioridad
        const { diffDays } = calculatePriorityScore(task);

        // Llenar datos
        const typeLabels = {
            'examen': 'Examen',
            'prueba': 'Prueba',
            'proyecto': 'Proyecto',
            'informe': 'Informe',
            'deber': 'Deber',
            'taller': 'Taller'
        };
        clone.querySelector('.task-type-badge').textContent = typeLabels[task.type] || task.type;
        clone.querySelector('.task-subject').textContent = task.subject;
        clone.querySelector('.task-desc').textContent = task.desc;
        
        // Manejo de Fechas
        const dateEl = clone.querySelector('.task-date-badge');
        dateEl.textContent = new Date(task.date).toLocaleDateString('es-ES', { weekday: 'short', month: 'short', day: 'numeric' });
        if (diffDays <= 3 && task.status !== 'realizada') {
            dateEl.classList.add('date-urgent');
            if (diffDays < 0) dateEl.textContent += ' (¡Atrasada!)';
            else if (diffDays === 0) dateEl.textContent += ' (¡Hoy!)';
        } else {
            dateEl.classList.add('date-normal');
        }

        // Estado visual
        const statusSelect = clone.querySelector('.task-status-update');
        statusSelect.value = task.status;
        if (task.status === 'realizada') {
            card.classList.add('status-realizada');
        }

        // Borde de prioridad según tipo
        if (task.type === 'examen' || task.type === 'proyecto') card.classList.add('priority-high');
        else if (task.type === 'deber') card.classList.add('priority-med');
        else card.classList.add('priority-low');

        // Eventos de la tarjeta
        statusSelect.addEventListener('change', (e) => {
            const index = tasks.findIndex(t => t.id === task.id);
            if (index !== -1) {
                tasks[index].status = e.target.value;
                saveTasks();
            }
        });

        clone.querySelector('.btn-edit').addEventListener('click', () => {
            editingTaskId = task.id;
            
            // Llenar el formulario con los datos
            document.getElementById('task-type').value = task.type;
            document.getElementById('task-subject').value = task.subject;
            document.getElementById('task-date').value = task.date;
            document.getElementById('task-desc').value = task.desc;
            document.getElementById('task-status').value = task.status;
            
            // Cambiar texto del botón
            document.getElementById('submit-btn').textContent = 'Guardar Cambios';
            
            // Hacer scroll hacia el formulario
            document.querySelector('.form-section').scrollIntoView({ behavior: 'smooth' });
        });

        clone.querySelector('.btn-delete').addEventListener('click', () => {
            tasks = tasks.filter(t => t.id !== task.id);
            saveTasks();
        });

        tasksContainer.appendChild(clone);
    });
}

// Iniciar app
init();

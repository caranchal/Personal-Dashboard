// tasks.js
class TasksWidget {
    constructor() {
        this.tasks = [];
        this.loading = false;
        this.nextId = 1;
    }
    
    // Загрузка задач с сервера
    async loadTasks() {
        if (!window.auth || !window.auth.isAuthenticated()) {
            throw new Error('Не авторизован');
        }
        
        this.loading = true;
        
        try {
            this.tasks = await window.auth.getTasks();
            
            // Если задач нет, создаем демо-задачи
            if (this.tasks.length === 0) {
                this.tasks = this.getDemoTasks();
                await window.auth.saveTasks(this.tasks);
            }
            
            this.nextId = Math.max(...this.tasks.map(t => t.id), 0) + 1;
            
        } catch (error) {
            console.error('Ошибка загрузки задач:', error);
            // Используем демо-задачи как запасной вариант
            this.tasks = this.getDemoTasks();
        } finally {
            this.loading = false;
        }
    }
    
    // Демо задачи (только если нет подключения к серверу)
    getDemoTasks() {
        const today = new Date();
        return [
            {
                id: 1,
                text: 'Завершить дизайн дашборда',
                completed: true,
                priority: 'high',
                created: today,
                updated: today
            },
            {
                id: 2,
                text: 'Интегрировать API погоды',
                completed: false,
                priority: 'high',
                created: today,
                updated: today
            },
            {
                id: 3,
                text: 'Добавить drag-and-drop для виджетов',
                completed: false,
                priority: 'medium',
                created: today,
                updated: today
            },
            {
                id: 4,
                text: 'Написать документацию к проекту',
                completed: false,
                priority: 'low',
                created: today,
                updated: today
            }
        ];
    }
    
    // Добавление задачи
    async addTask(text, priority = 'medium') {
        const task = {
            id: this.nextId++,
            text,
            completed: false,
            priority,
            created: new Date(),
            updated: new Date()
        };
        
        this.tasks.push(task);
        
        // Сохраняем на сервере
        if (window.auth && window.auth.isAuthenticated()) {
            try {
                await window.auth.saveTasks(this.tasks);
            } catch (error) {
                console.error('Ошибка сохранения задач:', error);
            }
        }
        
        return task;
    }
    
    // Удаление задачи
    async removeTask(id) {
        this.tasks = this.tasks.filter(task => task.id !== id);
        
        // Сохраняем на сервере
        if (window.auth && window.auth.isAuthenticated()) {
            try {
                await window.auth.saveTasks(this.tasks);
            } catch (error) {
                console.error('Ошибка сохранения задач:', error);
            }
        }
    }
    
    // Переключение статуса задачи
    async toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            task.updated = new Date();
            
            // Сохраняем на сервере
            if (window.auth && window.auth.isAuthenticated()) {
                try {
                    await window.auth.saveTasks(this.tasks);
                } catch (error) {
                    console.error('Ошибка сохранения задач:', error);
                }
            }
        }
        return task;
    }
    
    // Очистка выполненных задач
    async clearCompleted() {
        this.tasks = this.tasks.filter(task => !task.completed);
        
        // Сохраняем на сервере
        if (window.auth && window.auth.isAuthenticated()) {
            try {
                await window.auth.saveTasks(this.tasks);
            } catch (error) {
                console.error('Ошибка сохранения задач:', error);
            }
        }
    }
    
    // Получение приоритета
    getPriorityLabel(priority) {
        const labels = {
            'high': 'Важно',
            'medium': 'Средняя',
            'low': 'Низкая'
        };
        return labels[priority] || 'Средняя';
    }
    
    // Получение цвета приоритета
    getPriorityColor(priority) {
        const colors = {
            'high': '#e74c3c',
            'medium': '#f39c12',
            'low': '#3498db'
        };
        return colors[priority] || '#f39c12';
    }
    
    // Статистика задач
    getStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.completed).length;
        const pending = total - completed;
        
        return { total, completed, pending };
    }
    
    // Создание HTML виджета задач
    async createWidgetHTML() {
    // Загружаем задачи если их нет
    if (this.tasks.length === 0 && !this.loading) {
        await this.loadTasks();
    }
    
    const stats = this.getStats();
    
    // Возвращаем строку напрямую, а не Promise
    const html = `
        <div class="widget tasks-widget" data-widget-type="tasks">
            <div class="widget-header">
                <div class="widget-title">
                    <i class="fas fa-tasks"></i>
                    <h3>Мои задачи</h3>
                </div>
                <div class="widget-actions">
                    <button class="widget-action clear-btn" title="Очистить выполненные">
                        <i class="fas fa-trash"></i>
                    </button>
                    <button class="widget-action refresh-btn" title="Обновить">
                        <i class="fas fa-sync-alt"></i>
                    </button>
                </div>
            </div>
            <div class="widget-content">
                ${this.loading ? `
                    <div class="loading">
                        <div class="spinner"></div>
                    </div>
                ` : `
                    <div class="tasks-stats">
                        <div class="stat-item">
                            <div class="stat-value">${stats.total}</div>
                            <div class="stat-label">Всего</div>
                        </div>
                        <div class="stat-item">
                            <div class="stat-value">${stats.completed}</div>
                            <div class="stat-label">Выполнено</div>
                        </div>
                        <div class="stat-item">
                            <div class="stat-value">${stats.pending}</div>
                            <div class="stat-label">Осталось</div>
                        </div>
                    </div>
                    
                    <div class="tasks-list">
                        ${this.tasks.length > 0 ? 
                            this.tasks.map(task => `
                                <div class="task" data-task-id="${task.id}">
                                    <div class="task-checkbox ${task.completed ? 'checked' : ''}">
                                        ${task.completed ? '<i class="fas fa-check"></i>' : ''}
                                    </div>
                                    <div class="task-text ${task.completed ? 'completed' : ''}">
                                        ${task.text}
                                    </div>
                                    <div class="task-priority" style="color: ${this.getPriorityColor(task.priority)}; 
                                         background: ${this.getPriorityColor(task.priority)}20;">
                                        ${this.getPriorityLabel(task.priority)}
                                    </div>
                                </div>
                            `).join('') :
                            `<p style="text-align: center; color: var(--text-light); padding: 20px;">
                                Нет задач. Добавьте первую задачу!
                            </p>`
                        }
                    </div>
                    
                    <div class="add-task">
                        <input type="text" 
                               class="task-input" 
                               placeholder="Добавить новую задачу..." 
                               maxlength="100">
                        <div class="priority-selector">
                            <label>Приоритет:</label>
                            <select class="priority-select">
                                <option value="high">Важно</option>
                                <option value="medium" selected>Средняя</option>
                                <option value="low">Низкая</option>
                            </select>
                        </div>
                    </div>
                `}
            </div>
        </div>
    `;
    
    return html; // Просто возвращаем строку
}
    
    // Обновление виджета
    async updateWidget() {
        await this.loadTasks();
        return await this.createWidgetHTML();
    }
}
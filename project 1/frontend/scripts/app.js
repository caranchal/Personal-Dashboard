// Основной модуль приложения
class PersonalDashboard {
    constructor() {
        this.widgets = [];
        this.currentTheme = 'light';
        this.settings = this.loadSettings();
        this.initialize();
    }
    
    // Проверка конфигурации API
    checkApiConfiguration() {

    
    return true;
}
    
    // Показать ошибку конфигурации
    showApiConfigError() {
        const container = document.querySelector('.container');
        if (!container) return;
        
        container.innerHTML = `
            <div class="config-error">
                <h2><i class="fas fa-exclamation-triangle"></i> Требуется настройка API</h2>
                <p>Для работы дашборда необходимо настроить API ключи:</p>
                <ul>
                    <li>OpenWeatherMap API ключ для погоды</li>
                    <li>ExchangeRate API ключ для курсов валют</li>
                </ul>
                <p>Откройте файл <code>config.js</code> и добавьте свои API ключи.</p>
                <div class="config-links">
                    <a href="https://openweathermap.org/api" target="_blank" class="btn">
                        <i class="fas fa-cloud-sun"></i> Получить ключ погоды
                    </a>
                    <a href="https://www.exchangerate-api.com/" target="_blank" class="btn">
                        <i class="fas fa-chart-line"></i> Получить ключ валют
                    </a>
                </div>
            </div>
        `;
    }
    async refreshWidgetsBasedOnSettings() {
    // Обновляем существующие виджеты с новыми настройками
    for (const widget of this.widgets) {
        if (widget instanceof WeatherWidget) {
            widget.city = this.settings.city;
        } else if (widget instanceof FinanceWidget) {
            widget.baseCurrency = this.settings.baseCurrency;
        }
    }
    
    // Перерендерим виджеты
    await this.renderWidgets();
}
    
    // Инициализация приложения
    async initialize() {
        console.log('Инициализация персонального дашборда...');
        
        // Проверяем конфигурацию API
        if (!this.checkApiConfiguration()) {
            this.showApiConfigError();
            return;
        }
        
        // Проверяем авторизацию
        if (!window.auth || !window.auth.isAuthenticated()) {
            this.showLoginScreen();
            return;
        }
        
        // Проверяем токен
        const isAuthenticated = await window.auth.checkAuth();
        if (!isAuthenticated) {
            this.showLoginScreen();
            return;
        }
        
        // Загружаем пользователя
        this.user = window.auth.user;
        
        // Получаем настройки с сервера
        try {
            const settingsResponse = await window.auth.getSettings();
            this.settings = settingsResponse.settings || this.loadSettings();
        } catch (error) {
            console.error('Ошибка загрузки настроек:', error);
            this.settings = this.loadSettings();
        }
        
        // Показываем интерфейс
        this.showDashboard();
        
        // Инициализируем виджеты
        await this.initializeWidgets();
        
        // Обновляем время
        this.updateTime();
        setInterval(() => this.updateTime(), 60000);
        
        // Настраиваем события
        this.setupEventListeners();
        
        console.log('Приложение инициализировано для пользователя:', this.user.email);
    }
    
    // Загрузка настроек
    showLoginScreen() {
        const container = document.querySelector('.container');
        if (!container) return;
        
        container.innerHTML = `
            <div class="login-screen">
                <div class="login-message">
                    <h2><i class="fas fa-lock"></i> Требуется авторизация</h2>
                    <p>Для доступа к персональному дашборду необходимо войти в систему.</p>
                    <div class="login-actions">
                        <a href="login.html" class="btn btn-primary">
                            <i class="fas fa-sign-in-alt"></i> Войти
                        </a>
                        <a href="register.html" class="btn btn-secondary">
                            <i class="fas fa-user-plus"></i> Зарегистрироваться
                        </a>
                    </div>
                </div>
            </div>
        `;
        
        // Добавляем стили для экрана входа
        const style = document.createElement('style');
        style.textContent = `
            .login-screen {
                display: flex;
                justify-content: center;
                align-items: center;
                min-height: 80vh;
                padding: 20px;
            }
            
            .login-message {
                background: rgba(255, 255, 255, 0.95);
                padding: 40px;
                border-radius: 20px;
                text-align: center;
                max-width: 500px;
                box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
            }
            
            .login-message h2 {
                color: #667eea;
                margin-bottom: 15px;
            }
            
            .login-message p {
                color: #666;
                margin-bottom: 30px;
                font-size: 16px;
                line-height: 1.5;
            }
            
            .login-actions {
                display: flex;
                gap: 15px;
                justify-content: center;
            }
            
            .login-actions .btn {
                padding: 12px 24px;
                min-width: 150px;
            }
        `;
        document.head.appendChild(style);
    }
    
    // Показать дашборд
    showDashboard() {
        // Обновляем информацию о пользователе в шапке
        const userInfo = document.querySelector('.user-info');
        if (userInfo && this.user) {
            userInfo.innerHTML = `
                <div class="avatar">${this.user.username.charAt(0).toUpperCase()}</div>
                <div>
                    <p class="user-name">${this.user.username}</p>
                    <p class="user-email">${this.user.email}</p>
                    <button class="logout-btn" style="color: #667eea; background: none; border: none; cursor: pointer; font-size: 12px;">
                        <i class="fas fa-sign-out-alt"></i> Выйти
                    </button>
                </div>
            `;
            
            // Добавляем обработчик выхода
            userInfo.querySelector('.logout-btn').addEventListener('click', () => {
                window.auth.logout();
            });
        }
        
        // Обновляем название дашборда
        const dashboardName = document.getElementById('dashboard-name');
        if (dashboardName) {
            dashboardName.textContent = `Дашборд ${this.user.username}`;
        }
    }
    
    // Загрузка настроек
    loadSettings() {
        if (this.user && this.user.settings) {
            return this.user.settings;
        }
        
        try {
            const saved = localStorage.getItem('dashboard-settings');
            if (saved) {
                return JSON.parse(saved);
            }
        } catch (e) {
            console.error('Ошибка загрузки настроек:', e);
        }
        
        // Настройки по умолчанию
        return {
            theme: 'light',
            widgets: ['weather', 'finance', 'tasks', 'calendar'],
            city: 'Moscow',
            baseCurrency: 'RUB'
        };
    }
    // Сохранение настроек
    async saveSettings() {
        try {
            // Сохраняем локально
            localStorage.setItem('dashboard-settings', JSON.stringify(this.settings));
            
            // Сохраняем на сервере
            if (window.auth && window.auth.isAuthenticated()) {
                await window.auth.updateSettings(this.settings);
            }
            
            return true;
        } catch (e) {
            console.error('Ошибка сохранения настроек:', e);
            return false;
        }
    }
    
    // Инициализация виджетов
    async initializeWidgets() {
        const grid = document.getElementById('dashboard-grid');
        
        // Очищаем сетку
        grid.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
        
        // Создаем виджеты на основе настроек
        this.widgets = [];
        
        for (const widgetType of this.settings.widgets) {
            try {
                await this.createWidget(widgetType);
            } catch (error) {
                console.error(`Ошибка создания виджета ${widgetType}:`, error);
            }
        }
        
        // Обновляем сетку
        this.renderWidgets();
    }
    
    // Создание виджета
    async createWidget(type) {
        let widget;
        
        switch (type) {
            case 'weather':
                widget = new WeatherWidget(this.settings.city);
                await widget.fetchWeather();
                break;
                
            case 'finance':
                widget = new FinanceWidget(this.settings.baseCurrency);
                await widget.fetchExchangeRates();
                break;
                
            case 'calendar':
                widget = new CalendarWidget();
                break;
                
            case 'tasks':
                widget = new TasksWidget();
                break;
                
            case 'news':
                // TODO: Реализовать виджет новостей
                break;
                
            case 'quote':
                // TODO: Реализовать виджет цитат
                break;
                
            default:
                console.warn(`Неизвестный тип виджета: ${type}`);
                return;
        }
        
        widget.type = type;
        this.widgets.push(widget);
    }
    
    // Отображение виджетов
    async renderWidgets() {
    const grid = document.getElementById('dashboard-grid');
    
    if (this.widgets.length === 0) {
        grid.innerHTML = `
            <div class="message warning" style="grid-column: 1 / -1;">
                <i class="fas fa-exclamation-circle"></i>
                <p>Нет виджетов для отображения. Добавьте виджеты через панель управления.</p>
            </div>
        `;
        return;
    }
    
    // Рендерим виджеты последовательно
    let html = '';
    for (const widget of this.widgets) {
        try {
            if (typeof widget.createWidgetHTML === 'function') {
                // Вызываем метод и ждем результат, если он Promise
                const widgetHtml = await widget.createWidgetHTML();
                html += widgetHtml;
            }
        } catch (error) {
            console.error('Ошибка рендеринга виджета:', error);
            html += `<div class="widget error-widget">
                        <div class="widget-header">
                            <h3>Ошибка виджета</h3>
                        </div>
                        <div class="widget-content">
                            <p>${error.message}</p>
                        </div>
                    </div>`;
        }
    }
    
    grid.innerHTML = html;
    
    // Добавляем обработчики событий для виджетов
    this.setupWidgetEvents();
}
    
    // Настройка обработчиков событий
    setupEventListeners() {
        // Кнопка добавления виджета
        document.getElementById('add-widget-btn').addEventListener('click', () => {
            this.showAddWidgetModal();
        });
        
        // Кнопка настроек
        document.getElementById('settings-btn').addEventListener('click', () => {
            this.showSettingsModal();
        });
        
        // Кнопка обновления
        document.getElementById('refresh-btn').addEventListener('click', () => {
            this.refreshAllWidgets();
        });
        
        // Ссылки в подвале
        document.getElementById('add-widget-link').addEventListener('click', (e) => {
            e.preventDefault();
            this.showAddWidgetModal();
        });
        
        document.getElementById('settings-link').addEventListener('click', (e) => {
            e.preventDefault();
            this.showSettingsModal();
        });
        
        // Закрытие модальных окон
        document.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', () => {
                this.closeAllModals();
            });
        });
        
        // Сохранение настроек
        document.getElementById('save-settings').addEventListener('click', () => {
            this.saveSettingsFromModal();
        });
        
        // Закрытие настроек
        document.getElementById('close-settings').addEventListener('click', () => {
            this.closeAllModals();
        });
        
        // Выбор темы
        document.querySelectorAll('.theme-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                
                const theme = e.target.dataset.theme;
                if (theme === 'auto') {
                    this.setTheme(this.detectPreferredTheme());
                } else {
                    this.setTheme(theme);
                }
            });
        });
        
        // Обновление города для погоды
        document.getElementById('weather-city').addEventListener('change', (e) => {
            this.settings.city = e.target.value;
        });
        
        // Обновление базовой валюты
        document.getElementById('base-currency').addEventListener('change', (e) => {
            this.settings.baseCurrency = e.target.value;
        });
        
        // Закрытие модальных окон по клику вне контента
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeAllModals();
                }
            });
        });
        
        // Обновление времени
        setInterval(() => this.updateTime(), 60000);
    }
    
    // Настройка событий виджетов
    setupWidgetEvents() {
        // Кнопки обновления в виджетах
        document.querySelectorAll('.refresh-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const widgetElement = e.target.closest('.widget');
                const widgetType = widgetElement.dataset.widgetType;
                
                if (widgetType) {
                    await this.refreshWidget(widgetType);
                }
            });
        });
        
        // Кнопки настроек в виджетах
        document.querySelectorAll('.settings-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const widgetElement = e.target.closest('.widget');
                const widgetType = widgetElement.dataset.widgetType;
                
                alert(`Настройки для ${widgetType} (в разработке)`);
            });
        });
        
        // Кнопки повтора при ошибках
        document.querySelectorAll('.retry-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const widgetElement = e.target.closest('.widget');
                const widgetType = widgetElement.dataset.widgetType;
                
                if (widgetType) {
                    await this.refreshWidget(widgetType);
                }
            });
        });
        
        // Задачи: переключение статуса
        document.querySelectorAll('.task-checkbox').forEach(checkbox => {
            checkbox.addEventListener('click', (e) => {
                const taskId = parseInt(e.target.closest('.task').dataset.taskId);
                const tasksWidget = this.widgets.find(w => w instanceof TasksWidget);
                
                if (tasksWidget) {
                    tasksWidget.toggleTask(taskId);
                    this.refreshWidget('tasks');
                }
            });
        });
        
        // Задачи: добавление новой
        document.querySelectorAll('.task-input').forEach(input => {
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter' && e.target.value.trim()) {
                    const priority = e.target.closest('.add-task').querySelector('.priority-select').value;
                    const tasksWidget = this.widgets.find(w => w instanceof TasksWidget);
                    
                    if (tasksWidget) {
                        tasksWidget.addTask(e.target.value.trim(), priority);
                        e.target.value = '';
                        this.refreshWidget('tasks');
                    }
                }
            });
        });
        
        // Календарь: навигация
        document.querySelectorAll('.prev-month').forEach(btn => {
            btn.addEventListener('click', () => {
                const calendarWidget = this.widgets.find(w => w instanceof CalendarWidget);
                if (calendarWidget) {
                    calendarWidget.prevMonth();
                    this.refreshWidget('calendar');
                }
            });
        });
        
        document.querySelectorAll('.next-month').forEach(btn => {
            btn.addEventListener('click', () => {
                const calendarWidget = this.widgets.find(w => w instanceof CalendarWidget);
                if (calendarWidget) {
                    calendarWidget.nextMonth();
                    this.refreshWidget('calendar');
                }
            });
        });
        
        document.querySelectorAll('.today-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const calendarWidget = this.widgets.find(w => w instanceof CalendarWidget);
                if (calendarWidget) {
                    calendarWidget.goToToday();
                    this.refreshWidget('calendar');
                }
            });
        });
        
        // Финансы: изменение базовой валюты
        document.querySelectorAll('.base-currency-selector').forEach(select => {
            select.addEventListener('change', async (e) => {
                this.settings.baseCurrency = e.target.value;
                this.saveSettings();
                await this.refreshWidget('finance');
            });
        });
    }
    
    // Обновление виджета
    async refreshWidget(type) {
        const widget = this.widgets.find(w => w.type === type);
        if (!widget || !widget.updateWidget) return;
        
        try {
            const newHTML = await widget.updateWidget();
            const widgetElement = document.querySelector(`[data-widget-type="${type}"]`);
            
            if (widgetElement) {
                widgetElement.outerHTML = newHTML;
                this.setupWidgetEvents();
                this.updateLastUpdatedTime();
            }
        } catch (error) {
            console.error(`Ошибка обновления виджета ${type}:`, error);
            this.showMessage(`Ошибка обновления ${type}`, 'error');
        }
    }
    
    // Обновление всех виджетов
    async refreshAllWidgets() {
        const refreshBtn = document.getElementById('refresh-btn');
        const originalText = refreshBtn.innerHTML;
        
        refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Обновление...';
        refreshBtn.disabled = true;
        
        try {
            for (const widget of this.widgets) {
                if (widget.updateWidget) {
                    await widget.updateWidget();
                }
            }
            
            this.renderWidgets();
            this.updateLastUpdatedTime();
            this.showMessage('Все виджеты обновлены', 'success');
            
        } catch (error) {
            console.error('Ошибка обновления виджетов:', error);
            this.showMessage('Ошибка обновления', 'error');
        } finally {
            refreshBtn.innerHTML = originalText;
            refreshBtn.disabled = false;
        }
    }
    
    // Показать модальное окно добавления виджетов
    showAddWidgetModal() {
        const modal = document.getElementById('add-widget-modal');
        const gallery = modal.querySelector('.widgets-gallery');
        
        const availableWidgets = [
            { id: 'weather', name: 'Погода', icon: 'fa-cloud-sun', description: 'Текущая погода и прогноз' },
            { id: 'finance', name: 'Финансы', icon: 'fa-chart-line', description: 'Курсы валют и криптовалют' },
            { id: 'calendar', name: 'Календарь', icon: 'fa-calendar-alt', description: 'События и планирование' },
            { id: 'tasks', name: 'Задачи', icon: 'fa-tasks', description: 'Список дел и продуктивность' },
            { id: 'news', name: 'Новости', icon: 'fa-newspaper', description: 'Последние новости' },
            { id: 'quote', name: 'Цитата дня', icon: 'fa-quote-left', description: 'Мотивационные цитаты' },
            { id: 'stats', name: 'Статистика', icon: 'fa-chart-pie', description: 'Аналитика дашборда' }
        ];
        
        gallery.innerHTML = availableWidgets.map(widget => {
            const isAdded = this.settings.widgets.includes(widget.id);
            
            return `
                <div class="widget-card" data-widget-id="${widget.id}">
                    <h4><i class="fas ${widget.icon}"></i> ${widget.name}</h4>
                    <p>${widget.description}</p>
                    <button class="btn ${isAdded ? 'btn-secondary' : 'btn-primary'} add-widget-card-btn"
                            ${isAdded ? 'disabled' : ''}>
                        ${isAdded ? 'Добавлено' : 'Добавить'}
                    </button>
                </div>
            `;
        }).join('');
        
        // Обработчики для добавления виджетов
        document.querySelectorAll('.add-widget-card-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const card = e.target.closest('.widget-card');
                const widgetId = card.dataset.widgetId;
                
                if (!this.settings.widgets.includes(widgetId)) {
                    this.settings.widgets.push(widgetId);
                    this.saveSettings();
                    
                    await this.createWidget(widgetId);
                    this.renderWidgets();
                    
                    this.closeAllModals();
                    this.showMessage(`Виджет "${widgetId}" добавлен`, 'success');
                }
            });
        });
        
        modal.classList.add('active');
    }
    
    // Показать модальное окно настроек
    showSettingsModal() {
        const modal = document.getElementById('settings-modal');
        
        // Заполняем текущие значения
        document.getElementById('weather-city').value = this.settings.city || 'Moscow';
        document.getElementById('base-currency').value = this.settings.baseCurrency || 'RUB';
        
        // Устанавливаем активную тему
        document.querySelectorAll('.theme-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.theme === this.settings.theme) {
                btn.classList.add('active');
            }
        });
        
        modal.classList.add('active');
    }
    
    // Закрыть все модальные окна
    closeAllModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.remove('active');
        });
    }
    
    // Сохранение настроек из модального окна
   async saveSettingsFromModal() {
        this.settings.city = document.getElementById('weather-city').value;
        this.settings.baseCurrency = document.getElementById('base-currency').value;
        
        const activeThemeBtn = document.querySelector('.theme-btn.active');
        if (activeThemeBtn) {
            const theme = activeThemeBtn.dataset.theme;
            this.settings.theme = theme === 'auto' ? this.detectPreferredTheme() : theme;
            this.setTheme(this.settings.theme);
        }
        
        await this.saveSettings();
        
        // Обновляем виджеты
        this.refreshWidgetsBasedOnSettings();
        
        this.closeAllModals();
        this.showMessage('Настройки сохранены', 'success');
    }

    
    // Установка темы
    setTheme(theme) {
        this.currentTheme = theme;
        document.body.classList.remove('dark-theme', 'light-theme');
        
        if (theme === 'dark' || (theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
            document.body.classList.add('dark-theme');
        } else {
            document.body.classList.add('light-theme');
        }
        
        // Сохраняем тему в настройках, если она выбрана явно
        if (theme !== 'auto') {
            this.settings.theme = theme;
            this.saveSettings();
        }
    }
    
    // Определение предпочтительной темы системы
    detectPreferredTheme() {
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    
    // Обновление времени
    updateTime() {
        const now = new Date();
        const timeString = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
        const dateString = now.toLocaleDateString('ru-RU', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });
        
        document.getElementById('current-time').textContent = timeString;
    }
    
    // Обновление времени последнего обновления
    updateLastUpdatedTime() {
        const now = new Date();
        const timeString = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
        document.getElementById('last-updated-time').textContent = timeString;
    }
    
    // Проверка статуса API
    async checkApiStatus() {
        const statusElement = document.getElementById('api-status');
        
        try {
            // Проверяем доступность погодного API
            const weatherUrl = `${CONFIG.WEATHER_API_URL}?q=Moscow&appid=${CONFIG.WEATHER_API_KEY}`;
            await fetch(weatherUrl, { method: 'HEAD' });
            
            statusElement.textContent = 'Все API доступны';
            statusElement.style.color = 'var(--success-color)';
            
        } catch (error) {
            statusElement.textContent = 'Некоторые API недоступны';
            statusElement.style.color = 'var(--warning-color)';
        }
    }
    
    // Показать сообщение
    showMessage(text, type = 'info') {
        // Создаем элемент сообщения
        const message = document.createElement('div');
        message.className = `message ${type}`;
        message.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-triangle' : 'info-circle'}"></i>
            <p>${text}</p>
        `;
        
        // Добавляем в контейнер
        const container = document.querySelector('.container');
        container.insertBefore(message, container.firstChild);
        
        // Удаляем через 5 секунд
        setTimeout(() => {
            message.remove();
        }, 5000);
    }
    
    
}

document.addEventListener('DOMContentLoaded', () => {
    // Загружаем модуль авторизации
    if (!window.auth) {
        window.auth = new Auth();
    }
    
    // Инициализируем приложение
    window.dashboard = new PersonalDashboard();
});

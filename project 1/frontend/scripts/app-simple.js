// app-simple.js - упрощенная версия
document.addEventListener('DOMContentLoaded', async function() {
    console.log('Запускаем упрощенный дашборд...');
    
    // Проверяем авторизацию
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (!token || !user) {
        console.log('Пользователь не авторизован, показываем приветствие');
        showGuestView();
        return;
    }
    
    // Пользователь авторизован
    try {
        const userData = JSON.parse(user);
        showUserInfo(userData);
        await loadWidgets(userData);
    } catch (error) {
        console.error('Ошибка:', error);
        showGuestView();
    }
});

function showGuestView() {
    document.getElementById('loading-message').style.display = 'none';
    document.getElementById('guest-message').style.display = 'block';
    
    // Скрываем кнопки управления
    ['add-widget-btn', 'refresh-btn', 'settings-btn'].forEach(id => {
        const btn = document.getElementById(id);
        if (btn) btn.style.display = 'none';
    });
}

function showUserInfo(user) {
    // Обновляем информацию о пользователе
    const userInfo = document.querySelector('.user-info');
    if (userInfo) {
        userInfo.innerHTML = `
            <div class="user-avatar">
                <div class="avatar">${user.username ? user.username.charAt(0).toUpperCase() : 'U'}</div>
                <div class="user-details">
                    <p class="user-name">${user.username || 'Пользователь'}</p>
                    <p class="user-email">${user.email || ''}</p>
                    <button class="logout-btn" onclick="logout()" style="color: #667eea; background: none; border: none; cursor: pointer; font-size: 12px;">
                        <i class="fas fa-sign-out-alt"></i> Выйти
                    </button>
                </div>
            </div>
        `;
    }
    
    // Показываем дашборд
    document.getElementById('loading-message').style.display = 'none';
    document.getElementById('guest-message').style.display = 'none';
    document.getElementById('dashboard-grid').style.display = 'grid';
}

async function loadWidgets(user) {
    const grid = document.getElementById('dashboard-grid');
    
    // Настройки по умолчанию
    const settings = user.settings || {
        widgets: ['weather', 'finance', 'tasks', 'calendar'],
        city: 'Moscow',
        baseCurrency: 'RUB'
    };
    
    console.log('Загружаем виджеты:', settings.widgets);
    
    // Создаем виджеты
    let html = '';
    
    for (const widgetType of settings.widgets) {
        try {
            const widgetHtml = await createWidgetHtml(widgetType, settings);
            html += widgetHtml;
        } catch (error) {
            console.error(`Ошибка создания виджета ${widgetType}:`, error);
            html += `
                <div class="widget error-widget">
                    <div class="widget-header">
                        <h3>${widgetType}</h3>
                    </div>
                    <div class="widget-content">
                        <p>Ошибка загрузки</p>
                    </div>
                </div>
            `;
        }
    }
    
    grid.innerHTML = html;
    console.log('Виджеты загружены');
}

async function createWidgetHtml(type, settings) {
    switch (type) {
        case 'weather':
            const weatherWidget = new WeatherWidget(settings.city);
            await weatherWidget.fetchWeather();
            return weatherWidget.createWidgetHTML();
            
        case 'finance':
            const financeWidget = new FinanceWidget(settings.baseCurrency);
            await financeWidget.fetchExchangeRates();
            return financeWidget.createWidgetHTML();
            
        case 'calendar':
            const calendarWidget = new CalendarWidget();
            await calendarWidget.loadEvents();
            return calendarWidget.createWidgetHTML();
            
        case 'tasks':
            const tasksWidget = new TasksWidget();
            await tasksWidget.loadTasks();
            return tasksWidget.createWidgetHTML();
            
        default:
            return `
                <div class="widget">
                    <div class="widget-header">
                        <h3>${type}</h3>
                    </div>
                    <div class="widget-content">
                        <p>Виджет в разработке</p>
                    </div>
                </div>
            `;
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.reload();
}

// Глобальные функции
window.logout = logout;
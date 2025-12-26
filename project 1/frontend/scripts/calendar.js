// calendar.js
class CalendarWidget {
    constructor() {
        this.currentDate = new Date();
        this.events = [];
        this.loading = false;
        this.nextId = 1;
    }
    
    // Загрузка событий с сервера
    async loadEvents() {
        if (!window.auth || !window.auth.isAuthenticated()) {
            throw new Error('Не авторизован');
        }
        
        this.loading = true;
        
        try {
            this.events = await window.auth.getEvents();
            
            // Если событий нет, создаем демо-события
            if (this.events.length === 0) {
                this.events = this.getDemoEvents();
                await window.auth.saveEvents(this.events);
            }
            
            this.nextId = Math.max(...this.events.map(e => e.id), 0) + 1;
            
        } catch (error) {
            console.error('Ошибка загрузки событий:', error);
            // Используем демо-события как запасной вариант
            this.events = this.getDemoEvents();
        } finally {
            this.loading = false;
        }
    }
    
    // Демо события (только если нет подключения к серверу)
    getDemoEvents() {
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        const nextWeek = new Date(today);
        nextWeek.setDate(nextWeek.getDate() + 7);
        
        return [
            {
                id: 1,
                title: 'Встреча с командой',
                date: tomorrow,
                time: '15:00',
                color: '#667eea',
                description: 'Обсуждение проекта'
            },
            {
                id: 2,
                title: 'Презентация проекта',
                date: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 3),
                time: '11:00',
                color: '#2ecc71',
                description: 'Демонстрация клиенту'
            },
            {
                id: 3,
                title: 'Техническое собеседование',
                date: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 5),
                time: '14:30',
                color: '#f39c12',
                description: 'Кандидат на позицию разработчика'
            }
        ];
    }
    
    // Добавление события
    async addEvent(eventData) {
        const event = {
            id: this.nextId++,
            ...eventData,
            date: eventData.date || new Date()
        };
        
        this.events.push(event);
        
        // Сохраняем на сервере
        if (window.auth && window.auth.isAuthenticated()) {
            try {
                await window.auth.saveEvents(this.events);
            } catch (error) {
                console.error('Ошибка сохранения событий:', error);
            }
        }
        
        return event;
    }
    
    // Удаление события
    async removeEvent(id) {
        this.events = this.events.filter(event => event.id !== id);
        
        // Сохраняем на сервере
        if (window.auth && window.auth.isAuthenticated()) {
            try {
                await window.auth.saveEvents(this.events);
            } catch (error) {
                console.error('Ошибка сохранения событий:', error);
            }
        }
    }
    
    // Получение названия месяца
    getMonthName(month) {
        const months = [
            'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
            'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
        ];
        return months[month];
    }
    
    // Получение дней месяца
    getDaysInMonth(year, month) {
        return new Date(year, month + 1, 0).getDate();
    }
    
    // Получение первого дня месяца
    getFirstDayOfMonth(year, month) {
        return new Date(year, month, 1).getDay();
    }
    
    // Форматирование даты
    formatDate(date) {
        return date.toLocaleDateString('ru-RU', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }
    
    // Проверка, является ли день сегодняшним
    isToday(date) {
        const today = new Date();
        return date.getDate() === today.getDate() &&
               date.getMonth() === today.getMonth() &&
               date.getFullYear() === today.getFullYear();
    }
    
    // Проверка, есть ли события в день
    hasEvents(date) {
        return this.events.some(event => 
            event.date.getDate() === date.getDate() &&
            event.date.getMonth() === date.getMonth() &&
            event.date.getFullYear() === date.getFullYear()
        );
    }
    
    // Получение событий на день
    getEventsForDay(date) {
        return this.events.filter(event =>
            event.date.getDate() === date.getDate() &&
            event.date.getMonth() === date.getMonth() &&
            event.date.getFullYear() === date.getFullYear()
        );
    }
    
    // Создание HTML календаря
    async createWidgetHTML() {
    // Загружаем события если их нет
    if (this.events.length === 0 && !this.loading) {
        await this.loadEvents();
    }
    
    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();
    const daysInMonth = this.getDaysInMonth(year, month);
    const firstDay = this.getFirstDayOfMonth(year, month);
    
    // Корректировка для русского календаря (понедельник - первый день)
    let firstDayIndex = firstDay === 0 ? 6 : firstDay - 1;
    
    // Создаем дни месяца
    let days = [];
    
    // Пустые дни в начале месяца
    for (let i = 0; i < firstDayIndex; i++) {
        days.push('<div class="calendar-day empty"></div>');
    }
    
    // Дни месяца
    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);
        const isToday = this.isToday(date);
        const hasEvents = this.hasEvents(date);
        
        let className = 'calendar-day';
        if (isToday) className += ' today';
        if (hasEvents) className += ' event';
        
        days.push(`<div class="${className}" data-day="${day}">${day}</div>`);
    }
    
    // События на ближайшие дни
    const upcomingEvents = this.events
        .filter(event => event.date >= new Date())
        .sort((a, b) => a.date - b.date)
        .slice(0, 3);
    
    // Убедитесь, что мы возвращаем строку, а не Promise
    const html = `
        <div class="widget calendar-widget" data-widget-type="calendar">
            <div class="widget-header">
                <div class="widget-title">
                    <i class="fas fa-calendar-alt"></i>
                    <h3>Календарь</h3>
                </div>
                <div class="widget-actions">
                    <button class="widget-action prev-month" title="Предыдущий месяц">
                        <i class="fas fa-chevron-left"></i>
                    </button>
                    <button class="widget-action next-month" title="Следующий месяц">
                        <i class="fas fa-chevron-right"></i>
                    </button>
                </div>
            </div>
            <div class="widget-content">
                ${this.loading ? `
                    <div class="loading">
                        <div class="spinner"></div>
                    </div>
                ` : `
                    <div class="calendar-header">
                        <div class="month-year">${this.getMonthName(month)} ${year}</div>
                        <div>
                            <button class="nav-btn today-btn">Сегодня</button>
                        </div>
                    </div>
                    
                    <div class="calendar-grid">
                        <div class="calendar-day header">Пн</div>
                        <div class="calendar-day header">Вт</div>
                        <div class="calendar-day header">Ср</div>
                        <div class="calendar-day header">Чт</div>
                        <div class="calendar-day header">Пт</div>
                        <div class="calendar-day header">Сб</div>
                        <div class="calendar-day header">Вс</div>
                        ${days.join('')}
                    </div>
                    
                    <div class="events-list">
                        <h4>Ближайшие события:</h4>
                        ${upcomingEvents.length > 0 ? 
                            upcomingEvents.map(event => `
                                <div class="event-item">
                                    <div class="event-dot" style="background: ${event.color}"></div>
                                    <div class="event-title">${event.title}</div>
                                    <div class="event-time">${event.date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })} ${event.time}</div>
                                </div>
                            `).join('') :
                            `<p style="color: var(--text-light); text-align: center; padding: 10px;">
                                Нет предстоящих событий
                            </p>`
                        }
                    </div>
                    
                    <div class="calendar-footer">
                        <p><i class="fas fa-info-circle"></i> ${this.formatDate(new Date())}</p>
                    </div>
                `}
            </div>
        </div>
    `;
    
    return html; // Просто возвращаем строку
}
    
    // Обновление календаря
    async updateWidget() {
        await this.loadEvents();
        return await this.createCalendarHTML();
    }
    
    // Переход к следующему месяцу
    async nextMonth() {
        this.currentDate.setMonth(this.currentDate.getMonth() + 1);
        return await this.createCalendarHTML();
    }
    
    // Переход к предыдущему месяцу
    async prevMonth() {
        this.currentDate.setMonth(this.currentDate.getMonth() - 1);
        return await this.createCalendarHTML();
    }
    
    // Переход к сегодняшнему дню
    async goToToday() {
        this.currentDate = new Date();
        return await this.createCalendarHTML();
    }
}
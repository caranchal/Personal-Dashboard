// weather.js - упрощенная и рабочая версия
class WeatherWidget {
    constructor(city = 'Krasnoyarsk') {
        this.city = 'Krasnoyarsk';
        this.data = null;
        this.isLoading = false;
        this.cacheDuration = 30 * 60 * 1000; // 30 минут кэша
        this.lastFetchTime = 0;
        this.useDemoData = true; // По умолчанию используем демо-данные
    }
    
    // Получение данных о погоде
    async fetchWeather() {
        const now = Date.now();
        
        // Проверяем кэш
        const cached = this.loadFromLocalStorage();
        if (cached && now - this.lastFetchTime < this.cacheDuration) {
            this.data = cached;
            return this.data;
        }
        
        this.isLoading = true;
        
        try {
            // Проверяем наличие API ключа
            const CONFIG = window.CONFIG || {};
            const apiKey = "a77f215b88a30f988ae94d6c846d00c1";
            
            // Проверяем, валиден ли ключ
            /*const isValidKey = apiKey && 
                              !apiKey.includes('ваш_ключ') && 
                              !apiKey.includes('ключ_погоды') && 
                              apiKey.length > 20;
            
            if (!isValidKey) {
                console.log('⚠️ Используем демо-данные погоды (API ключ не настроен)');
                this.useDemoData = true;
                this.data = this.getDemoWeather();
                this.lastFetchTime = now;
                this.isLoading = false;
                this.saveToLocalStorage();
                return this.data;
            }*/
            
            console.log('Пытаемся загрузить погоду с API...');
            
            // Пробуем загрузить с API
            try {
                // Текущая погода
                const currentUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(this.city)}&appid=${apiKey}&units=metric&lang=ru`;
                console.log('Запрос к API:', currentUrl.substring(0, 60) + '...');
                
                const response = await fetch(currentUrl);
                
                if (!response.ok) {
                    throw new Error(`API ошибка: ${response.status}`);
                }
                
                const currentData = await response.json();
                
                // Прогноз (может не работать в бесплатном тарифе)
                let forecastData = null;
                try {
                    const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(this.city)}&appid=${apiKey}&units=metric&lang=ru&cnt=8`;
                    const forecastResponse = await fetch(forecastUrl);
                    
                    if (forecastResponse.ok) {
                        forecastData = await forecastResponse.json();
                    }
                } catch (forecastError) {
                    console.warn('Не удалось загрузить прогноз:', forecastError);
                }
                
                this.data = {
                    current: this.processCurrentWeather(currentData),
                    forecast: forecastData ? this.processForecast(forecastData) : this.getDemoForecast(),
                    source: 'api'
                };
                
                this.useDemoData = false;
                console.log('✅ Данные погоды успешно загружены с API');
                
            } catch (apiError) {
                console.warn('Ошибка API, используем демо-данные:', apiError.message);
                this.data = this.getDemoWeather();
                this.useDemoData = true;
            }
            
            this.lastFetchTime = now;
            this.isLoading = false;
            
            // Кэшируем
            this.saveToLocalStorage();
            
            return this.data;
            
        } catch (error) {
            console.error('Критическая ошибка:', error);
            this.data = this.getDemoWeather();
            this.useDemoData = true;
            this.lastFetchTime = now;
            this.isLoading = false;
            return this.data;
        }
    }
    
    // Обработка текущей погоды
    processCurrentWeather(data) {
        return {
            temp: Math.round(data.main.temp),
            feels_like: Math.round(data.main.feels_like),
            humidity: data.main.humidity,
            pressure: Math.round(data.main.pressure * 0.75),
            wind_speed: Math.round(data.wind.speed),
            wind_direction: this.getWindDirection(data.wind.deg || 0),
            description: data.weather[0].description,
            icon: this.getWeatherIcon(data.weather[0].icon),
            sunrise: new Date(data.sys.sunrise * 1000).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
            sunset: new Date(data.sys.sunset * 1000).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
            visibility: data.visibility ? (data.visibility / 1000).toFixed(1) + ' км' : '10.0 км',
            city: data.name,
            country: data.sys.country,
            last_updated: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
        };
    }
    
    // Обработка прогноза
    processForecast(data) {
        // Берем прогноз на следующие 4 дня (пропускаем сегодня)
        const forecasts = [];
        const today = new Date();
        
        for (let i = 1; i <= 4; i++) {
            const targetDate = new Date(today);
            targetDate.setDate(today.getDate() + i);
            
            // Ищем прогноз на 12:00 для этого дня
            const forecast = data.list.find(item => {
                const itemDate = new Date(item.dt * 1000);
                return itemDate.getDate() === targetDate.getDate() && 
                       itemDate.getHours() >= 12;
            });
            
            if (forecast) {
                forecasts.push({
                    date: targetDate.toLocaleDateString('ru-RU', { weekday: 'short' }),
                    temp_day: Math.round(forecast.main.temp_max),
                    temp_night: Math.round(forecast.main.temp_min),
                    description: forecast.weather[0].description,
                    icon: this.getWeatherIcon(forecast.weather[0].icon),
                    humidity: forecast.main.humidity
                });
            }
        }
        
        // Если не нашли достаточно прогнозов, дополняем демо-данными
        while (forecasts.length < 4) {
            forecasts.push(this.createDemoForecastDay(forecasts.length + 1));
        }
        
        return forecasts;
    }
    
    // Демо-данные погоды
    getDemoWeather() {
        const now = new Date();
        
        // Генерируем случайную температуру в разумных пределах
        const baseTemp = 15 + Math.floor(Math.random() * 15); // 15-30°C
        const forecasts = [];
        
        for (let i = 1; i <= 4; i++) {
            forecasts.push(this.createDemoForecastDay(i));
        }
        
        return {
            current: {
                temp: baseTemp,
                feels_like: baseTemp - 1,
                humidity: 60 + Math.floor(Math.random() * 20),
                pressure: 750 + Math.floor(Math.random() * 10),
                wind_speed: 2 + Math.floor(Math.random() * 5),
                wind_direction: ['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ'][Math.floor(Math.random() * 8)],
                description: ['Ясно', 'Облачно', 'Переменная облачность', 'Небольшой дождь'][Math.floor(Math.random() * 4)],
                icon: ['fas fa-sun', 'fas fa-cloud-sun', 'fas fa-cloud', 'fas fa-cloud-rain'][Math.floor(Math.random() * 4)],
                sunrise: '06:' + (30 + Math.floor(Math.random() * 30)).toString().padStart(2, '0'),
                sunset: '20:' + (0 + Math.floor(Math.random() * 30)).toString().padStart(2, '0'),
                visibility: (8 + Math.random() * 4).toFixed(1) + ' км',
                city: this.city,
                country: 'RU',
                last_updated: now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
            },
            forecast: forecasts,
            source: 'demo'
        };
    }
    
    // Создание демо-прогноза на день
    createDemoForecastDay(dayOffset) {
        const days = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
        const date = new Date();
        date.setDate(date.getDate() + dayOffset);
        const dayIndex = date.getDay();
        
        const baseTemp = 18 + Math.floor(Math.random() * 10);
        const weatherTypes = [
            { desc: 'Ясно', icon: 'fas fa-sun' },
            { desc: 'Облачно', icon: 'fas fa-cloud' },
            { desc: 'Дождь', icon: 'fas fa-cloud-rain' },
            { desc: 'Гроза', icon: 'fas fa-bolt' }
        ];
        const weather = weatherTypes[Math.floor(Math.random() * weatherTypes.length)];
        
        return {
            date: days[dayIndex === 0 ? 6 : dayIndex - 1], // Русские дни недели (пн-вс)
            temp_day: baseTemp + 3,
            temp_night: baseTemp - 5,
            description: weather.desc,
            icon: weather.icon,
            humidity: 50 + Math.floor(Math.random() * 30)
        };
    }
    
    getDemoForecast() {
        return [
            this.createDemoForecastDay(1),
            this.createDemoForecastDay(2),
            this.createDemoForecastDay(3),
            this.createDemoForecastDay(4)
        ];
    }
    
    // Получение иконки погоды
    getWeatherIcon(iconCode) {
        const iconMap = {
            '01d': 'fas fa-sun', '01n': 'fas fa-moon',
            '02d': 'fas fa-cloud-sun', '02n': 'fas fa-cloud-moon',
            '03d': 'fas fa-cloud', '03n': 'fas fa-cloud',
            '04d': 'fas fa-cloud', '04n': 'fas fa-cloud',
            '09d': 'fas fa-cloud-rain', '09n': 'fas fa-cloud-rain',
            '10d': 'fas fa-cloud-sun-rain', '10n': 'fas fa-cloud-moon-rain',
            '11d': 'fas fa-bolt', '11n': 'fas fa-bolt',
            '13d': 'fas fa-snowflake', '13n': 'fas fa-snowflake',
            '50d': 'fas fa-smog', '50n': 'fas fa-smog'
        };
        return iconMap[iconCode] || 'fas fa-question-circle';
    }
    
    // Определение направления ветра
    getWindDirection(degrees) {
        const directions = ['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ'];
        const index = Math.round(degrees / 45) % 8;
        return directions[index];
    }
    
    // Сохранение в localStorage
    saveToLocalStorage() {
        try {
            const cacheData = {
                data: this.data,
                timestamp: Date.now(),
                city: this.city
            };
            localStorage.setItem(`weather_cache_${this.city}`, JSON.stringify(cacheData));
        } catch (e) {
            console.error('Ошибка сохранения в кэш:', e);
        }
    }
    
    // Загрузка из localStorage
    loadFromLocalStorage() {
        try {
            const cached = localStorage.getItem(`weather_cache_${this.city}`);
            if (cached) {
                const { data, timestamp } = JSON.parse(cached);
                const now = Date.now();
                if (now - timestamp < this.cacheDuration) {
                    return data;
                }
            }
        } catch (e) {
            console.error('Ошибка загрузки из кэша:', e);
        }
        return null;
    }
    
    // Создание HTML виджета погоды
    async createWidgetHTML() {
        // Если данных нет, загружаем их
        if (!this.data && !this.isLoading) {
            await this.fetchWeather();
        }
        
        if (this.isLoading) {
            return `
                <div class="widget weather-widget" data-widget-type="weather">
                    <div class="widget-header">
                        <div class="widget-title">
                            <i class="fas fa-cloud-sun"></i>
                            <h3>Погода</h3>
                        </div>
                    </div>
                    <div class="widget-content loading">
                        <div class="spinner"></div>
                        <p>Загрузка погоды...</p>
                    </div>
                </div>
            `;
        }
        
        const weather = this.data.current;
        const forecast = this.data.forecast;
        const isDemo = this.data.source === 'demo';
        
        return `
            <div class="widget weather-widget" data-widget-type="weather">
                <div class="widget-header">
                    <div class="widget-title">
                        <i class="fas fa-cloud-sun"></i>
                        <h3>Погода</h3>
                        ${isDemo ? '<span class="demo-badge">Демо</span>' : ''}
                    </div>
                    <div class="widget-actions">
                        <button class="widget-action refresh-btn" title="Обновить">
                            <i class="fas fa-sync-alt"></i>
                        </button>
                    </div>
                </div>
                <div class="widget-content">
                    <div class="current-weather">
                        <div class="main-info">
                            <div class="temp-large">${weather.temp}°C</div>
                            <div class="weather-desc">
                                <i class="${weather.icon}"></i>
                                <span>${weather.description}</span>
                            </div>
                            <div class="location">${weather.city}, ${weather.country}</div>
                        </div>
                        
                        <div class="weather-details-grid">
                            <div class="detail-item">
                                <i class="fas fa-thermometer-half"></i>
                                <span>Ощущается:</span>
                                <strong>${weather.feels_like}°C</strong>
                            </div>
                            <div class="detail-item">
                                <i class="fas fa-wind"></i>
                                <span>Ветер:</span>
                                <strong>${weather.wind_speed} м/с ${weather.wind_direction}</strong>
                            </div>
                            <div class="detail-item">
                                <i class="fas fa-tint"></i>
                                <span>Влажность:</span>
                                <strong>${weather.humidity}%</strong>
                            </div>
                            <div class="detail-item">
                                <i class="fas fa-tachometer-alt"></i>
                                <span>Давление:</span>
                                <strong>${weather.pressure} мм рт.ст.</strong>
                            </div>
                        </div>
                    </div>
                    
                    <div class="forecast-section">
                        <h4><i class="fas fa-calendar-alt"></i> Прогноз на 4 дня</h4>
                        <div class="forecast-days">
                            ${forecast.slice(0, 4).map(day => `
                                <div class="forecast-day">
                                    <div class="day-name">${day.date}</div>
                                    <div class="day-icon">
                                        <i class="${day.icon}"></i>
                                    </div>
                                    <div class="day-temp">
                                        <span class="day-high">${day.temp_day}°</span>
                                        <span class="day-low">${day.temp_night}°</span>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                    
                    <div class="weather-footer">
                        <div class="sun-times">
                            <span><i class="fas fa-sun"></i> Восход: ${weather.sunrise}</span>
                            <span><i class="fas fa-moon"></i> Закат: ${weather.sunset}</span>
                        </div>
                        <div class="update-time">
                            <i class="fas fa-clock"></i> Обновлено: ${weather.last_updated}
                        </div>
                    </div>
                    
                    ${isDemo ? `
                        <div class="api-hint">
                            <i class="fas fa-info-circle"></i>
                            <small>Для реальных данных добавьте API ключ OpenWeatherMap в config.js</small>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }
    
    // Обновление виджета
    async updateWidget() {
        this.data = null;
        this.lastFetchTime = 0;
        await this.fetchWeather();
        return await this.createWidgetHTML();
    }
    
    // Создание HTML с ошибкой
    createErrorHTML(message) {
        return `
            <div class="widget weather-widget">
                <div class="widget-header">
                    <div class="widget-title">
                        <i class="fas fa-cloud-sun"></i>
                        <h3>Погода</h3>
                    </div>
                </div>
                <div class="widget-content">
                    <div class="error-message">
                        <i class="fas fa-exclamation-triangle"></i>
                        <p>${message}</p>
                        <button class="btn retry-btn">Попробовать снова</button>
                    </div>
                </div>
            </div>
        `;
    }
}
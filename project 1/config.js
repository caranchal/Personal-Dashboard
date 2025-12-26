// Конфигурация API ключей
// ВНИМАНИЕ: В реальном проекте не храните ключи в клиентском коде!
// Используйте бэкенд для запросов или переменные окружения
// config.js
// Конфигурация API ключей
// ВНИМАНИЕ: В реальном проекте не храните ключи в клиентском коде!
// Используйте бэкенд для запросов или переменные окружения
// Конфигурация API ключей
// ВНИМАНИЕ: В реальном проекте не храните ключи в клиентском коде!
// Используйте бэкенд для запросов или переменные окружения
// config.js
window.CONFIG = {
    // OpenWeatherMap API (БЕСПЛАТНАЯ ВЕРСИЯ)
    // Для текущей погоды: https://openweathermap.org/current
    // Для прогноза: https://openweathermap.org/forecast5 (5 дней / 3 часа)
    WEATHER_API_KEY: '32fe4622b504d9ac2c4ea7e85d3491a6', // Замените на реальный ключ
    CURRENT_WEATHER_URL: 'https://api.openweathermap.org/data/2.5/weather',
    FORECAST_5DAYS_URL: 'https://api.openweathermap.org/data/2.5/forecast', // Это правильный URL для 5-дневного прогноза
    
    // Exchange Rate API
    EXCHANGE_API_KEY: '3563f4e250f471ea3ce900b3',
    EXCHANGE_API_URL: 'https://v6.exchangerate-api.com/v6',
    
    // Crypto API
    CRYPTO_API_URL: 'https://api.coingecko.com/api/v3/simple/price',
    CRYPTO_CURRENCIES: ['bitcoin', 'ethereum'],
    
    // Настройки валют
    CURRENCIES: ['USD', 'EUR', 'GBP', 'JPY', 'CNY'],
    
    // Настройки приложения
    DEFAULT_CITY: 'Krasnoyarsk',
    DEFAULT_CURRENCY: 'RUB',
    
    // Настройки обновления
    UPDATE_INTERVAL: 600000, // 10 минут
    
    // Режим разработки
    DEBUG_MODE: true
};



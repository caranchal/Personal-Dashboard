// test.js
document.addEventListener('DOMContentLoaded', function() {
    console.log('=== ТЕСТ ВИДЖЕТОВ ===');
    
    // Проверяем наличие необходимых классов
    console.log('WeatherWidget:', typeof WeatherWidget);
    console.log('FinanceWidget:', typeof FinanceWidget);
    console.log('CalendarWidget:', typeof CalendarWidget);
    console.log('TasksWidget:', typeof TasksWidget);
    console.log('Auth:', typeof Auth);
    
    // Проверяем конфигурацию
    console.log('CONFIG:', window.CONFIG);
    
    // Проверяем авторизацию
    console.log('Auth instance:', window.auth);
    console.log('Is authenticated:', window.auth ? window.auth.isAuthenticated() : 'auth not found');
    
    // Тест виджета погоды
    console.log('=== ТЕСТ ПОГОДЫ ===');
    const testWeatherWidget = new WeatherWidget('Moscow');
    console.log('WeatherWidget создан:', testWeatherWidget);
    
    // Тест создания HTML
    testWeatherWidget.createWidgetHTML().then(html => {
        console.log('WeatherWidget HTML создан успешно');
        console.log('Длина HTML:', html.length);
    }).catch(error => {
        console.error('Ошибка создания HTML погоды:', error);
    });
    
    console.log('=== ТЕСТ ЗАВЕРШЕН ===');
});
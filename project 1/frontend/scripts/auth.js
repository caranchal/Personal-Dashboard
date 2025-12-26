// Модуль авторизации
class Auth {
    constructor() {
        this.token = localStorage.getItem('token');
        this.user = JSON.parse(localStorage.getItem('user') || 'null');
        this.apiUrl = 'http://localhost:3000/api';
    }
    
    // Проверка авторизации
    isAuthenticated() {
        return !!this.token;
    }
    
    // Регистрация
    async register(email, username, password) {
        try {
            const response = await fetch(`${this.apiUrl}/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, username, password })
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || 'Ошибка регистрации');
            }
            
            this.saveAuthData(data);
            return data;
            
        } catch (error) {
            console.error('Ошибка регистрации:', error);
            throw error;
        }
    }
    
    // Вход
    async login(email, password) {
        try {
            const response = await fetch(`${this.apiUrl}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || 'Ошибка входа');
            }
            
            this.saveAuthData(data);
            return data;
            
        } catch (error) {
            console.error('Ошибка входа:', error);
            throw error;
        }
    }
    
    // Сохранение данных авторизации
    saveAuthData(data) {
        this.token = data.token;
        this.user = data.user;
        
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
    }
    
    // Выход
    logout() {
        this.token = null;
        this.user = null;
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'login.html';
    }
    
    // Получение заголовков с токеном
    getAuthHeaders() {
        return {
            'Authorization': `Bearer ${this.token}`,
            'Content-Type': 'application/json'
        };
    }
    
    // Обновление настроек
    async updateSettings(settings) {
        try {
            const response = await fetch(`${this.apiUrl}/settings`, {
                method: 'POST',
                headers: this.getAuthHeaders(),
                body: JSON.stringify({ settings })
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || 'Ошибка сохранения настроек');
            }
            
            // Обновляем пользователя в локальном хранилище
            if (this.user) {
                this.user.settings = settings;
                localStorage.setItem('user', JSON.stringify(this.user));
            }
            
            return data;
            
        } catch (error) {
            console.error('Ошибка обновления настроек:', error);
            throw error;
        }
    }
    
    // Проверка токена
    async checkAuth() {
        if (!this.token) return false;
        
        try {
            const response = await fetch(`${this.apiUrl}/profile`, {
                headers: this.getAuthHeaders()
            });
            
            if (!response.ok) {
                this.logout();
                return false;
            }
            
            const data = await response.json();
            this.user = data.user;
            localStorage.setItem('user', JSON.stringify(data.user));
            
            return true;
            
        } catch (error) {
            console.error('Ошибка проверки авторизации:', error);
            this.logout();
            return false;
        }
    }
}

// Глобальный экземпляр авторизации
window.auth = new Auth();
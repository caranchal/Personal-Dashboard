// Модуль для работы с авторизацией
class AuthService {
    constructor() {
        this.API_URL = 'http://localhost:3000';
        this.token = localStorage.getItem('token');
        this.user = JSON.parse(localStorage.getItem('user') || 'null');
    }
    
    // Проверка авторизации
    async checkAuth() {
        if (!this.token) return false;
        
        try {
            const response = await fetch(`${this.API_URL}/api/verify-token`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ token: this.token })
            });
            
            const data = await response.json();
            return data.valid;
        } catch (error) {
            console.error('Ошибка проверки авторизации:', error);
            return false;
        }
    }
    
    // Получение профиля
    async getProfile() {
        if (!this.token) return null;
        
        try {
            const response = await fetch(`${this.API_URL}/api/profile`, {
                headers: {
                    'Authorization': `Bearer ${this.token}`
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                this.user = data.user;
                localStorage.setItem('user', JSON.stringify(this.user));
                return this.user;
            }
            return null;
        } catch (error) {
            console.error('Ошибка получения профиля:', error);
            return null;
        }
    }
    
    // Вход
    async login(username, password) {
        try {
            const response = await fetch(`${this.API_URL}/api/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, password })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                this.token = data.token;
                this.user = data.user;
                
                localStorage.setItem('token', this.token);
                localStorage.setItem('user', JSON.stringify(this.user));
                
                return { success: true, data };
            } else {
                return { success: false, error: data.error };
            }
        } catch (error) {
            return { success: false, error: 'Ошибка соединения' };
        }
    }
    
    // Регистрация
    async register(username, email, password) {
        try {
            const response = await fetch(`${this.API_URL}/api/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, email, password })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                this.token = data.token;
                this.user = data.user;
                
                localStorage.setItem('token', this.token);
                localStorage.setItem('user', JSON.stringify(this.user));
                
                return { success: true, data };
            } else {
                return { success: false, error: data.error };
            }
        } catch (error) {
            return { success: false, error: 'Ошибка соединения' };
        }
    }
    
    // Выход
    logout() {
        this.token = null;
        this.user = null;
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
    }
    
    // Сохранение настроек
    async saveSettings(settings) {
        if (!this.token) return false;
        
        try {
            const response = await fetch(`${this.API_URL}/api/settings`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ settings })
            });
            
            return response.ok;
        } catch (error) {
            console.error('Ошибка сохранения настроек:', error);
            return false;
        }
    }
    
    // Проверка роли
    isAdmin() {
        return this.user?.role === 'admin';
    }
}

// Создаем глобальный экземпляр
window.authService = new AuthService();
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const path = require('path');

// Путь к файлу базы данных
const dbPath = path.join(__dirname, 'database.db');

// Создаем/открываем базу данных
const db = new sqlite3.Database(dbPath, function(err) {
    if (err) {
        console.error('❌ Ошибка открытия базы данных:', err.message);
        process.exit(1);
    }
    console.log('✅ Подключено к SQLite базе данных');
});

// Создаем таблицы
function createTables(callback) {
    // Таблица пользователей
    db.run(
        'CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, last_login DATETIME, is_active BOOLEAN DEFAULT 1)',
        function(err) {
            if (err) {
                callback(err);
                return;
            }
            console.log('✅ Таблица users создана/проверена');
        }
    );

    // Таблица настроек пользователя
    db.run(
        'CREATE TABLE IF NOT EXISTS user_settings (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, settings TEXT DEFAULT \'{}\', created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE, UNIQUE(user_id))',
        function(err) {
            if (err) {
                callback(err);
                return;
            }
            console.log('✅ Таблица user_settings создана/проверена');
            callback(null);
        }
    );
}

// Создаем тестового пользователя
function createTestUser(callback) {
    // Проверяем, существует ли уже пользователь admin
    db.get("SELECT COUNT(*) as count FROM users WHERE username = 'admin'", function(err, row) {
        if (err) {
            callback(err);
            return;
        }

        if (row.count === 0) {
            // Хэшируем пароль
            bcrypt.hash('admin123', 10, function(err, passwordHash) {
                if (err) {
                    callback(err);
                    return;
                }
                
                // Вставляем пользователя
                db.run(
                    'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
                    ['admin', 'admin@example.com', passwordHash],
                    function(err) {
                        if (err) {
                            callback(err);
                            return;
                        }
                        
                        const userId = this.lastID;
                        console.log('✅ Тестовый пользователь создан, ID:', userId);
                        
                        // Создаем настройки
                        const defaultSettings = JSON.stringify({
                            theme: 'light',
                            city: 'Moscow',
                            currency: 'RUB',
                            widgets: ['weather', 'finance', 'tasks', 'calendar']
                        });
                        
                        db.run(
                            'INSERT INTO user_settings (user_id, settings) VALUES (?, ?)',
                            [userId, defaultSettings],
                            function(err) {
                                if (err) {
                                    callback(err);
                                    return;
                                }
                                console.log('✅ Настройки пользователя созданы');
                                console.log('👤 Тестовый аккаунт: admin / admin123');
                                callback(null);
                            }
                        );
                    }
                );
            });
        } else {
            console.log('👤 Тестовый пользователь уже существует');
            callback(null);
        }
    });
}

// Основная функция инициализации
function initializeDatabase() {
    createTables(function(err) {
        if (err) {
            console.error('❌ Ошибка создания таблиц:', err);
            db.close();
            process.exit(1);
            return;
        }
        
        createTestUser(function(err) {
            if (err) {
                console.error('❌ Ошибка создания тестового пользователя:', err);
                db.close();
                process.exit(1);
                return;
            }
            
            // Выводим статистику
            db.get("SELECT COUNT(*) as user_count FROM users", function(err, row) {
                if (err) {
                    console.error('Ошибка получения статистики:', err);
                } else {
                    console.log('📊 Всего пользователей: ' + row.user_count);
                }
                
                // Закрываем соединение
                db.close(function(err) {
                    if (err) {
                        console.error('Ошибка закрытия БД:', err.message);
                    } else {
                        console.log('✅ База данных инициализирована успешно');
                        console.log('📁 Файл базы данных:', dbPath);
                    }
                });
            });
        });
    });
}

// Запуск инициализации
initializeDatabase();
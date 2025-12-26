require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;


app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.use(express.static(path.join(__dirname, '../frontend')));


const DATA_FILE = path.join(__dirname, 'users.json');


let users = {};
let userSettings = {};

function loadData() {
    try {
        if (fs.existsSync(DATA_FILE)) {
            const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
            users = data.users || {};
            userSettings = data.settings || {};
            console.log('✅ Данные загружены из файла');
        } else {
            users = {};
            userSettings = {};
            saveData();
            console.log('✅ Создан новый файл данных');
        }
    } catch (error) {
        console.error('❌ Ошибка загрузки данных:', error);
        users = {};
        userSettings = {};
    }
}

function saveData() {
    try {
        const data = { users, settings: userSettings };
        fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    } catch (error) {
        console.error('❌ Ошибка сохранения данных:', error);
    }
}

// Создаем тестового пользователя
async function createTestUser() {
    const existingUser = Object.values(users).find(function(u) {
        return u.username === 'admin';
    });
    
    if (!existingUser) {
        const passwordHash = await bcrypt.hash('admin123', 10);
        
        users.admin = {
            id: 1,
            username: 'admin',
            email: 'admin@example.com',
            password_hash: passwordHash,
            created_at: new Date().toISOString(),
            last_login: null
        };
        
        userSettings[1] = {
            theme: 'light',
            city: 'Moscow',
            currency: 'RUB',
            widgets: ['weather', 'finance', 'tasks', 'calendar']
        };
        
        saveData();
        console.log('✅ Тестовый пользователь создан: admin / admin123');
    }
}


loadData();
createTestUser();




app.get('/api/health', function(req, res) {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        users_count: Object.keys(users).length,
        message: 'Сервер работает'
    });
});


app.post('/api/register', async function(req, res) {
    console.log('📝 POST /api/register вызван');
    console.log('Body:', req.body);
    
    try {
        const username = req.body.username;
        const email = req.body.email;
        const password = req.body.password;
        
        if (!username || !email || !password) {
            console.log('❌ Ошибка: не все поля заполнены');
            return res.status(400).json({ 
                error: 'Все поля обязательны'
            });
        }
        
        
        const existingUser = Object.values(users).find(function(u) {
            return u.username.toLowerCase() === username.toLowerCase() || 
                   u.email.toLowerCase() === email.toLowerCase();
        });
        
        if (existingUser) {
            console.log('❌ Ошибка: пользователь уже существует');
            return res.status(400).json({ error: 'Пользователь уже существует' });
        }
        
      
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);
        
    
        const userId = Object.keys(users).length + 1;
        
    
        users[username] = {
            id: userId,
            username: username,
            email: email,
            password_hash: passwordHash,
            created_at: new Date().toISOString(),
            last_login: null
        };
        
      
        userSettings[userId] = {
            theme: 'light',
            city: 'Moscow',
            currency: 'RUB',
            widgets: ['weather', 'finance', 'tasks', 'calendar']
        };
        
        saveData();
        
   
        const token = jwt.sign(
            { id: userId, username: username },
            process.env.JWT_SECRET || 'your_jwt_secret_key_123',
            { expiresIn: '7d' }
        );
        
        console.log('✅ Пользователь зарегистрирован:', username);
        
        res.json({
            message: 'Регистрация успешна',
            user: {
                id: userId,
                username: username,
                email: email
            },
            token: token
        });
        
    } catch (error) {
        console.error('❌ Ошибка регистрации:', error);
        res.status(500).json({ 
            error: 'Ошибка сервера',
            details: error.message 
        });
    }
});


app.post('/api/login', async function(req, res) {
    console.log('🔐 POST /api/login вызван');
    
    try {
        const username = req.body.username;
        const password = req.body.password;
        
        if (!username || !password) {
            return res.status(400).json({ error: 'Все поля обязательны' });
        }
        

        const user = users[username];
        if (!user) {
            console.log('❌ Пользователь не найден:', username);
            return res.status(401).json({ error: 'Неверный логин или пароль' });
        }
        
   
        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) {
            console.log('❌ Неверный пароль для:', username);
            return res.status(401).json({ error: 'Неверный логин или пароль' });
        }
        

        user.last_login = new Date().toISOString();
        saveData();
        
        // Генерируем токен
        const token = jwt.sign(
            { id: user.id, username: username },
            process.env.JWT_SECRET || 'your_jwt_secret_key_123',
            { expiresIn: '7d' }
        );
        

        const settings = userSettings[user.id] || {};
        
        console.log('✅ Пользователь вошел:', username);
        
        res.json({
            message: 'Вход успешен',
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                last_login: user.last_login,
                settings: settings
            },
            token: token
        });
        
    } catch (error) {
        console.error('❌ Ошибка входа:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});


app.post('/api/verify-token', function(req, res) {
    const token = req.body.token;
    
    if (!token) {
        return res.json({ valid: false });
    }
    
    jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret_key_123', function(err) {
        if (err) {
            return res.json({ valid: false });
        }
        res.json({ valid: true });
    });
});


app.get('/api/profile', function(req, res) {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            return res.status(401).json({ error: 'Токен отсутствует' });
        }
        
        const token = authHeader.split(' ')[1];
        if (!token) {
            return res.status(401).json({ error: 'Токен отсутствует' });
        }
        
        jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret_key_123', function(err, decoded) {
            if (err) {
                return res.status(403).json({ error: 'Неверный токен' });
            }
            
            const user = Object.values(users).find(function(u) {
                return u.id === decoded.id;
            });
            
            if (!user) {
                return res.status(404).json({ error: 'Пользователь не найден' });
            }
            
            const settings = userSettings[user.id] || {};
            
            res.json({
                user: {
                    id: user.id,
                    username: user.username,
                    email: user.email,
                    created_at: user.created_at,
                    last_login: user.last_login,
                    settings: settings
                }
            });
        });
        
    } catch (error) {
        console.error('❌ Ошибка получения профиля:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});




app.get('/login', function(req, res) {
    console.log('📄 GET /login - отправляем login.html');
    const loginPath = path.join(__dirname, '../frontend/login.html');
    if (fs.existsSync(loginPath)) {
        res.sendFile(loginPath);
    } else {
        res.status(404).send('Файл login.html не найден');
    }
});

app.get('/register', function(req, res) {
    console.log('📄 GET /register - отправляем register.html');
    const registerPath = path.join(__dirname, '../frontend/register.html');
    if (fs.existsSync(registerPath)) {
        res.sendFile(registerPath);
    } else {
        res.status(404).send('Файл register.html не найден');
    }
});

app.get('/', function(req, res) {
    console.log('📄 GET / - отправляем index.html');
    const indexPath = path.join(__dirname, '../frontend/index.html');
    if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
    } else {
 
        res.send(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Персональный Дашборд</title>
                <style>
                    body { font-family: Arial, sans-serif; padding: 50px; text-align: center; }
                    h1 { color: #667eea; }
                    a { display: inline-block; margin: 10px; padding: 10px 20px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; }
                </style>
            </head>
            <body>
                <h1>Персональный Дашборд</h1>
                <p>Вы успешно зарегистрировались!</p>
                <div>
                    <a href="/login">Войти</a>
                    <a href="/register">Регистрация</a>
                </div>
            </body>
            </html>
        `);
    }
});


app.use('/api/*', function(req, res) {
    res.status(404).json({ error: 'API маршрут не найден' });
});


app.get('*', function(req, res) {
    console.log('📄 GET * - отправляем index.html для SPA');
    const indexPath = path.join(__dirname, '../frontend/index.html');
    if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
    } else {
        res.status(404).send('Страница не найдена');
    }
});


app.listen(PORT, function() {
    console.log('\n' + '='.repeat(60));
    console.log('🚀 СЕРВЕР ЗАПУЩЕН!');
    console.log('='.repeat(60));
    console.log('📡 Сервер: http://localhost:' + PORT);
    console.log('🔐 API Health: http://localhost:' + PORT + '/api/health');
    console.log('📝 Регистрация: http://localhost:' + PORT + '/register');
    console.log('🔑 Вход: http://localhost:' + PORT + '/login');
    console.log('📊 Главная: http://localhost:' + PORT);
    console.log('='.repeat(60));
    console.log('👤 Тестовый аккаунт: admin / admin123');
    console.log('💾 Хранилище: backend/users.json');
    console.log('='.repeat(60) + '\n');
});
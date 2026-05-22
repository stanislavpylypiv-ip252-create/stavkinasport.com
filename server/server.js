require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Роздача статичних файлів фронтенду
app.use(express.static(path.join(__dirname, '../')));

// Supabase Client (приватний, тільки на сервері)
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY
);

// ==========================================
// АВТОРИЗАЦІЯ
// ==========================================
app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, password, birthDate } = req.body;

        if (!username || !password || !birthDate) {
            return res.status(400).json({ error: 'Заповніть всі поля' });
        }

        const age = new Date().getFullYear() - new Date(birthDate).getFullYear();
        if (age < 18) {
            return res.status(400).json({ error: 'Реєстрація дозволена тільки з 18 років' });
        }

        // Перевірити чи користувач існує
        const { data: existing } = await supabase
            .from('users')
            .select('username')
            .eq('username', username);

        if (existing && existing.length > 0) {
            return res.status(400).json({ error: 'Цей логін вже зайнятий' });
        }

        // Створити користувача
        const { data, error } = await supabase
            .from('users')
            .insert({
                username,
                password,
                balance: 0.0,
                inventory: [],
                bet_history: [],
                transactions: [],
                total_bets: 0,
                is_admin: false,
                first_dep: true,
                custom_luck: null
            })
            .select();

        if (error) return res.status(400).json({ error: error.message });

        res.json({ success: true, message: 'Акаунт успішно створено' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ error: 'Заповніть логін і пароль' });
        }

        const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('username', username)
            .eq('password', password)
            .limit(1);

        if (error) return res.status(400).json({ error: error.message });
        if (!data || data.length === 0) {
            return res.status(401).json({ error: 'Невірний логін або пароль' });
        }

        res.json({ success: true, user: data[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==========================================
// КОРИСТУВАЧІ
// ==========================================
app.get('/api/users', async (req, res) => {
    try {
        const { username } = req.query;
        
        // Перевірити чи користувач адмін з БД
        if (!username) {
            return res.status(403).json({ error: 'Username не передан' });
        }
        
        const { data: userData, error: userError } = await supabase
            .from('users')
            .select('is_admin')
            .eq('username', username)
            .limit(1);

        if (userError || !userData || userData.length === 0) {
            return res.status(403).json({ error: 'Користувач не знайден' });
        }
        
        if (!userData[0].is_admin) {
            return res.status(403).json({ error: 'Доступ заборонено. Тільки адміни можуть переглядати користувачів.' });
        }

        const { data, error } = await supabase
            .from('users')
            .select('*');

        if (error) return res.status(400).json({ error: error.message });
        res.json({ success: true, users: data });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/users/:username', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('username', req.params.username)
            .limit(1);

        if (error) return res.status(400).json({ error: error.message });
        if (!data || data.length === 0) {
            return res.status(404).json({ error: 'Користувач не знайден' });
        }

        res.json({ success: true, user: data[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/users/:username', async (req, res) => {
    try {
        const { username } = req.params;
        const updateData = req.body;
        
        // Запретити зміну is_admin через цей endpoint
        delete updateData.is_admin;

        const { data, error } = await supabase
            .from('users')
            .update(updateData)
            .eq('username', username)
            .select();

        if (error) return res.status(400).json({ error: error.message });

        res.json({ success: true, user: data[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/users/:username/transaction', async (req, res) => {
    try {
        const { username } = req.params;
        const { desc, amount } = req.body;

        // Отримати користувача
        const { data: userData, error: userError } = await supabase
            .from('users')
            .select('transactions')
            .eq('username', username)
            .limit(1);

        if (userError) return res.status(400).json({ error: userError.message });

        const transactions = userData[0].transactions || [];
        transactions.push({
            desc,
            amount,
            date: new Date().toLocaleTimeString()
        });

        // Оновити транзакції
        const { data, error } = await supabase
            .from('users')
            .update({ transactions })
            .eq('username', username)
            .select();

        if (error) return res.status(400).json({ error: error.message });

        res.json({ success: true, user: data[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==========================================
// НАЛАШТУВАННЯ
// ==========================================
app.get('/api/settings', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('settings')
            .select('*')
            .limit(1);

        if (error) return res.status(400).json({ error: error.message });

        if (!data || data.length === 0) {
            return res.json({
                success: true,
                settings: {
                    odd_multiplier: 1.0,
                    win_chance: 30
                }
            });
        }

        res.json({ success: true, settings: data[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/settings', async (req, res) => {
    try {
        const { username } = req.body;
        
        // Перевірити чи користувач адмін з БД
        const { data: userData, error: userError } = await supabase
            .from('users')
            .select('is_admin')
            .eq('username', username)
            .limit(1);

        if (userError || !userData || userData.length === 0) {
            return res.status(403).json({ error: 'Користувач не знайден' });
        }
        
        if (!userData[0].is_admin) {
            return res.status(403).json({ error: 'Доступ заборонено. Тільки адміни можуть змінювати налаштування.' });
        }
        
        const { odd_multiplier, win_chance } = req.body;

        // Отримати перший запис налаштувань
        const { data: existing } = await supabase
            .from('settings')
            .select('id')
            .limit(1);

        if (!existing || existing.length === 0) {
            // Створити перший запис
            const { data, error } = await supabase
                .from('settings')
                .insert({
                    odd_multiplier,
                    win_chance
                })
                .select();

            if (error) return res.status(400).json({ error: error.message });
            return res.json({ success: true, settings: data[0] });
        }

        // Оновити існуючий запис
        const settingsId = existing[0].id;
        const { data, error } = await supabase
            .from('settings')
            .update({
                odd_multiplier,
                win_chance,
                updated_at: new Date()
            })
            .eq('id', settingsId)
            .select();

        if (error) return res.status(400).json({ error: error.message });

        res.json({ success: true, settings: data[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==========================================
// ЛІДЕРБОРД
// ==========================================
app.get('/api/leaderboard', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('users')
            .select('username, balance')
            .eq('is_admin', false)
            .order('balance', { ascending: false })
            .limit(10);

        if (error) return res.status(400).json({ error: error.message });

        res.json({ success: true, leaderboard: data });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==========================================
// ЧАТ
// ==========================================
app.get('/api/chat/:username', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('chat')
            .select('*')
            .eq('username', req.params.username)
            .order('created_at', { ascending: true });

        if (error) return res.status(400).json({ error: error.message });

        res.json({ success: true, messages: data });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/chat', async (req, res) => {
    try {
        const { username, message } = req.body;

        if (!username || !message) {
            return res.status(400).json({ error: 'Заповніть усі поля' });
        }

        const { data, error } = await supabase
            .from('chat')
            .insert({
                username,
                message
            })
            .select();

        if (error) return res.status(400).json({ error: error.message });

        res.json({ success: true, message: data[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==========================================
// HEALTH CHECK
// ==========================================
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date() });
});

// Усі інші запити перенаправляти на index.html (для SPA роутингу, якщо треба)
app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(__dirname, '../index.html'));
});

// ==========================================
// ЗАПУСК СЕРВЕРА
// ==========================================
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 StavkinaSport Backend запущений на http://localhost:${PORT}`);
    console.log(`📊 Supabase підключений: ${process.env.SUPABASE_URL}`);
});

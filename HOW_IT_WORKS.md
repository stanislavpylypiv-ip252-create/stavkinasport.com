# 📖 Як Працює StavkinaSport

## Архітектура

Проект складається з 3 частин:
1. **Frontend** (`script.js`, `index.html`, `style.css`) - інтерфейс користувача в браузері
2. **Backend** (`server/server.js`) - сервер на Node.js + Express
3. **Database** (Supabase) - хмарна база даних PostgreSQL

---

## 1️⃣ АВТОРИЗАЦІЯ (Реєстрація та Вхід)

### Реєстрація
```
Користувач вводить логін, пароль, дату народження
    ↓
JavaScript відправляє POST /api/auth/register
    ↓
Сервер перевіряє: чи вік ≥ 18 років, чи логін вільний
    ↓
Якщо все OK → Суpabase INSERT в таблицю `users`
    ↓
Новий користувач = баланс 0.0, is_admin = false, first_dep = true
```

### Вхід
```
Користувач вводить логін + пароль
    ↓
POST /api/auth/login відправляється
    ↓
Сервер шукає в БД: SELECT * FROM users WHERE username=? AND password=?
    ↓
Якщо знайдено → відправляє весь об'єкт користувача
    ↓
Frontend: currentUser = {username, balance, inventory, is_admin, ...}
    ↓
Показує адмін-панель якщо is_admin = true
```

---

## 2️⃣ СИСТЕМА КЕЙСІВ (Steam Boxes)

### Як Працює Відкриття Кейсу

1. **Користувач клікає кнопку "Відкрити за X грн"**
   - Перевіряється: чи є у нього достатньо грошей
   - Якщо ні → показується помилка

2. **JavaScript готує рулетку**
   ```
   setupCase() генерує 70 рандомних предметів
   spinCase() запускає анімацію на 7 секунд
   ```

3. **Система вирішує: перемога чи поразка?**
   ```
   Використовується глобальна настройка "win_chance" (за замовчуванням 30%)
   currentLuck = Math.random() * 100
   Якщо currentLuck < win_chance → гравець перемагає
   Якщо адмін встановив "custom_luck" для гравця → використовується те значення
   ```

4. **Результат**
   - Якщо **перемога** → предмет найбільшої рідкості додається в inventory
   - Якщо **поразка** → предмет найменшої рідкості додається в inventory
   - Баланс зменшується на ціну кейсу
   - Все це записується в БД

5. **Який Предмет Виграє?**
   ```
   let wonItem = isLucky ? 
       activeCase.items[activeCase.items.length - 1] :  // найрідший
       activeCase.items[0];                              // найпоширеніший
   ```

---

## 3️⃣ СТАВКИ НА СПОРТ

### Послідовність
```
1. Користувач вибирає матч та команду
2. Вибирає суму ставки
3. Коефіцієнт помножується на globalSettings.odd_multiplier
4. Генерується рандомне число: Math.random() > 0.5 = 50% шанс перемоги
5. Якщо перемога: balance += (bet_amount * odd)
6. Якщо поразка: balance -= bet_amount
7. Записується в bet_history та transactions
```

---

## 4️⃣ БЕЗПЕКА - АДМІНА ЗАХИЩЕНА

### Як Система Перевіряє Права Адміна

**ПРАВИЛЬНО (На Сервері):**
```javascript
// server.js: PUT /api/settings
const { data: userData } = await supabase
    .from('users')
    .select('is_admin')
    .eq('username', username);

if (!userData[0].is_admin) {
    return res.status(403).json({ error: 'Доступ заборонено' });
}
```

**ЧОМУ ТАК?**
- Клієнт не довіряється! Користувач може в консолі браузера зробити:
  ```
  currentUser.is_admin = true  // FAKE!
  ```
- Але сервер ЗАВЖДИ перевіряє в БД, а БД може змінити тільки адмін

### Що Адмін Може Робити?

1. **Змінювати коефіцієнти ставок** → PUT /api/settings
2. **Встановлювати персональну удачу** для гравців (custom_luck)
3. **Переписуватися з користувачами** через чат
4. **Переглядати список всіх користувачів** → GET /api/users?username=admin

---

## 5️⃣ РЕЙТИНГ (LEADERBOARD)

```
GET /api/leaderboard
    ↓
Supabase: SELECT username, balance FROM users 
         ORDER BY balance DESC LIMIT 10
    ↓
Frontend: Отримує топ-10 гравців по балансу
    ↓
Показує їх з кольорами (золото, срібло, бронза для топ-3)
```

---

## 6️⃣ ДЕПОЗИТ (Поповнення Балансу)

```
Користувач вводить суму (≥ 50 грн) та номер карти (16 цифр)
    ↓
Клієнт НЕ відправляє на сервер (для безпеки)
    ↓
Локально додається сума до balance
    ↓
Якщо ПЕРШИЙ депозит ≥ 500 грн → бонус +200% (first_dep = false)
    ↓
balance += finalAmount
    ↓
saveDB() → PUT /api/users/:username
    ↓
Сервер оновлює в Supabase
```

---

## 7️⃣ ІНВЕНТАР СКІНІВ

```
inventory = [
    { name: "AWP Dragon Lore", val: 5000, rarity: "legendary", ... },
    { name: "M4A4 Howl", val: 3000, rarity: "mythical", ... }
]
```

**Операції:**
1. **Продати скін** → 80% від вартості (sellPrice = item.val * 0.8)
2. **Вивести в Steam** → видалити з інвентаря, надіслати обмін

---

## 8️⃣ ЧАТ З ПІДТРИМКОЮ

```
usersDB[currentUser.username] = [
    { isAdmin: false, text: "Привіт" },
    { isAdmin: true, text: "Привіт! Як дела?" }
]
```

**Frontend:**
- Звичайний користувач пише повідомлення
- Адмін його бачить і може відповісти

**Безпека:**
```
sendAdminReply() перевіряє: if (!currentUser.is_admin) return
```

---

## 9️⃣ СТРУКТУРА БД (Supabase)

### Таблиця `users`
```
id (UUID) → унікальний ID
username (text) → "player1", "admin"
password (text) → "123" (хміздра!)
balance (float) → 1000.50
inventory (jsonb) → JSON масив предметів
bet_history (jsonb) → [{type: 'win', amount: 100, date: ...}]
is_admin (boolean) → true/false
custom_luck (number) → адміну встановила удачу гравцю
first_dep (boolean) → отримав бонус на перший депозит?
```

### Таблиця `settings`
```
id (UUID) → завжди один запис
odd_multiplier (float) → коефіцієнт ставок (1.0 = нормально)
win_chance (float) → шанс перемоги в кейсах (30 = 30%)
```

### Таблиця `chat`
```
id (UUID)
username (text) → кому писали
message (text) → повідомлення
created_at (timestamp) → коли писали
```

---

## 🔟 ПОТІК ДАНИХ

```
Frontend (script.js)
   ↓
   └─→ Користувач Клікає
       ↓
       └─→ Виклик JavaScript функції (handleAuth, spinCase, etc)
           ↓
           └─→ fetch() → POST/GET/PUT /api/...
               ↓
               Backend (server.js)
               ↓
               └─→ Express обробляє маршрут
                   ↓
                   └─→ Supabase Client запит
                       ↓
                       Database (PostgreSQL)
                       ↓
                       └─→ INSERT / SELECT / UPDATE
                           ↓
                           ← Результат
               ↓
               └─→ JSON відповідь
               ↓
Frontend отримує JSON
   ↓
   └─→ Оновлює UI (updateUI, showToast, etc)
```

---

## ✅ ПРИКЛАД: ЯК ЗВИЧАЙНИЙ КОРИСТУВАЧ ВІДКРИВАЄ КЕЙС

1. Вводит логін/пароль → авторизується
2. Видит список кейсів (casesData)
3. Клікає "Відкрити за 100 ₴"
4. JavaScript:
   - Перевіряє баланс ≥ 100? ✅
   - Генерує рулетку із 70 предметів
   - Розраховує: Math.random() * 100 < 30? → 30% шанс перемоги
   - Запускає анімацію (7 сек)
   - balance -= 100
   - Додає предмет в inventory
5. saveDB() → сервер оновлює БД
6. showToast("Ви отримали: AWP Dragon!") → показує повідомлення

---

## ✅ ПРИКЛАД: ЯК АДМІН ЗМІНЮЄ НАЛАШТУВАННЯ

1. Логінується як "admin" (password: "123")
2. На панелі адміна видит поля:
   - odd_multiplier (коефіцієнент ставок)
   - win_chance (шанс в кейсах)
3. Змінює win_chance на 50%
4. Клікає "Зберегти"
5. saveAdminSettings() → saveSettings()
6. fetch PUT /api/settings з {username, odd_multiplier, win_chance}
7. **Сервер перевіряє БД:** чи цей користувач адмін?
   - Якщо адмін → оновлює settings в БД
   - Якщо не адмін → 403 Forbidden
8. Все інші користувачи одразу бачать нові коефіцієнти

---

## 🔒 ЧИ БЕЗПЕЧНО?

**Слабі місця:**
- ❌ Пароль передається в відкритому вигляді (не хеш)
- ❌ Нема HTTPS на dev сервері
- ❌ is_admin в session не зберігається

**Правильно:**
- ✅ Сервер ЗАВЖДИ перевіряє права
- ✅ Адмін статус перевіряється з БД
- ✅ Клієнт не може змінити поля без серверу
- ✅ is_admin не передається клієнтом

---

## 🚀 ЗАПУСК

```bash
cd server
npm install
npm start
# Сервер запуститься на http://localhost:3000
```

Браузер автоматично завантажить `index.html` і запустить `script.js`

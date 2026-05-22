// ==========================================
// Backend API
// ==========================================
const API_URL = '/api';

// ==========================================
// 1. ГЛОБАЛЬНІ ЗМІННІ (In-Memory Database)
// ==========================================
let usersDB = {
    "admin": { username: "admin", password: "123", balance: 999999, inventory: [], bet_history: [], transactions: [], total_bets: 0, is_admin: true, first_dep: false, custom_luck: null }
};
let globalSettings = { odd_multiplier: 1.0, win_chance: 30 };
let chatDB = {};

let currentUser = null;
let activeCase = null;
let isSpinning = false;
let currentBetData = null;
let currentWithdrawIndex = null;

async function saveDB() {
    if (!currentUser) return;
    try {
        const response = await fetch(`${API_URL}/users/${currentUser.username}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                balance: currentUser.balance,
                inventory: currentUser.inventory,
                bet_history: currentUser.bet_history,
                transactions: currentUser.transactions,
                total_bets: currentUser.total_bets,
                is_admin: currentUser.is_admin,
                first_dep: currentUser.first_dep,
                custom_luck: currentUser.custom_luck
            })
        });
        const data = await response.json();
        if (!data.success) console.error('SaveDB error:', data.error);
    } catch (err) {
        console.error('SaveDB exception:', err);
    }
}

async function saveSettings() {
    if (!currentUser) return;
    try {
        const response = await fetch(`${API_URL}/settings`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: currentUser.username,
                odd_multiplier: globalSettings.odd_multiplier,
                win_chance: globalSettings.win_chance
            })
        });
        const data = await response.json();
        if (!data.success) console.error('SaveSettings error:', data.error);
    } catch (err) {
        console.error('SaveSettings exception:', err);
    }
}

async function loadUsersDB() {
    if (!currentUser) {
        console.error('User not logged in');
        return;
    }
    try {
        const response = await fetch(`${API_URL}/users?username=${encodeURIComponent(currentUser.username)}`);
        const data = await response.json();
        if (!data.success) {
            console.error('LoadUsers error:', data.error);
            return;
        }
        usersDB = {};
        data.users.forEach(user => {
            usersDB[user.username] = user;
        });
    } catch (err) {
        console.error('LoadUsers exception:', err);
    }
}

async function loadSettings() {
    try {
        const response = await fetch(`${API_URL}/settings`);
        const data = await response.json();
        if (!data.success) {
            console.error('LoadSettings error:', data.error);
            return;
        }
        globalSettings = {
            odd_multiplier: data.settings.odd_multiplier,
            win_chance: data.settings.win_chance
        };
    } catch (err) {
        console.error('LoadSettings exception:', err);
    }
}

// ==========================================
// 2. УТИЛІТИ (МОДАЛКИ, ТОАСТИ, РОУТИНГ)
// ==========================================
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if(!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    let icon = type === 'success' ? 'fa-check-circle' : (type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle');
    toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => { toast.style.animation = 'slideOut 0.4s ease forwards'; setTimeout(() => toast.remove(), 400); }, 4000);
}

function openModal(id) { document.getElementById(id).classList.add('active'); }
function closeModal(id) { document.getElementById(id).classList.remove('active'); }

function handleRouting() {
    let hash = window.location.hash || '#home';
    if(hash === '#profile' && !currentUser) {
        openModal('auth-modal');
        window.location.hash = '#home';
        return;
    }
    document.querySelectorAll('.container').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-links a').forEach(el => el.classList.remove('active'));
    
    const target = document.querySelector(hash);
    if (target) target.classList.add('active');
    
    const navLink = document.querySelector(`.nav-links a[href="${hash}"]`);
    if(navLink) navLink.classList.add('active');
}
window.addEventListener('hashchange', handleRouting);

// ==========================================
// 3. АВТОРИЗАЦІЯ ТА РЕЄСТРАЦІЯ
// ==========================================
function toggleAuthMode() {
    const regFields = document.getElementById('reg-only-fields');
    const title = document.getElementById('auth-title');
    const toggleText = document.getElementById('auth-toggle-text');
    const isReg = regFields.style.display === 'block';
    
    regFields.style.display = isReg ? 'none' : 'block';
    title.innerText = isReg ? 'ВХІД' : 'РЕЄСТРАЦІЯ';
    toggleText.innerText = isReg ? 'Немає акаунту? Реєстрація' : 'Вже є акаунт? Увійти';
}

async function handleAuth() {
    const u = document.getElementById('auth-username').value.trim();
    const p = document.getElementById('auth-password').value;
    const isRegMode = document.getElementById('reg-only-fields').style.display === 'block';

    if (!u || !p) return showToast("Заповніть логін і пароль!", "error");

    if (isRegMode) {
        const birthInput = document.getElementById('auth-birth').value;
        if (!birthInput) return showToast("Вкажіть дату народження!", "error");
        
        const age = new Date().getFullYear() - new Date(birthInput).getFullYear();
        if (age < 18) return showToast("Реєстрація дозволена тільки з 18 років!", "error");

        try {
            const response = await fetch(`${API_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: u,
                    password: p,
                    birthDate: birthInput
                })
            });
            const data = await response.json();
            if (!data.success) return showToast("Помилка реєстрації: " + data.error, "error");

            usersDB[u] = {
                username: u, password: p, balance: 0.0,
                inventory: [], bet_history: [], transactions: [], total_bets: 0,
                is_admin: false, first_dep: true, custom_luck: null
            };
            showToast("Акаунт успішно створено! Увійдіть.", "success");
            toggleAuthMode();
        } catch (err) {
            showToast("Помилка реєстрації", "error");
        }
    } else {
        try {
            const response = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: u, password: p })
            });
            const data = await response.json();
            if (!data.success) return showToast("Помилка логіну: " + data.error, "error");

            currentUser = data.user;
            usersDB[u] = currentUser;
            loginSuccess();
        } catch (err) {
            showToast("Помилка логіну", "error");
        }
    }
}


function loginSuccess() {
    closeModal('auth-modal');
    updateUI();
    updateHeader();
    
    const chatWidget = document.getElementById('chat-widget');
    if (chatWidget) chatWidget.style.display = currentUser.is_admin ? 'none' : 'block';
    
    if (currentUser.is_admin && document.getElementById('nav-admin')) {
        document.getElementById('nav-admin').style.display = 'flex';
        document.getElementById('adm-odd-mult').value = globalSettings.odd_multiplier;
        document.getElementById('adm-win-chance').value = globalSettings.win_chance;
        renderAdminUsers();
        populateAdminChatSelect();
    } else {
        loadUserChat();
    }
    showToast(`Вітаємо, ${currentUser.username}!`, "success");
}

function logout() {
    currentUser = null;
    updateUI();
    updateHeader();
    showToast("Ви вийшли з акаунту", "info");
}

function updateHeader() {
    const header = document.getElementById('main-header');
    header.innerHTML = '';
    
    if (currentUser) {
        header.innerHTML = `
            <span style="color: var(--text-muted); font-size: 14px;">Баланс: <strong style="color: var(--primary);">${currentUser.balance.toFixed(2)} ₴</strong></span>
            <button class="btn-primary" onclick="logout()" style="padding: 10px 20px; font-size: 13px;">ВИХІД</button>
        `;
    } else {
        header.innerHTML = `
            <button class="btn-primary" onclick="openModal('auth-modal')" style="padding: 10px 20px; font-size: 13px;">ВХІД / РЕЄСТРАЦІЯ</button>
        `;
    }
}

// ==========================================
// 4. ТРАНЗАКЦІЇ ТА ФІНАНСИ
// ==========================================
function logTransaction(desc, amount) {
    if (!currentUser.transactions) currentUser.transactions = [];
    currentUser.transactions.push({ desc, amount, date: new Date().toLocaleTimeString() });
    saveDB();
}

function confirmDeposit() {
    const amount = parseFloat(document.getElementById('dep-amount').value);
    const card = document.getElementById('card-number').value.trim();

    if (!amount || amount < 50 || card.length < 16) return showToast("Мінімум 50 ₴, перевірте карту", "error");

    let finalAmount = amount;
    if (currentUser.first_dep && amount >= 500) {
        finalAmount += amount * 2;
        currentUser.first_dep = false;
        showToast("Бонус +200% активовано!", "success");
    }

    currentUser.balance += finalAmount;
    logTransaction('Поповнення карти', finalAmount);
    
    closeModal('deposit-modal');
    updateUI();
    showToast(`Зараховано ${finalAmount} ₴`, "success");
}

// ==========================================
// 5. СТАВКИ ТА КЕЙСИ
// ==========================================
function openBetModal(matchId, teamIndex) {
    if (!currentUser) return openModal('auth-modal');
    const match = matches.find(m => m.id === matchId);
    const odd = match.odds[teamIndex] * globalSettings.odd_multiplier;
    const teamName = teamIndex === 0 ? match.team1 : match.team2;

    currentBetData = { match, teamName, odd };
    
    document.getElementById('bet-modal-desc').innerHTML = `Ставка на перемогу <b>${teamName}</b>`;
    document.getElementById('bet-modal-odd').innerText = odd.toFixed(2);
    document.getElementById('bet-amount').value = '';
    document.getElementById('bet-potential-win').innerText = '0.00 ₴';
    openModal('bet-modal');
}

function calculatePotentialWin() {
    const amount = parseFloat(document.getElementById('bet-amount').value) || 0;
    if (currentBetData) {
        document.getElementById('bet-potential-win').innerText = (amount * currentBetData.odd).toFixed(2) + ' ₴';
    }
}

function confirmBet() {
    const amount = parseFloat(document.getElementById('bet-amount').value);
    if (!amount || amount < 10) return showToast("Мінімум 10 ₴", "error");
    if (currentUser.balance < amount) return showToast("Недостатньо коштів", "error");

    const { teamName, odd } = currentBetData;
    const isWin = Math.random() > 0.5; // 50/50
    const winAmount = isWin ? (amount * odd) : 0;
    const profit = isWin ? winAmount - amount : -amount;

    currentUser.balance += profit;
    if (!currentUser.total_bets) currentUser.total_bets = 0;
    currentUser.total_bets++;
    
    if (!currentUser.bet_history) currentUser.bet_history = [];
    currentUser.bet_history.push({ 
        type: isWin ? 'win' : 'lose', 
        text: `Ставка: ${teamName} (КФ: ${odd.toFixed(2)})`, 
        amount: profit.toFixed(2), 
        date: new Date().toLocaleTimeString() 
    });

    logTransaction(`Ставка (${teamName})`, -amount);
    if (isWin) logTransaction(`Виграш (${teamName})`, winAmount.toFixed(2));

    saveDB();
    closeModal('bet-modal');
    updateUI();

    if (isWin) showToast(`Виграш: ${winAmount.toFixed(2)} ₴`, 'success');
    else showToast(`Ставка програла.`, 'error');
}

function setupCase(id) {
    if (!currentUser) return openModal('auth-modal');
    if (isSpinning) return;
    
    activeCase = casesData.find(c => c.id === id);
    window.location.hash = '#case-open';
    
    document.getElementById('current-case-title').innerText = activeCase.name;
    document.getElementById('case-price-display').innerText = activeCase.price;
    
    document.getElementById('case-contents').innerHTML = activeCase.items.map(item => `
        <div class="inv-item" style="border-top-color: ${rarities[item.rarity]}; padding: 15px;">
            <i class="fa-solid ${activeCase.iconType}" style="font-size: 24px; color: ${rarities[item.rarity]}; margin-bottom: 10px;"></i>
            <div style="font-size:12px; font-weight:bold; margin-bottom: 5px;">${item.name}</div>
            <div style="font-size:11px; color: ${rarities[item.rarity]};">${item.val} ₴</div>
        </div>
    `).join('');

    const track = document.getElementById('roulette-track');
    track.style.transition = 'none'; 
    track.style.transform = 'translateX(0)';
    
    let html = '';
    for(let i=0; i<70; i++) {
        let randomItem = activeCase.items[Math.floor(Math.random() * activeCase.items.length)];
        html += `
            <div class="roulette-item" style="border-bottom-color: ${rarities[randomItem.rarity]};">
                <i class="fa-solid ${activeCase.iconType}" style="color:${rarities[randomItem.rarity]}; font-size:30px;"></i>
                <span style="margin-top:10px;">${randomItem.name}</span>
            </div>
        `;
    }
    track.innerHTML = html;
}

function spinCase() {
    if (isSpinning || !activeCase) return;
    if (currentUser.balance < activeCase.price) return showToast("Немає коштів!", "error");

    isSpinning = true;
    document.getElementById('btn-spin').disabled = true;

    currentUser.balance -= activeCase.price;
    logTransaction(`Покупка кейсу: ${activeCase.name}`, -activeCase.price);
    updateUI();

    const track = document.getElementById('roulette-track');
    const winIndex = 55; 
    
    // ПЕРСОНАЛЬНА ПІДКРУТКА АБО ГЛОБАЛЬНА
    let currentLuck = globalSettings.win_chance;
    if (currentUser.custom_luck !== undefined && currentUser.custom_luck !== null && currentUser.custom_luck !== "") {
        currentLuck = parseInt(currentUser.custom_luck);
    }
    
    const isLucky = (Math.random() * 100) < currentLuck;
    const wonItem = isLucky ? activeCase.items[activeCase.items.length - 1] : activeCase.items[0];

    if(track.children[winIndex]) {
        track.children[winIndex].style.borderBottomColor = rarities[wonItem.rarity];
        track.children[winIndex].innerHTML = `
            <i class="fa-solid ${activeCase.iconType}" style="color:${rarities[wonItem.rarity]}; transform: scale(1.3); font-size:30px;"></i>
            <span style="margin-top:10px; font-weight:bold;">${wonItem.name}</span>
        `;
    }

    const itemWidth = 170; 
    const offset = (winIndex * itemWidth) - (track.parentElement.offsetWidth / 2) + (itemWidth / 2);

    setTimeout(() => {
        track.style.transition = 'transform 7s cubic-bezier(0.1, 0.9, 0.2, 1)';
        track.style.transform = `translateX(-${offset}px)`;
    }, 50);

    setTimeout(() => {
        isSpinning = false;
        document.getElementById('btn-spin').disabled = false;
        
        if (!currentUser.inventory) currentUser.inventory = [];
        currentUser.inventory.push({...wonItem, icon: activeCase.iconType});
        saveDB();
        updateUI();
        showToast(`Ви отримали: ${wonItem.name}!`, 'success');
    }, 7200);
}

function sellItem(index) {
    const actualIndex = currentUser.inventory.length - 1 - index;
    const item = currentUser.inventory[actualIndex];
    const sellPrice = Math.floor(item.val * 0.8);
    
    currentUser.inventory.splice(actualIndex, 1);
    currentUser.balance += sellPrice;
    logTransaction(`Продаж: ${item.name}`, sellPrice);
    
    updateUI();
    showToast(`Продано за ${sellPrice} ₴`, 'success');
}

// ВИВІД В STEAM
function withdrawItem(index) {
    currentWithdrawIndex = currentUser.inventory.length - 1 - index;
    document.getElementById('steam-trade-url').value = '';
    openModal('steam-modal');
}

function confirmWithdraw() {
    const url = document.getElementById('steam-trade-url').value.trim();
    if (!url.includes('steamcommunity.com/tradeoffer')) return showToast('Невірне посилання на обмін!', 'error');
    
    const item = currentUser.inventory[currentWithdrawIndex];
    currentUser.inventory.splice(currentWithdrawIndex, 1); // Забираємо скін
    logTransaction(`Вивід у Steam: ${item.name}`, 0);
    
    saveDB();
    closeModal('steam-modal');
    updateUI();
    showToast(`Успішно! Обмін на ${item.name} буде надіслано в Steam протягом 5-10 хвилин.`, 'success');
}

// ==========================================
// 6. СИСТЕМА ЧАТУ З ПІДТРИМКОЮ
// ==========================================
function toggleChat() {
    const body = document.getElementById('chat-body');
    const icon = document.getElementById('chat-toggle-icon');
    if (body.classList.contains('active')) {
        body.classList.remove('active');
        icon.className = "fa-solid fa-chevron-up";
    } else {
        body.classList.add('active');
        icon.className = "fa-solid fa-chevron-down";
        setTimeout(() => {
            const msgs = document.getElementById('chat-messages');
            msgs.scrollTop = msgs.scrollHeight;
        }, 100);
    }
}

function handleChatEnter(e) { if(e.key === 'Enter') sendChatMessage(); }

function loadUserChat() {
    if (!chatDB[currentUser.username]) chatDB[currentUser.username] = [];
    const container = document.getElementById('chat-messages');
    container.innerHTML = chatDB[currentUser.username].map(m => `
        <div class="msg ${m.isAdmin ? 'admin' : 'user'}">
            <b>${m.isAdmin ? 'Адмін' : 'Ви'}</b>: ${m.text}
        </div>
    `).join('');
    container.scrollTop = container.scrollHeight;
}

function sendChatMessage() {
    const input = document.getElementById('chat-input');
    const text = input.value.trim();
    if(!text) return;
    
    if (!chatDB[currentUser.username]) chatDB[currentUser.username] = [];
    chatDB[currentUser.username].push({ isAdmin: false, text: text });
    saveDB();
    
    input.value = '';
    loadUserChat();
}

// ==========================================
// 7. АДМІНКА
// ==========================================
function saveAdminSettings() {
    if (!currentUser || !currentUser.is_admin) {
        showToast("Доступ заборонено. Тільки адміни!", "error");
        return;
    }
    const mult = parseFloat(document.getElementById('adm-odd-mult').value);
    const chance = parseInt(document.getElementById('adm-win-chance').value);
    globalSettings.odd_multiplier = mult;
    globalSettings.win_chance = chance;
    
    saveSettings();
    showToast("Глобальні налаштування збережено!", "success");
    renderMatches();
}

function renderAdminUsers() {
    const container = document.getElementById('admin-users');
    if (!container) return;
    
    // Завантажити користувачів перед показом
    loadUsersDB().then(() => {
        let html = '';
        for (const key in usersDB) {
            if(key === 'admin') continue;
            const u = usersDB[key];
            const val = u.custom_luck !== null ? u.custom_luck : '';
            html += `
                <tr style="border-bottom: 1px solid var(--border);">
                    <td style="padding: 10px;">${u.username}</td>
                    <td style="padding: 10px; color:var(--success); font-weight:bold;">${u.balance.toFixed(2)}</td>
                    <td style="padding: 10px;"><input type="number" id="luck-${u.username}" value="${val}" placeholder="Глобал" style="margin:0; padding:8px; font-size:12px;"></td>
                    <td style="padding: 10px; text-align:right;"><button class="btn-primary" style="padding:8px 12px; font-size:11px;" onclick="savePersonalLuck('${u.username}')">Зберегти</button></td>
                </tr>
            `;
        }
        container.innerHTML = html;
    }).catch(err => {
        console.error('Error loading users:', err);
        showToast('Помилка завантаження користувачів', 'error');
    });
}

function savePersonalLuck(username) {
    if (!currentUser || !currentUser.is_admin) {
        showToast("Доступ заборонено. Тільки адміни!", "error");
        return;
    }
    const val = document.getElementById(`luck-${username}`).value;
    usersDB[username].custom_luck = val === "" ? null : parseInt(val);
    saveDB();
    showToast(`Персональний шанс для ${username} оновлено!`, "success");
}

function populateAdminChatSelect() {
    const select = document.getElementById('admin-chat-select');
    let html = '<option value="">Оберіть користувача...</option>';
    for (const user in chatDB) {
        if(chatDB[user].length > 0) html += `<option value="${user}">${user}</option>`;
    }
    select.innerHTML = html;
}

function loadAdminChat() {
    const user = document.getElementById('admin-chat-select').value;
    const window = document.getElementById('admin-chat-window');
    if(!user) { window.innerHTML = ''; return; }
    
    window.innerHTML = chatDB[user].map(m => `
        <div style="margin-bottom:8px; color:${m.isAdmin ? 'var(--primary)' : '#fff'}">
            <b>${m.isAdmin ? 'Ви' : user}</b>: ${m.text}
        </div>
    `).join('');
    window.scrollTop = window.scrollHeight;
}

function sendAdminReply() {
    if (!currentUser || !currentUser.is_admin) {
        showToast("Доступ заборонено. Тільки адміни!", "error");
        return;
    }
    const user = document.getElementById('admin-chat-select').value;
    const input = document.getElementById('admin-chat-input');
    const text = input.value.trim();
    if(!user || !text) return;
    
    chatDB[user].push({ isAdmin: true, text: text });
    saveDB();
    input.value = '';
    loadAdminChat();
    showToast("Відповідь надіслана!", "success");
}

// ==========================================
// 8. ВІДМАЛЬОВУВАННЯ ТА СИНХРОНІЗАЦІЯ
// ==========================================
function renderMatches() {
    const html = matches.map(m => `
        <div class="card match-card">
            <div class="match-header">
                <span class="badge ${m.live ? 'live' : ''}">${m.game} ${m.live ? '• LIVE' : ''}</span>
                <span class="match-tourney"><i class="fa-solid fa-trophy"></i> ${m.tourney}</span>
            </div>
            <div class="match-teams"><span>${m.team1}</span><span class="match-vs">VS</span><span>${m.team2}</span></div>
            <div class="match-odds">
                <button class="btn-odd" onclick="openBetModal(${m.id}, 0)">
                    <span style="font-weight:normal; font-size:12px;">П1</span>
                    <span>${(m.odds[0] * globalSettings.odd_multiplier).toFixed(2)}</span>
                </button>
                <button class="btn-odd" onclick="openBetModal(${m.id}, 1)">
                    <span style="font-weight:normal; font-size:12px;">П2</span>
                    <span>${(m.odds[1] * globalSettings.odd_multiplier).toFixed(2)}</span>
                </button>
            </div>
        </div>
    `).join('');
    
    if (document.getElementById('bet-list')) document.getElementById('bet-list').innerHTML = html;
    
    const hotHtml = matches.slice(0, 2).map(m => `
        <div class="card match-card" style="border-color: rgba(255,107,0,0.3);">
            <div class="match-header">
                <span class="badge live">${m.game} • HOT</span>
                <span class="match-tourney">${m.tourney}</span>
            </div>
            <div class="match-teams"><span>${m.team1}</span><span class="match-vs">VS</span><span>${m.team2}</span></div>
            <button class="btn-primary" style="margin-top: 10px; width: 100%;" onclick="location.hash='#bets'">Зробити ставку</button>
        </div>
    `).join('');
    
    if (document.getElementById('hot-matches')) document.getElementById('hot-matches').innerHTML = hotHtml;
}

function renderAnalytics() {
    const container = document.getElementById('analytics-list');
    if(!container) return;
    container.innerHTML = analyticsData.map(a => `
        <div class="card">
            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom: 1px solid var(--border); padding-bottom: 15px; margin-bottom:15px;">
                <h3 style="color:var(--primary); font-size: 20px;">${a.team}</h3>
                <div style="text-align: right;">
                    <div style="font-size: 11px; color: var(--text-muted);">Winrate</div>
                    <strong style="color:var(--success); font-size: 16px;">${a.winrate}</strong>
                </div>
            </div>
            <div style="margin-bottom: 15px;">
                <span style="font-size: 12px; color: var(--text-muted); display: block; margin-bottom: 5px;">Форма:</span>
                <div>${a.form.map(f => `<span class="form-badge form-${f.toLowerCase()}">${f}</span>`).join('')}</div>
            </div>
            <div style="background: rgba(255,107,0,0.05); padding: 10px; border-radius: 8px; font-size:13px;">
                <b>Аналіз:</b> ${a.forecast}
            </div>
        </div>
    `).join('');
}

function renderCases() {
    if (!document.getElementById('case-list')) return;
    document.getElementById('case-list').innerHTML = casesData.map(c => `
        <div class="card case-card" onclick="setupCase('${c.id}')">
            <div class="case-img" style="font-size:70px; margin:20px 0; color:${c.color}; filter: drop-shadow(0 0 15px ${c.color}); transition:0.4s;"><i class="fa-solid ${c.iconType}"></i></div>
            <h3 style="font-size: 18px; margin-bottom: 10px;">${c.name}</h3>
            <div class="btn-primary" style="display:inline-block; font-size:16px;">${c.price} ₴</div>
        </div>
    `).join('');
}

function renderLeaderboard() {
    const tbody = document.querySelector('#leaderboard tbody');
    if(!tbody) return;
    
    // Завантажити лідербюнд з сервера
    fetch(`${API_URL}/leaderboard`)
        .then(res => res.json())
        .then(data => {
            if (!data.success) {
                console.error('Leaderboard error:', data.error);
                return;
            }
            const usersArray = data.leaderboard;
            tbody.innerHTML = usersArray.map((u, i) => `
                <tr>
                    <td style="padding: 15px 20px; font-weight: bold; color: ${i===0?'var(--rarity-arcana)':(i===1?'var(--rarity-legendary)':'var(--text-main)')};">#${i+1}</td>
                    <td style="padding: 15px 20px; font-weight: bold;">${u.username}</td>
                    <td style="padding: 15px 20px; text-align: right; color: var(--success); font-weight: bold;">${u.balance.toFixed(2)} ₴</td>
                </tr>
            `).join('');
        })
        .catch(err => console.error('Leaderboard fetch error:', err));
}

function updateUI() {
    const header = document.getElementById('main-header');
    if (currentUser) {
        if (header) {
            header.innerHTML = `
                <div class="balance-widget" style="background:var(--bg-card); padding:10px 20px; border-radius:8px; border:1px solid var(--border)">
                    Баланс: <span style="color:var(--success); font-weight:bold; margin-left:5px;">${currentUser.balance.toFixed(2)} ₴</span>
                </div>
                <button class="btn-primary" onclick="openModal('deposit-modal')">Депозит</button>
                <button class="btn-outline" onclick="logout()"><i class="fa-solid fa-right-from-bracket"></i></button>
            `;
        }
        
        if(document.getElementById('profile-username')) document.getElementById('profile-username').innerText = currentUser.username;
        if(document.getElementById('profile-balance')) document.getElementById('profile-balance').innerText = `${currentUser.balance.toFixed(2)} ₴`;
        if(document.getElementById('stat-total-bets')) document.getElementById('stat-total-bets').innerText = currentUser.total_bets || 0;
        
        const invContainer = document.getElementById('user-inventory');
        if (invContainer) {
            if (!currentUser.inventory || currentUser.inventory.length === 0) { 
                invContainer.innerHTML = '<p style="color:var(--text-muted); grid-column: 1/-1; padding: 20px; text-align: center; border: 1px dashed var(--border); border-radius: 8px;">Інвентар пустий.</p>'; 
                if(document.getElementById('stat-inv-count')) document.getElementById('stat-inv-count').innerText = "0";
            } else { 
                if(document.getElementById('stat-inv-count')) document.getElementById('stat-inv-count').innerText = currentUser.inventory.length;
                invContainer.innerHTML = [...currentUser.inventory].reverse().map((item, index) => `
                    <div class="inv-item" style="border-top-color: ${rarities[item.rarity]}">
                        <i class="fa-solid ${item.icon || 'fa-box'}" style="font-size: 35px; color: ${rarities[item.rarity]}; margin-bottom: 15px;"></i>
                        <div style="font-size:13px; font-weight:bold; margin-bottom: 5px; color:var(--text-main);">${item.name}</div>
                        <div style="font-size:14px; font-weight:bold; color: var(--success); margin-top: 10px;">${item.val} ₴</div>
                        <button class="btn-sell" onclick="sellItem(${index})">Продати за ${(item.val * 0.8).toFixed(0)} ₴</button>
                        <button class="btn-withdraw" onclick="withdrawItem(${index})"><i class="fa-brands fa-steam"></i> Вивести</button>
                    </div>
                `).join(''); 
            }
        }

        const betContainer = document.getElementById('user-bet-history');
        if(betContainer) {
            betContainer.innerHTML = (!currentUser.bet_history || currentUser.bet_history.length === 0) 
                ? '<li style="border-left-color:var(--border);"><span style="color:var(--text-muted)">Ставок немає</span></li>'
                : [...currentUser.bet_history].reverse().map(h => `
                    <li style="border-left-color: ${h.type === 'win' ? 'var(--success)' : 'var(--danger)'};">
                        <div><span>${h.text}</span><span class="tx-date">${h.date}</span></div>
                        <span style="font-weight:bold; color: ${h.type === 'win' ? 'var(--success)' : 'var(--danger)'};">${h.amount > 0 ? '+' : ''}${h.amount} ₴</span>
                    </li>
                `).join('');
        }

        const tx = currentUser.transactions || [];
        const deposits = tx.filter(t => t.amount > 0);
        const spendings = tx.filter(t => t.amount < 0);
        
        if(document.getElementById('tx-deposits')) {
            document.getElementById('tx-deposits').innerHTML = deposits.length === 0 
                ? '<li style="border-left-color:var(--border);"><span style="color:var(--text-muted)">Нарахувань немає</span></li>'
                : [...deposits].reverse().map(t => `<li style="border-left-color: var(--success);"><div><span>${t.desc}</span><span class="tx-date">${t.date}</span></div><span style="color:var(--success)">+${t.amount} ₴</span></li>`).join('');
        }
        if(document.getElementById('tx-spendings')) {
            document.getElementById('tx-spendings').innerHTML = spendings.length === 0 
                ? '<li style="border-left-color:var(--border);"><span style="color:var(--text-muted)">Витрат немає</span></li>'
                : [...spendings].reverse().map(t => `<li style="border-left-color: var(--danger);"><div><span>${t.desc}</span><span class="tx-date">${t.date}</span></div><span style="color:var(--danger)">${t.amount} ₴</span></li>`).join('');
        }
        
    } else {
        if (header) header.innerHTML = `<button class="btn-primary" onclick="openModal('auth-modal')"><i class="fa-solid fa-user"></i> Увійти / Реєстрація</button>`;
        const chatWidget = document.getElementById('chat-widget');
        if (chatWidget) chatWidget.style.display = 'none';
    }
    
    renderLeaderboard();
}

// ==========================================
// 9. ЗАПУСК ДОДАТКУ
// ==========================================
window.onload = async () => {
    // Завантажити дані з бекенду
    await loadSettings();
    
    renderMatches();
    renderAnalytics();
    renderCases();
    renderLeaderboard();
    updateUI();
    updateHeader();
    handleRouting();
};
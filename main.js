// --- STATE MANAGEMENT ---
let authState = JSON.parse(localStorage.getItem('authState')) || { isLoggedIn: false, username: null };

let user = JSON.parse(localStorage.getItem('userData')) || {
    balance: 0.00,
    inventory: [], 
    betHistory: [],
    transactions: [],
    totalBets: 0
};

// Function to save state
function saveToStorage() {
    localStorage.setItem('authState', JSON.stringify(authState));
    localStorage.setItem('userData', JSON.stringify(user));
}

let activeCase = null;
let isSpinning = false;
let currentBetData = null;

// --- AUTH ---
function openAuthModal() { document.getElementById('auth-modal').classList.add('active'); }
function closeAuthModal() { document.getElementById('auth-modal').classList.remove('active'); }

function handleAuth() {
    const username = document.getElementById('auth-username').value;
    if(username.trim().length < 3) { showToast('Мінімум 3 символи', 'error'); return; }
    
    authState.isLoggedIn = true;
    authState.username = username;
    
    if(user.balance === 0 && user.transactions.length === 0) {
        user.balance = 1000;
        logTransaction('Вітальний бонус', 1000);
    }
    
    saveToStorage();
    closeAuthModal();
    updateUI();
    showToast(`Вітаємо, ${username}!`, 'success');
}

function logout() {
    authState.isLoggedIn = false;
    authState.username = null;
    saveToStorage();
    window.location.hash = '#home';
    updateUI();
}

// --- UI UPDATES ---
function updateUI() {
    renderHeader();
    if (authState.isLoggedIn) {
        document.getElementById('profile-username').innerText = authState.username;
        document.getElementById('profile-balance').innerText = user.balance.toFixed(2) + ' ₴';
        document.getElementById('stat-total-bets').innerText = user.totalBets;
        document.getElementById('stat-inv-count').innerText = user.inventory.length;
        renderInventory();
        renderBetHistory();
        renderFinance();
    }
    renderLeaderboard();
}

function renderHeader() {
    const header = document.getElementById('main-header');
    if (authState.isLoggedIn) {
        header.innerHTML = `
            <div class="balance-widget"><i class="fa-solid fa-wallet"></i><span>${user.balance.toFixed(2)} ₴</span></div>
            <button class="btn-primary" onclick="addFunds()">Депозит</button>
            <button class="btn-outline" onclick="logout()"><i class="fa-solid fa-right-from-bracket"></i></button>
        `;
    } else {
        header.innerHTML = `<button class="btn-primary" onclick="openAuthModal()">Увійти</button>`;
    }
}

// --- TRANSACTIONS ---
function logTransaction(desc, amount) {
    user.transactions.push({ desc, amount, date: new Date().toLocaleTimeString() });
    saveToStorage();
}

function addFunds() {
    if(!requireAuth()) return;
    user.balance += 500;
    logTransaction('Депозит', 500);
    updateUI();
}

// --- RENDERERS ---
function renderInventory() {
    const container = document.getElementById('user-inventory');
    container.innerHTML = user.inventory.map((item, i) => `
        <div class="inv-item" style="border-top-color: ${rarities[item.rarity]}">
            <i class="fa-solid ${item.icon}" style="color:${rarities[item.rarity]}; font-size:30px;"></i>
            <p>${item.name}</p>
            <strong>${item.val} ₴</strong>
            <button class="btn-sell" onclick="sellItem(${i})">Продати</button>
        </div>
    `).reverse().join('');
}

function renderBetHistory() {
    const container = document.getElementById('user-bet-history');
    container.innerHTML = user.betHistory.map(h => `
        <li style="border-left-color: ${h.type === 'win' ? 'var(--success)' : 'var(--danger)'}">
            <span>${h.text}</span>
            <strong style="color:${h.type === 'win' ? 'var(--success)' : 'var(--danger)'}">${h.amount} ₴</strong>
        </li>
    `).reverse().join('');
}

function renderFinance() {
    const dep = document.getElementById('tx-deposits');
    const spd = document.getElementById('tx-spendings');
    dep.innerHTML = user.transactions.filter(t => t.amount > 0).map(t => `<li>${t.desc} <span>+${t.amount} ₴</span></li>`).join('');
    spd.innerHTML = user.transactions.filter(t => t.amount < 0).map(t => `<li>${t.desc} <span>${t.amount} ₴</span></li>`).join('');
}

function renderLeaderboard() {
    const body = document.getElementById('leaderboard-body');
    let html = `
        <tr><td>#1</td><td>s1mple</td><td align="right">154,200 ₴</td></tr>
        <tr><td>#2</td><td>b1t</td><td align="right">89,500 ₴</td></tr>
    `;
    if(authState.isLoggedIn) {
        html += `<tr style="background:rgba(255,107,0,0.1)"><td>#YOU</td><td>${authState.username}</td><td align="right">${user.balance.toFixed(2)} ₴</td></tr>`;
    }
    body.innerHTML = html;
}

// --- ROUTING ---
function handleRouting() {
    let hash = window.location.hash || '#home';
    document.querySelectorAll('.container').forEach(el => el.classList.remove('active'));
    const target = document.querySelector(hash);
    if(target) target.classList.add('active');
}
window.addEventListener('hashchange', handleRouting);

// --- INITIAL LOAD ---
window.onload = () => {
    updateUI();
    handleRouting();
    // Виклик функцій рендеру з data.js (треба додати логіку рендеру списків аналогічно вашому коду)
    if(typeof renderMatches === 'function') renderMatches(); 
};

// Вспоміжні функції (потрібні для роботи кнопок)
function requireAuth() {
    if(!authState.isLoggedIn) { openAuthModal(); return false; }
    return true;
}

function showToast(msg, type) {
    const container = document.getElementById('toast-container');
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.innerText = msg;
    container.appendChild(t);
    setTimeout(() => t.remove(), 3000);
}

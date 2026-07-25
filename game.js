// Инициализация Telegram Mini App
const tg = window.Telegram.WebApp;
tg.expand();

// Состояние игры
const state = {
    balance: parseInt(localStorage.getItem('minerBalance')) || 1000,
    currentGame: 'minesweeper',
    minesweeper: {
        grid: [],
        mines: [],
        revealed: [],
        flagged: [],
        gameOver: false,
        firstClick: true,
        rows: 9,
        cols: 9,
        minesCount: 10,
        flagsUsed: 0
    },
    dice: {
        bet: 50,
        rolling: false
    },
    coinflip: {
        bet: 50,
        choice: 'heads',
        flipping: false
    },
    shop: {
        items: [
            { id: 'theme1', name: 'Тёмная тема', price: 500, owned: false },
            { id: 'theme2', name: 'Космическая тема', price: 1000, owned: false },
            { id: 'theme3', name: 'Золотая тема', price: 2000, owned: false }
        ]
    }
};

// Загрузка сохранённых данных
function loadSave() {
    const saved = localStorage.getItem('minerSave');
    if (saved) {
        try {
            const data = JSON.parse(saved);
            state.balance = data.balance || 1000;
            state.shop.items = data.shopItems || state.shop.items;
        } catch (e) {}
    }
}

// Сохранение данных
function saveGame() {
    localStorage.setItem('minerBalance', state.balance.toString());
    localStorage.setItem('minerSave', JSON.stringify({
        balance: state.balance,
        shopItems: state.shop.items
    }));
}

// Обновление баланса
function updateBalance() {
    document.getElementById('balanceDisplay').textContent = state.balance;
    saveGame();
}

// Показать уведомление
function showNotification(message, type = 'info') {
    const existing = document.querySelector('.notification');
    if (existing) existing.remove();
    
    const notif = document.createElement('div');
    notif.className = 'notification';
    const colors = {
        success: 'rgba(0,255,136,0.2)',
        error: 'rgba(255,68,68,0.2)',
        info: 'rgba(255,215,0,0.2)'
    };
    const textColors = {
        success: '#00ff88',
        error: '#ff4444',
        info: '#ffd700'
    };
    notif.style.background = colors[type] || colors.info;
    notif.style.color = textColors[type] || textColors.info;
    notif.textContent = message;
    
    document.body.appendChild(notif);
    setTimeout(() => notif.remove(), 3000);
}

// ============ САПЁР ============
function initMinesweeper() {
    const ms = state.minesweeper;
    ms.grid = [];
    ms.mines = [];
    ms.revealed = [];
    ms.flagged = [];
    ms.gameOver = false;
    ms.firstClick = true;
    ms.flagsUsed = 0;
    
    for (let i = 0; i < ms.rows; i++) {
        ms.grid[i] = [];
        ms.revealed[i] = [];
        ms.flagged[i] = [];
        for (let j = 0; j < ms.cols; j++) {
            ms.grid[i][j] = 0;
            ms.revealed[i][j] = false;
            ms.flagged[i][j] = false;
        }
    }
}

function placeMines(excludeRow, excludeCol) {
    const ms = state.minesweeper;
    let placed = 0;
    while (placed < ms.minesCount) {
        const row = Math.floor(Math.random() * ms.rows);
        const col = Math.floor(Math.random() * ms.cols);
        if (ms.grid[row][col] === -1 || (row === excludeRow && col === excludeCol)) continue;
        ms.grid[row][col] = -1;
        placed++;
        
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                const nr = row + dr, nc = col + dc;
                if (nr >= 0 && nr < ms.rows && nc >= 0 && nc < ms.cols && ms.grid[nr][nc] !== -1) {
                    ms.grid[nr][nc]++;
                }
            }
        }
    }
}

function revealCell(row, col) {
    const ms = state.minesweeper;
    if (ms.revealed[row][col] || ms.flagged[row][col] || ms.gameOver) return;
    
    if (ms.firstClick) {
        placeMines(row, col);
        ms.firstClick = false;
    }
    
    if (ms.grid[row][col] === -1) {
        ms.revealed[row][col] = true;
        ms.gameOver = true;
        showAllMines();
        renderMinesweeper();
        showNotification('💥 Вы взорвались!', 'error');
        return;
    }
    
    revealCellRecursive(row, col);
    checkWin();
    renderMinesweeper();
}

function revealCellRecursive(row, col) {
    const ms = state.minesweeper;
    if (row < 0 || row >= ms.rows || col < 0 || col >= ms.cols) return;
    if (ms.revealed[row][col] || ms.flagged[row][col] || ms.grid[row][col] === -1) return;
    
    ms.revealed[row][col] = true;
    
    if (ms.grid[row][col] === 0) {
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                revealCellRecursive(row + dr, col + dc);
            }
        }
    }
}

function toggleFlag(row, col) {
    const ms = state.minesweeper;
    if (ms.revealed[row][col] || ms.gameOver) return;
    
    if (ms.flagged[row][col]) {
        ms.flagged[row][col] = false;
        ms.flagsUsed--;
    } else {
        ms.flagged[row][col] = true;
        ms.flagsUsed++;
    }
    renderMinesweeper();
}

function showAllMines() {
    const ms = state.minesweeper;
    for (let i = 0; i < ms.rows; i++) {
        for (let j = 0; j < ms.cols; j++) {
            if (ms.grid[i][j] === -1) {
                ms.revealed[i][j] = true;
            }
        }
    }
}

function checkWin() {
    const ms = state.minesweeper;
    let revealed = 0;
    let total = ms.rows * ms.cols;
    for (let i = 0; i < ms.rows; i++) {
        for (let j = 0; j < ms.cols; j++) {
            if (ms.revealed[i][j]) revealed++;
        }
    }
    if (revealed === total - ms.minesCount) {
        ms.gameOver = true;
        const winAmount = 50 + Math.floor(Math.random() * 50);
        state.balance += winAmount;
        updateBalance();
        showNotification(`🎉 Победа! +${winAmount} монет!`, 'success');
        renderMinesweeper();
    }
}

function renderMinesweeper() {
    const area = document.getElementById('gameArea');
    const ms = state.minesweeper;
    
    let html = `
        <div class="game-title">💣 Сапёр</div>
        <div class="game-info">
            <div class="game-stats">
                <span>💣 ${ms.minesCount}</span>
                <span>🚩 ${ms.flagsUsed}/${ms.minesCount}</span>
            </div>
            <button class="new-game-btn" onclick="startNewGame()">🔄 Новая</button>
        </div>
        <div class="minesweeper-grid" style="grid-template-columns: repeat(${ms.cols}, 1fr)">
    `;
    
    for (let i = 0; i < ms.rows; i++) {
        for (let j = 0; j < ms.cols; j++) {
            let content = '';
            let className = 'cell';
            let clickHandler = `onclick="revealCell(${i}, ${j})"`;
            let contextHandler = `oncontextmenu="event.preventDefault(); toggleFlag(${i}, ${j}); return false;"`;
            
            if (ms.revealed[i][j]) {
                className += ' revealed';
                if (ms.grid[i][j] === -1) {
                    content = '💣';
                    className += ' mine';
                } else if (ms.grid[i][j] > 0) {
                    content = ms.grid[i][j];
                }
                clickHandler = '';
                contextHandler = '';
            } else if (ms.flagged[i][j]) {
                className += ' flagged';
                content = '🚩';
                clickHandler = `onclick="toggleFlag(${i}, ${j})"`;
            }
            
            html += `<div class="${className}" ${clickHandler} ${contextHandler}>${content}</div>`;
        }
    }
    
    html += '</div>';
    area.innerHTML = html;
}

function startNewGame() {
    initMinesweeper();
    renderMinesweeper();
}

// ============ КОСТИ ============
function renderDice() {
    const area = document.getElementById('gameArea');
    const d = state.dice;
    
    area.innerHTML = `
        <div class="game-title">🎲 Кости</div>
        <div class="dice-container">
            <div class="dice" id="dice1">⚀</div>
            <div class="dice" id="dice2">⚀</div>
        </div>
        <div class="bet-controls">
            <button class="bet-btn" onclick="setDiceBet(10)">10</button>
            <button class="bet-btn" onclick="setDiceBet(25)">25</button>
            <button class="bet-btn" onclick="setDiceBet(50)">50</button>
            <button class="bet-btn" onclick="setDiceBet(100)">100</button>
            <button class="bet-btn" onclick="setDiceBet(250)">250</button>
        </div>
        <div style="text-align: center; margin: 10px 0;">
            Ставка: <strong id="diceBetDisplay">${d.bet}</strong> монет
        </div>
        <button class="roll-btn" id="rollDiceBtn" onclick="rollDice()">🎲 Бросить</button>
        <div id="diceResult" class="result-message hidden"></div>
    `;
}

function setDiceBet(amount) {
    if (amount > state.balance) {
        showNotification('Недостаточно монет!', 'error');
        return;
    }
    state.dice.bet = amount;
    document.getElementById('diceBetDisplay').textContent = amount;
}

function rollDice() {
    const d = state.dice;
    if (d.rolling) return;
    if (d.bet > state.balance) {
        showNotification('Недостаточно монет!', 'error');
        return;
    }
    
    d.rolling = true;
    document.getElementById('rollDiceBtn').disabled = true;
    
    const dice1 = document.getElementById('dice1');
    const dice2 = document.getElementById('dice2');
    const resultDiv = document.getElementById('diceResult');
    resultDiv.className = 'result-message hidden';
    
    let count = 0;
    const interval = setInterval(() => {
        const val1 = Math.floor(Math.random() * 6) + 1;
        const val2 = Math.floor(Math.random() * 6) + 1;
        dice1.textContent = getDiceEmoji(val1);
        dice2.textContent = getDiceEmoji(val2);
        count++;
        if (count > 10) {
            clearInterval(interval);
            const result1 = Math.floor(Math.random() * 6) + 1;
            const result2 = Math.floor(Math.random() * 6) + 1;
            dice1.textContent = getDiceEmoji(result1);
            dice2.textContent = getDiceEmoji(result2);
            
            const total = result1 + result2;
            let win = false;
            let message = '';
            let type = 'lose';
            
            if (total === 7 || total === 11) {
                win = true;
                const winAmount = d.bet * 2;
                state.balance += winAmount;
                message = `🎉 Победа! Выпало ${total}! +${winAmount} монет!`;
                type = 'win';
            } else if (total === 2 || total === 3 || total === 12) {
                const loseAmount = d.bet;
                state.balance -= loseAmount;
                message = `😞 Проигрыш! Выпало ${total}! -${loseAmount} монет!`;
                type = 'lose';
            } else {
                message = `🤔 Ничья! Выпало ${total}. Попробуйте ещё!`;
                type = 'draw';
            }
            
            resultDiv.textContent = message;
            resultDiv.className = `result-message ${type}`;
            updateBalance();
            d.rolling = false;
            document.getElementById('rollDiceBtn').disabled = false;
        }
    }, 100);
}

function getDiceEmoji(value) {
    const emojis = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
    return emojis[value - 1] || '⚀';
}

// ============ ОРЁЛ/РЕШКА ============
function renderCoinflip() {
    const area = document.getElementById('gameArea');
    const c = state.coinflip;
    
    area.innerHTML = `
        <div class="game-title">🪙 Орёл/Решка</div>
        <div style="text-align: center; font-size: 80px; margin: 20px 0;" id="coinDisplay">🪙</div>
        <div style="text-align: center; margin: 10px 0;">
            <button class="bet-btn" onclick="setCoinflipChoice('heads')" id="choiceHeads" style="${c.choice === 'heads' ? 'background: rgba(255,215,0,0.3);' : ''}">🦅 Орёл</button>
            <button class="bet-btn" onclick="setCoinflipChoice('tails')" id="choiceTails" style="${c.choice === 'tails' ? 'background: rgba(255,215,0,0.3);' : ''}">🪙 Решка</button>
        </div>
        <div style="text-align: center; margin: 10px 0;">
            Ваш выбор: <strong id="coinChoiceDisplay">${c.choice === 'heads' ? 'Орёл' : 'Решка'}</strong>
        </div>
        <div class="bet-controls">
            <button class="bet-btn" onclick="setCoinflipBet(10)">10</button>
            <button class="bet-btn" onclick="setCoinflipBet(25)">25</button>
            <button class="bet-btn" onclick="setCoinflipBet(50)">50</button>
            <button class="bet-btn" onclick="setCoinflipBet(100)">100</button>
            <button class="bet-btn" onclick="setCoinflipBet(250)">250</button>
        </div>
        <div style="text-align: center; margin: 10px 0;">
            Ставка: <strong id="coinBetDisplay">${c.bet}</strong> монет
        </div>
        <button class="roll-btn" id="flipCoinBtn" onclick="flipCoin()">🪙 Подбросить</button>
        <div id="coinResult" class="result-message hidden"></div>
    `;
}

function setCoinflipChoice(choice) {
    state.coinflip.choice = choice;
    document.getElementById('coinChoiceDisplay').textContent = choice === 'heads' ? 'Орёл' : 'Решка';
    document.getElementById('choiceHeads').style.background = choice === 'heads' ? 'rgba(255,215,0,0.3)' : 'rgba(255,255,255,0.05)';
    document.getElementById('choiceTails').style.background = choice === 'tails' ? 'rgba(255,215,0,0.3)' : 'rgba(255,255,255,0.05)';
}

function setCoinflipBet(amount) {
    if (amount > state.balance) {
        showNotification('Недостаточно монет!', 'error');
        return;
    }
    state.coinflip.bet = amount;
    document.getElementById('coinBetDisplay').textContent = amount;
}

function flipCoin() {
    const c = state.coinflip;
    if (c.flipping) return;
    if (c.bet > state.balance) {
        showNotification('Недостаточно монет!', 'error');
        return;
    }
    
    c.flipping = true;
    document.getElementById('flipCoinBtn').disabled = true;
    
    const coinDisplay = document.getElementById('coinDisplay');
    const resultDiv = document.getElementById('coinResult');
    resultDiv.className = 'result-message hidden';
    
    let count = 0;
    const interval = setInterval(() => {
        coinDisplay.textContent = Math.random() > 0.5 ? '🦅' : '🪙';
        count++;
        if (count > 15) {
            clearInterval(interval);
            const result = Math.random() > 0.5 ? 'heads' : 'tails';
            coinDisplay.textContent = result === 'heads' ? '🦅' : '🪙';
            
            let win = false;
            let message = '';
            let type = 'lose';
            
            if (result === c.choice) {
                win = true;
                const winAmount = c.bet * 2;
                state.balance += winAmount;
                message = `🎉 Победа! +${winAmount} монет!`;
                type = 'win';
            } else {
                const loseAmount = c.bet;
                state.balance -= loseAmount;
                message = `😞 Проигрыш! -${loseAmount} монет!`;
                type = 'lose';
            }
            
            resultDiv.textContent = message + ` Выпало: ${result === 'heads' ? 'Орёл 🦅' : 'Решка 🪙'}`;
            resultDiv.className = `result-message ${type}`;
            updateBalance();
            c.flipping = false;
            document.getElementById('flipCoinBtn').disabled = false;
        }
    }, 80);
}

// ============ МАГАЗИН ============
function renderShop() {
    const area = document.getElementById('gameArea');
    
    let html = `
        <div class="game-title">🛒 Магазин</div>
        <div style="text-align: center; margin-bottom: 15px; opacity: 0.7;">
            Тратьте монеты на улучшения!
        </div>
        <div class="shop-grid">
    `;
    
    state.shop.items.forEach(item => {
        html += `
            <div class="shop-item">
                <div style="font-size: 24px; margin-bottom: 5px;">${item.id === 'theme1' ? '🌙' : item.id === 'theme2' ? '🚀' : '⭐'}</div>
                <div><strong>${item.name}</strong></div>
                ${item.owned ? '<div class="owned">✅ Куплено</div>' : `<div class="price">💰 ${item.price}</div>`}
                ${!item.owned ? `<button onclick="buyItem('${item.id}')">Купить</button>` : ''}
            </div>
        `;
    });
    
    html += '</div>';
    area.innerHTML = html;
}

function buyItem(itemId) {
    const item = state.shop.items.find(i => i.id === itemId);
    if (!item || item.owned) return;
    
    if (state.balance < item.price) {
        showNotification('Недостаточно монет!', 'error');
        return;
    }
    
    state.balance -= item.price;
    item.owned = true;
    updateBalance();
    renderShop();
    showNotification(`✅ Куплено: ${item.name}!`, 'success');
}

// ============ НАВИГАЦИЯ ============
function switchGame(gameId) {
    state.currentGame = gameId;
    
    document.querySelectorAll('.menu-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.game === gameId);
    });
    
    switch(gameId) {
        case 'minesweeper':
            initMinesweeper();
            renderMinesweeper();
            break;
        case 'dice':
            renderDice();
            break;
        case 'coinflip':
            renderCoinflip();
            break;
        case 'shop':
            renderShop();
            break;
    }
}

// ============ ИНИЦИАЛИЗАЦИЯ ============
loadSave();
updateBalance();

document.querySelectorAll('.menu-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        switchGame(btn.dataset.game);
    });
});

initMinesweeper();
renderMinesweeper();

tg.ready();
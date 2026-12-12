let state = { ...initialState };
let currentEventId = "start";
let isGameOver = false;

// --- 界面切换 ---
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(el => el.classList.add('hidden'));
    document.getElementById(screenId).classList.remove('hidden');
}

// --- 侧边栏 ---
function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('active');
    document.getElementById('overlay').classList.toggle('active');
}

// ==========================================
// 新增：剧情系统
// ==========================================
let prologueIndex = 0;

function startNewGame() {
    state = { ...initialState };
    currentEventId = "start";
    isGameOver = false;
    prologueIndex = 0;
    
    showScreen('prologue-screen');
    renderPrologue();
}

function renderPrologue() {
    if (prologueIndex < prologueData.length) {
        document.getElementById('prologue-text').innerText = prologueData[prologueIndex];
    }
}

function nextPrologue() {
    prologueIndex++;
    if (prologueIndex >= prologueData.length) {
        // 剧情播完，进入游戏
        showScreen('game-screen');
        render();
    } else {
        renderPrologue();
    }
}

// 跳过剧情 (注意传了 event，防止点击按钮时冒泡触发了 nextPrologue)
function skipPrologue(e) {
    if (e) e.stopPropagation(); 
    prologueIndex = prologueData.length;
    showScreen('game-screen');
    render();
}

// ==========================================
// 新增：存档与读档系统
// ==========================================
function saveGame(slot) {
    // 收集当前所有的游戏状态
    const saveData = {
        state: state,
        currentEventId: currentEventId,
        isGameOver: isGameOver,
        timestamp: Date.now()
    };
    // 转成字符串存进浏览器的 localStorage
    localStorage.setItem(`oc_game_save_${slot}`, JSON.stringify(saveData));
    alert(`【存档成功】已保存到存档位 ${slot}`);
}

function openLoadModal() {
    const slotsDiv = document.getElementById('load-slots');
    slotsDiv.innerHTML = "";
    
    for (let i = 1; i <= 3; i++) {
        const saved = localStorage.getItem(`oc_game_save_${i}`);
        const btn = document.createElement("button");
        
        if (saved) {
            const data = JSON.parse(saved);
            const date = new Date(data.timestamp).toLocaleString();
            btn.innerText = `存档 ${i}：第 ${data.state.天数} 天 (${date})`;
            btn.onclick = () => loadGame(i);
        } else {
            btn.innerText = `存档 ${i}：空`;
            btn.style.color = "#aaa";
            btn.disabled = true;
        }
        slotsDiv.appendChild(btn);
    }
    
    document.getElementById('load-modal').classList.remove('hidden');
}

function closeLoadModal() {
    document.getElementById('load-modal').classList.add('hidden');
}

function loadGame(slot) {
    const saved = localStorage.getItem(`oc_game_save_${slot}`);
    if (!saved) return;
    
    const data = JSON.parse(saved);
    // 恢复所有数据
    state = data.state;
    currentEventId = data.currentEventId;
    isGameOver = data.isGameOver;
    
    closeLoadModal();
    showScreen('game-screen');
    render();
}

// ==========================================
// 游戏核心逻辑
// ==========================================
function changeState(effect) {
    for (let key in effect) {
        if (key === "天数") continue;
        let newValue = (state[key] || 0) + effect[key];
        if (newValue > 100) newValue = 100;
        if (newValue < 0) newValue = 0;
        state[key] = newValue;
    }
}

function goToNextDay() {
    if (isGameOver) return;
    state.饥饿值 = Math.max(0, state.饥饿值 - 15);
    state.口渴值 = Math.max(0, state.口渴值 - 20);
    state.精力 = Math.max(0, state.精力 - 5);
    state.天数++;

    if (state.生命 <= 0) {
        isGameOver = true;
        currentEventId = "game_over_death";
    } else if (state.天数 > 50) {
        isGameOver = true;
        currentEventId = "ending_50";
    } else {
        currentEventId = "start"; 
    }
    render();
}

function render() {
    // 1. 侧边栏数值
    const sidebarStats = document.getElementById("sidebar-stats");
    sidebarStats.innerHTML = "";
    for (let key in state) {
        if (key === "天数") continue;
        sidebarStats.innerHTML += `
            <div class="sidebar-item">
                <span>${key}</span>
                <span class="val">${state[key]}</span>
            </div>
        `;
    }

    // 2. 顶部天数
    document.getElementById("day-display").innerText = `第 ${state.天数} 天`;

    // 3. 找事件
    const currentEvent = events.find(e => e.id === currentEventId) || events[0];

    // 4. 立绘
    const artBox = document.getElementById("art-box");
    artBox.innerHTML = currentEvent.image ? `<img src="${currentEvent.image}" alt="立绘">` : "";

    // 5. 文本
    document.getElementById("text").innerText = currentEvent.text;

    // 6. 选项
    const optionsDiv = document.getElementById("options");
    optionsDiv.innerHTML = "";

    if (isGameOver) {
        currentEvent.options.forEach(opt => {
            const btn = document.createElement("button");
            btn.innerText = opt.label;
            btn.onclick = () => {
                if (opt.next === "restart") showScreen('menu-screen');
                else {
                    if (opt.effect) changeState(opt.effect);
                    currentEventId = opt.next;
                    render();
                }
            };
            optionsDiv.appendChild(btn);
        });
        return; 
    }

    currentEvent.options.forEach(opt => {
        const btn = document.createElement("button");
        btn.innerText = opt.label;
        btn.onclick = () => {
            if (opt.effect) changeState(opt.effect);
            if (opt.next) currentEventId = opt.next;
            render(); 
        };
        optionsDiv.appendChild(btn);
    });

    const nextDayBtn = document.createElement("button");
    nextDayBtn.innerText = "—— 结束今天的行动 ——";
    nextDayBtn.style.marginTop = "30px";
    nextDayBtn.style.backgroundColor = "#333";
    nextDayBtn.onclick = goToNextDay;
    optionsDiv.appendChild(nextDayBtn);
}

// --- 滑动监听 ---
let touchStartX = 0;
let touchEndX = 0;
document.addEventListener('touchstart', e => { touchStartX = e.changedTouches[0].screenX; });
document.addEventListener('touchend', e => { 
    touchEndX = e.changedTouches[0].screenX;
    const gameScreen = document.getElementById('game-screen');
    if (gameScreen.classList.contains('hidden')) return;
    const sidebar = document.getElementById('sidebar');
    const swipeDistance = touchEndX - touchStartX;
    if (swipeDistance > 50 && !sidebar.classList.contains('active')) toggleSidebar();
    else if (swipeDistance < -50 && sidebar.classList.contains('active')) toggleSidebar();
});

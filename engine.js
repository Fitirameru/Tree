let state = { ...initialState };
let currentEventId = "start";
let isGameOver = false;
let currentLoadContext = 'menu'; // 记录读档是从菜单来的，还是游戏里来的

// --- 设置系统 ---
let settings = {
    confirmBeforeAction: true
};

// 启动时加载设置
function loadSettings() {
    const saved = localStorage.getItem('oc_game_settings');
    if (saved) {
        settings = JSON.parse(saved);
    }
    // 更新UI开关状态
    const toggle = document.getElementById('toggle-confirm');
    if (toggle) toggle.checked = settings.confirmBeforeAction;
}

function toggleConfirmSetting(val) {
    settings.confirmBeforeAction = val;
    localStorage.setItem('oc_game_settings', JSON.stringify(settings));
}

// --- 界面切换 ---
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(el => el.classList.add('hidden'));
    document.getElementById(screenId).classList.remove('hidden');
}

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('active');
    document.getElementById('overlay').classList.toggle('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
}

// ==========================================
// 通用弹窗控制
// ==========================================
function showConfirm(title, msg, onConfirm) {
    if (!settings.confirmBeforeAction) {
        // 如果关了提示，直接执行
        onConfirm();
        return;
    }
    document.getElementById('confirm-title').innerText = title;
    document.getElementById('confirm-msg').innerText = msg;
    
    const btnYes = document.getElementById('btn-confirm-yes');
    // 移除旧的监听器，绑定新的
    const newBtnYes = btnYes.cloneNode(true);
    btnYes.parentNode.replaceChild(newBtnYes, btnYes);
    
    newBtnYes.onclick = () => {
        closeModal('confirm-modal');
        onConfirm();
    };
    
    document.getElementById('confirm-modal').classList.remove('hidden');
}

// ==========================================
// 剧情系统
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
    if (prologueIndex < prologueData.length) document.getElementById('prologue-text').innerText = prologueData[prologueIndex];
}
function nextPrologue() {
    prologueIndex++;
    if (prologueIndex >= prologueData.length) { showScreen('game-screen'); render(); }
    else renderPrologue();
}
function skipPrologue(e) {
    if (e) e.stopPropagation(); 
    prologueIndex = prologueData.length;
    showScreen('game-screen'); render();
}

// ==========================================
// 存档与读档系统
// ==========================================
// 游戏内存档
function saveGame(slot) {
    const saveData = { state: state, currentEventId: currentEventId, isGameOver: isGameOver, timestamp: Date.now() };
    const doSave = () => {
        localStorage.setItem(`oc_game_save_${slot}`, JSON.stringify(saveData));
        alert(`【存档成功】已保存到存档位 ${slot}`);
    };

    // 检查是否已有存档
    if (localStorage.getItem(`oc_game_save_${slot}`)) {
        showConfirm("覆盖存档", `存档 ${slot} 已经有记录了，确定要覆盖吗？`, doSave);
    } else {
        doSave();
    }
}

// 打开读档界面（isFromGame 区分是主菜单打开的还是侧边栏打开的）
function openLoadModal(isFromGame = false) {
    currentLoadContext = isFromGame ? 'game' : 'menu';
    const slotsDiv = document.getElementById('load-slots');
    slotsDiv.innerHTML = "";
    
    for (let i = 1; i <= 3; i++) {
        const saved = localStorage.getItem(`oc_game_save_${i}`);
        const container = document.createElement("div");
        container.className = "slot-container";

        const btn = document.createElement("button");
        btn.className = "slot-btn";
        
        if (saved) {
            const data = JSON.parse(saved);
            const date = new Date(data.timestamp).toLocaleDateString();
            btn.innerText = `存档 ${i}：第 ${data.state.天数} 天 (${date})`;
            btn.onclick = () => confirmLoad(i);
        } else {
            btn.innerText = `存档 ${i}：空`;
            btn.classList.add("empty");
            btn.disabled = true;
        }
        container.appendChild(btn);

        // 如果有存档，追加删除按钮
        if (saved) {
            const delBtn = document.createElement("button");
            delBtn.className = "btn-delete";
            delBtn.innerText = "删除";
            delBtn.onclick = () => confirmDelete(i);
            container.appendChild(delBtn);
        }
        slotsDiv.appendChild(container);
    }
    document.getElementById('load-modal').classList.remove('hidden');
}

// 确认读档
function confirmLoad(slot) {
    const doLoad = () => {
        const data = JSON.parse(localStorage.getItem(`oc_game_save_${slot}`));
        state = data.state;
        currentEventId = data.currentEventId;
        isGameOver = data.isGameOver;
        
        closeModal('load-modal');
        toggleSidebar(); // 如果在游戏里读的档，把侧边栏关掉
        showScreen('game-screen');
        render();
    };

    if (currentLoadContext === 'game') {
        showConfirm("读取存档", "读取后当前进度将会丢失，且无法恢复，确定要读取吗？", doLoad);
    } else {
        doLoad(); // 主菜单点读档不需要警告
    }
}

// 确认删除
function confirmDelete(slot) {
    showConfirm("删除存档", `确定要删除存档 ${slot} 吗？此操作无法撤销。`, () => {
        localStorage.removeItem(`oc_game_save_${slot}`);
        openLoadModal(currentLoadContext === 'game'); // 刷新列表
    });
}

// ==========================================
// 核心游戏逻辑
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

    if (state.生命 <= 0) { isGameOver = true; currentEventId = "game_over_death"; }
    else if (state.天数 > 50) { isGameOver = true; currentEventId = "ending_50"; }
    else { currentEventId = "start"; }
    render();
}

function render() {
    const sidebarStats = document.getElementById("sidebar-stats");
    sidebarStats.innerHTML = "";
    for (let key in state) {
        if (key === "天数") continue;
        sidebarStats.innerHTML += `<div class="sidebar-item"><span>${key}</span><span class="val">${state[key]}</span></div>`;
    }

    document.getElementById("day-display").innerText = `第 ${state.天数} 天`;
    const currentEvent = events.find(e => e.id === currentEventId) || events[0];
    const artBox = document.getElementById("art-box");
    artBox.innerHTML = currentEvent.image ? `<img src="${currentEvent.image}" alt="立绘">` : "";
    document.getElementById("text").innerText = currentEvent.text;

    const optionsDiv = document.getElementById("options");
    optionsDiv.innerHTML = "";

    if (isGameOver) {
        currentEvent.options.forEach(opt => {
            const btn = document.createElement("button");
            btn.innerText = opt.label;
            btn.onclick = () => {
                if (opt.next === "restart") showScreen('menu-screen');
                else { if (opt.effect) changeState(opt.effect); currentEventId = opt.next; render(); }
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
let touchStartX = 0; let touchEndX = 0;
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

// 初始化
loadSettings();

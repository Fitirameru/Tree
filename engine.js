let state = { ...initialState };
let currentEventId = "start";
let isGameOver = false;
let currentLoadContext = 'menu'; 

// --- 设置系统 ---
let settings = { confirmBeforeAction: true };

function loadSettings() {
    const saved = localStorage.getItem('oc_game_settings');
    if (saved) settings = JSON.parse(saved);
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

// --- 通用弹窗 ---
function showConfirm(title, msg, onConfirm) {
    if (!settings.confirmBeforeAction) {
        onConfirm();
        return;
    }
    document.getElementById('confirm-title').innerText = title;
    document.getElementById('confirm-msg').innerText = msg;
    
    const btnYes = document.getElementById('btn-confirm-yes');
    const newBtnYes = btnYes.cloneNode(true);
    btnYes.parentNode.replaceChild(newBtnYes, btnYes);
    
    newBtnYes.onclick = () => {
        closeModal('confirm-modal');
        onConfirm();
    };
    
    document.getElementById('confirm-modal').classList.remove('hidden');
}

// ==========================================
// 剧情系统 (【本次全新升级：打字机效果】)
// ==========================================
let prologueIndex = 0;
let typingTimer = null;
let isTyping = false;
let fullPrologueText = "";
const TYPE_SPEED = 60; // 毫秒/字，60ms是中等偏慢的沉浸速度，可根据喜好调整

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
        fullPrologueText = prologueData[prologueIndex];
        const textEl = document.getElementById('prologue-text');
        textEl.innerText = ""; // 清空屏幕
        let currentLength = 0;
        isTyping = true;
        
        clearInterval(typingTimer); // 防止上一次的定时器没关干净
        typingTimer = setInterval(() => {
            if (currentLength < fullPrologueText.length) {
                textEl.innerText += fullPrologueText.charAt(currentLength);
                currentLength++;
            } else {
                clearInterval(typingTimer);
                isTyping = false; // 打字完成
            }
        }, TYPE_SPEED);
    }
}

function nextPrologue() {
    // 如果正在打字，点击屏幕直接显示全屏字
    if (isTyping) {
        clearInterval(typingTimer);
        document.getElementById('prologue-text').innerText = fullPrologueText;
        isTyping = false;
        return;
    }

    // 如果字已经打完了，再点才切屏
    prologueIndex++;
    if (prologueIndex >= prologueData.length) {
        // 剧情播完，进入游戏
        clearInterval(typingTimer);
        showScreen('game-screen');
        render();
    } else {
        renderPrologue();
    }
}

// 跳过剧情也要清理定时器，防止进入游戏后后台还在疯狂打字
function skipPrologue(e) {
    if (e) e.stopPropagation(); 
    clearInterval(typingTimer);
    isTyping = false;
    prologueIndex = prologueData.length;
    showScreen('game-screen'); 
    render();
}

// ==========================================
// 存档与读档系统
// ==========================================
function saveGame(slot) {
    const saveData = { state: state, currentEventId: currentEventId, isGameOver: isGameOver, timestamp: Date.now() };
    const doSave = () => {
        localStorage.setItem(`oc_game_save_${slot}`, JSON.stringify(saveData));
        alert(`【存档成功】已保存到存档位 ${slot}`);
    };

    if (localStorage.getItem(`oc_game_save_${slot}`)) {
        showConfirm("覆盖存档", `存档 ${slot} 已经有记录了，确定要覆盖吗？`, doSave);
    } else {
        doSave();
    }
}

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

function confirmLoad(slot) {
    const doLoad = () => {
        const data = JSON.parse(localStorage.getItem(`oc_game_save_${slot}`));
        state = data.state;
        currentEventId = data.currentEventId;
        isGameOver = data.isGameOver;
        
        closeModal('load-modal');
        toggleSidebar(); 
        showScreen('game-screen');
        render();
    };

    if (currentLoadContext === 'game') {
        showConfirm("读取存档", "读取后当前进度将会丢失，且无法恢复，确定要读取吗？", doLoad);
    } else {
        doLoad();
    }
}

function confirmDelete(slot) {
    showConfirm("删除存档", `确定要删除存档 ${slot} 吗？此操作无法撤销。`, () => {
        localStorage.removeItem(`oc_game_save_${slot}`);
        openLoadModal(currentLoadContext === 'game'); 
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

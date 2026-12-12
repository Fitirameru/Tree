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

// 【新增】侧边栏二级页面切换
function switchSidebarPage(pageId) {
    document.querySelectorAll('.sidebar-page').forEach(el => el.classList.add('hidden'));
    document.getElementById(pageId).classList.remove('hidden');
    
    // 如果切到背包，就刷新背包渲染
    if (pageId === 'sidebar-bag') {
        renderBag();
    }
    // 如果切到能力值，默认显示战斗数值
    if (pageId === 'sidebar-abilities') {
        switchAbilityTab('combat');
    }
}

// 【新增】能力值 Tab 切换
function switchAbilityTab(tab) {
    document.getElementById('tab-btn-combat').classList.remove('active');
    document.getElementById('tab-btn-skill').classList.remove('active');
    document.getElementById(`tab-btn-${tab}`).classList.add('active');

    const content = document.getElementById('ability-content');
    content.innerHTML = "";
    
    if (tab === 'combat') {
        content.innerHTML = `
            <div class="sidebar-item"><span>攻击力</span><span class="val">${state.攻击力}</span></div>
            <div class="sidebar-item"><span>防御力</span><span class="val">${state.防御力}</span></div>
            <div class="sidebar-item"><span>暴击率</span><span class="val">${state.暴击率}%</span></div>
        `;
    } else {
        content.innerHTML = `
            <div class="sidebar-item"><span>采集能力</span><span class="val">${state.采集能力}</span></div>
        `;
    }
}

// --- 通用弹窗 ---
function showConfirm(title, msg, onConfirm) {
    if (!settings.confirmBeforeAction) { onConfirm(); return; }
    document.getElementById('confirm-title').innerText = title;
    document.getElementById('confirm-msg').innerText = msg;
    const btnYes = document.getElementById('btn-confirm-yes');
    const newBtnYes = btnYes.cloneNode(true);
    btnYes.parentNode.replaceChild(newBtnYes, btnYes);
    newBtnYes.onclick = () => { closeModal('confirm-modal'); onConfirm(); };
    document.getElementById('confirm-modal').classList.remove('hidden');
}
function closeModal(modalId) { document.getElementById(modalId).classList.add('hidden'); }

// --- 剧情系统 ---
let prologueIndex = 0;
let typingTimer = null;
let isTyping = false;
let fullPrologueText = "";
const TYPE_SPEED = 60; 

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
        textEl.innerText = ""; 
        let currentLength = 0;
        isTyping = true;
        clearInterval(typingTimer); 
        typingTimer = setInterval(() => {
            if (currentLength < fullPrologueText.length) {
                textEl.innerText += fullPrologueText.charAt(currentLength);
                currentLength++;
            } else {
                clearInterval(typingTimer);
                isTyping = false;
            }
        }, TYPE_SPEED);
    }
}
function nextPrologue() {
    if (isTyping) {
        clearInterval(typingTimer);
        document.getElementById('prologue-text').innerText = fullPrologueText;
        isTyping = false;
        return;
    }
    prologueIndex++;
    if (prologueIndex >= prologueData.length) {
        clearInterval(typingTimer);
        showScreen('game-screen');
        render();
    } else { renderPrologue(); }
}
function skipPrologue(e) {
    if (e) e.stopPropagation(); 
    clearInterval(typingTimer);
    isTyping = false;
    prologueIndex = prologueData.length;
    showScreen('game-screen'); 
    render();
}

// --- 存档与读档 ---
function saveGame(slot) {
    const saveData = { state: state, currentEventId: currentEventId, isGameOver: isGameOver, timestamp: Date.now() };
    const doSave = () => {
        localStorage.setItem(`oc_game_save_${slot}`, JSON.stringify(saveData));
        alert(`【存档成功】已保存到存档位 ${slot}`);
    };
    if (localStorage.getItem(`oc_game_save_${slot}`)) showConfirm("覆盖存档", `存档 ${slot} 已经有记录了，确定要覆盖吗？`, doSave);
    else doSave();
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
            btn.innerText = `存档 ${i}：第 ${data.state.天数} 天`;
            btn.onclick = () => confirmLoad(i);
        } else {
            btn.innerText = `存档 ${i}：空`;
            btn.classList.add("empty"); btn.disabled = true;
        }
        container.appendChild(btn);
        if (saved) {
            const delBtn = document.createElement("button");
            delBtn.className = "btn-delete"; delBtn.innerText = "删除";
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
        state = data.state; currentEventId = data.currentEventId; isGameOver = data.isGameOver;
        closeModal('load-modal'); toggleSidebar(); showScreen('game-screen'); render();
    };
    if (currentLoadContext === 'game') showConfirm("读取存档", "读取后当前进度将会丢失，且无法恢复，确定要读取吗？", doLoad);
    else doLoad();
}

function confirmDelete(slot) {
    showConfirm("删除存档", `确定要删除存档 ${slot} 吗？此操作无法撤销。`, () => {
        localStorage.removeItem(`oc_game_save_${slot}`);
        openLoadModal(currentLoadContext === 'game'); 
    });
}

// ==========================================
// 【新增】背包系统逻辑
// ==========================================
function renderBag() {
    const bagContent = document.getElementById('bag-content');
    const bagCount = document.getElementById('bag-count');
    bagCount.innerText = `(${state.背包.length}/50)`;
    bagContent.innerHTML = "";

    if (state.背包.length === 0) {
        bagContent.innerHTML = "<p style='text-align:center; color:#aaa; font-size:14px; margin-top:20px;'>空空如也</p>";
        return;
    }

    state.背包.forEach((itemName, index) => {
        const itemDiv = document.createElement("div");
        itemDiv.className = "bag-item";
        itemDiv.innerHTML = `
            <span class="bag-item-name">${itemName}</span>
            <div class="bag-item-actions">
                <button class="btn-use" onclick="useBagItem(${index})">使用</button>
                <button class="btn-drop" onclick="dropBagItem(${index})">扔掉</button>
            </div>
        `;
        bagContent.appendChild(itemDiv);
    });
}

function useBagItem(index) {
    const itemName = state.背包[index];
    const itemData = itemDatabase[itemName];
    
    if (itemData && itemData.effect) {
        // 应用物品效果
        changeState(itemData.effect);
        // 从背包移除
        state.背包.splice(index, 1);
        alert(`使用了 ${itemName}，${Object.keys(itemData.effect).map(k => k + '增加了').join('，')}`);
        renderBag(); // 刷新背包
        render(); // 刷新主界面侧边栏数值
    }
}

function dropBagItem(index) {
    const itemName = state.背包[index];
    showConfirm("扔掉物品", `确定要扔掉 ${itemName} 吗？`, () => {
        state.背包.splice(index, 1);
        renderBag();
    });
}

// ==========================================
// 核心游戏逻辑
// ==========================================
function changeState(effect) {
    for (let key in effect) {
        if (key === "天数" || key === "背包") continue;
        let newValue = (state[key] || 0) + effect[key];
        // 这里限制了生命、精力等属性，但技能等不限制100
        if (["精力", "生命", "饥饿值", "口渴值"].includes(key)) {
            if (newValue > 100) newValue = 100;
            if (newValue < 0) newValue = 0;
        }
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
    // 只渲染最基础的四项在主页，其他的在二级页
    ["精力", "生命", "饥饿值", "口渴值"].forEach(key => {
        sidebarStats.innerHTML += `<div class="sidebar-item"><span>${key}</span><span class="val">${state[key]}</span></div>`;
    });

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
            
            // 【特殊拦截】：如果选项带有 action
            if (opt.action === "searchBeach") {
                state.采集能力 += 1; // 无论捡没捡到，技能+1
                let gotCoconut = Math.random() < 0.5; // 50%概率
                
                if (gotCoconut) {
                    if (state.背包.length < 50) {
                        state.背包.push("椰子");
                        // 找到下一个事件，强行修改文本告诉玩家结果
                        let nextEvt = events.find(e => e.id === opt.next);
                        if(nextEvt) nextEvt.text = "【占位文本：搜寻结束。你幸运地发现了一个椰子！(已放入背包)】";
                    } else {
                        let nextEvt = events.find(e => e.id === opt.next);
                        if(nextEvt) nextEvt.text = "【占位文本：搜寻结束。你发现了椰子，但背包已经满了！】";
                    }
                } else {
                    let nextEvt = events.find(e => e.id === opt.next);
                    if(nextEvt) nextEvt.text = "【占位文本：搜寻结束。你一无所获，但积累了经验。】";
                }
            }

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
    // 只有在侧边栏的主页，才允许通过滑动关闭侧边栏，防止在背包页滑动导致误触
    if (swipeDistance > 50 && !sidebar.classList.contains('active')) toggleSidebar();
    else if (swipeDistance < -50 && sidebar.classList.contains('active') && document.getElementById('sidebar-main').classList.contains('hidden') === false) toggleSidebar();
});

// 初始化
loadSettings();

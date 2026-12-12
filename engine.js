let state = { ...initialState };
let currentEventId = "start";
let isGameOver = false;
let currentLoadContext = 'menu'; 
let currentCodexTab = 'items'; // 当前查看的图鉴页签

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
function switchSidebarPage(pageId) {
    document.querySelectorAll('.sidebar-page').forEach(el => el.classList.add('hidden'));
    document.getElementById(pageId).classList.remove('hidden');
    if (pageId === 'sidebar-bag') renderBag();
    if (pageId === 'sidebar-abilities') switchAbilityTab('combat');
}

// --- 弹窗 ---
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

// ==========================================
// 【新增】图鉴系统逻辑
// ==========================================
function openCodex() {
    showScreen('codex-screen');
    switchCodexTab('items'); // 默认打开物品页
}

function switchCodexTab(tab) {
    currentCodexTab = tab;
    // 切换按钮高亮
    document.querySelectorAll('.codex-tab-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`codex-tab-${tab}`).classList.add('active');

    const listDiv = document.getElementById('codex-list');
    const progressText = document.getElementById('codex-progress');
    listDiv.innerHTML = "";

    let db, unlockedList;

    if (tab === 'items') {
        db = itemDatabase; unlockedList = state.unlockedItems;
    } else if (tab === 'events') {
        db = eventDatabase; unlockedList = state.unlockedEvents;
    } else {
        db = characterDatabase; unlockedList = state.unlockedCharacters;
    }

    const allKeys = Object.keys(db);
    let unlockedCount = 0;

    allKeys.forEach(key => {
        const isUnlocked = unlockedList.includes(key);
        if (isUnlocked) unlockedCount++;

        const itemDiv = document.createElement("div");
        itemDiv.className = `codex-item ${isUnlocked ? 'unlocked' : 'locked'}`;
        
        if (isUnlocked) {
            itemDiv.innerText = db[key].name;
            // 只有物品页签点击才弹出详情
            if (tab === 'items') {
                itemDiv.onclick = () => showItemDetail(key);
            }
        } else {
            itemDiv.innerText = "？？？";
        }
        listDiv.appendChild(itemDiv);
    });

    progressText.innerText = `收集度：${unlockedCount} / ${allKeys.length}`;
}

function showItemDetail(itemKey) {
    const item = itemDatabase[itemKey];
    document.getElementById('codex-detail-name').innerText = item.name;
    document.getElementById('codex-detail-desc').innerText = item.codexDesc;
    
    // 生成属性影响文本
    let effectText = "";
    for (let k in item.effect) {
        effectText += `${k} +${item.effect[k]}<br>`;
    }
    document.getElementById('codex-detail-effect').innerHTML = effectText || "无";

    document.getElementById('codex-detail-modal').classList.remove('hidden');
}

// 显示右上角 Toast 提示
let toastTimer = null;
function showToast(title, sub) {
    const toast = document.getElementById('toast');
    document.getElementById('toast-title').innerText = title;
    document.getElementById('toast-sub').innerText = sub;
    
    toast.classList.add('show');
    
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.remove('show');
    }, 2500); // 2.5秒后自动消失
}

// 解锁物品逻辑（如果已解锁则什么都不做）
function unlockItem(itemKey) {
    if (!state.unlockedItems.includes(itemKey)) {
        state.unlockedItems.push(itemKey);
        showToast(`你发现了${itemDatabase[itemKey].name}！`, "图鉴已解锁");
    }
}

// ==========================================
// 剧情与存档系统
// ==========================================
let prologueIndex = 0, typingTimer = null, isTyping = false, fullPrologueText = "";
const TYPE_SPEED = 60; 

function startNewGame() {
    state = { ...initialState }; currentEventId = "start"; isGameOver = false; prologueIndex = 0;
    showScreen('prologue-screen'); renderPrologue();
}
function renderPrologue() {
    if (prologueIndex < prologueData.length) {
        fullPrologueText = prologueData[prologueIndex];
        const textEl = document.getElementById('prologue-text');
        textEl.innerText = ""; let currentLength = 0; isTyping = true;
        clearInterval(typingTimer); 
        typingTimer = setInterval(() => {
            if (currentLength < fullPrologueText.length) {
                textEl.innerText += fullPrologueText.charAt(currentLength); currentLength++;
            } else { clearInterval(typingTimer); isTyping = false; }
        }, TYPE_SPEED);
    }
}
function nextPrologue() {
    if (isTyping) { clearInterval(typingTimer); document.getElementById('prologue-text').innerText = fullPrologueText; isTyping = false; return; }
    prologueIndex++;
    if (prologueIndex >= prologueData.length) { clearInterval(typingTimer); showScreen('game-screen'); render(); } 
    else renderPrologue();
}
function skipPrologue(e) { if (e) e.stopPropagation(); clearInterval(typingTimer); isTyping = false; prologueIndex = prologueData.length; showScreen('game-screen'); render(); }

function saveGame(slot) {
    const saveData = { state: state, currentEventId: currentEventId, isGameOver: isGameOver, timestamp: Date.now() };
    const doSave = () => { localStorage.setItem(`oc_game_save_${slot}`, JSON.stringify(saveData)); alert(`【存档成功】`); };
    if (localStorage.getItem(`oc_game_save_${slot}`)) showConfirm("覆盖存档", `存档 ${slot} 已经有记录了，确定要覆盖吗？`, doSave);
    else doSave();
}
function openLoadModal(isFromGame = false) {
    currentLoadContext = isFromGame ? 'game' : 'menu';
    const slotsDiv = document.getElementById('load-slots'); slotsDiv.innerHTML = "";
    for (let i = 1; i <= 3; i++) {
        const saved = localStorage.getItem(`oc_game_save_${i}`);
        const container = document.createElement("div"); container.className = "slot-container";
        const btn = document.createElement("button"); btn.className = "slot-btn";
        if (saved) {
            const data = JSON.parse(saved); btn.innerText = `存档 ${i}：第 ${data.state.天数} 天`;
            btn.onclick = () => confirmLoad(i);
        } else { btn.innerText = `存档 ${i}：空`; btn.classList.add("empty"); btn.disabled = true; }
        container.appendChild(btn);
        if (saved) {
            const delBtn = document.createElement("button"); delBtn.className = "btn-delete"; delBtn.innerText = "删除";
            delBtn.onclick = () => confirmDelete(i); container.appendChild(delBtn);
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
function confirmDelete(slot) { showConfirm("删除存档", `确定要删除存档 ${slot} 吗？`, () => { localStorage.removeItem(`oc_game_save_${slot}`); openLoadModal(currentLoadContext === 'game'); }); }

// ==========================================
// 背包与核心逻辑
// ==========================================
function renderBag() {
    const bagContent = document.getElementById('bag-content');
    const bagCount = document.getElementById('bag-count');
    bagCount.innerText = `(${state.背包.length}/50)`;
    bagContent.innerHTML = "";
    if (state.背包.length === 0) { bagContent.innerHTML = "<p style='text-align:center; color:#aaa; font-size:14px;'>空空如也</p>"; return; }

    state.背包.forEach((itemName, index) => {
        const itemData = itemDatabase[itemName];
        const itemDiv = document.createElement("div"); itemDiv.className = "bag-item";
        itemDiv.innerHTML = `
            <div class="bag-item-info">
                <span class="bag-item-name">${itemName}</span>
                <span class="bag-item-desc">${itemData ? itemData.bagDesc : ""}</span>
            </div>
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
        changeState(itemData.effect); state.背包.splice(index, 1);
        alert(`使用了 ${itemName}`);
        renderBag(); render();
    }
}
function dropBagItem(index) {
    const itemName = state.背包[index];
    showConfirm("扔掉物品", `确定要扔掉 ${itemName} 吗？`, () => { state.背包.splice(index, 1); renderBag(); });
}

function switchAbilityTab(tab) {
    document.getElementById('tab-btn-combat').classList.remove('active');
    document.getElementById('tab-btn-skill').classList.remove('active');
    document.getElementById(`tab-btn-${tab}`).classList.add('active');
    const content = document.getElementById('ability-content'); content.innerHTML = "";
    if (tab === 'combat') {
        content.innerHTML = `<div class="sidebar-item"><span>攻击力</span><span class="val">${state.攻击力}</span></div><div class="sidebar-item"><span>防御力</span><span class="val">${state.防御力}</span></div><div class="sidebar-item"><span>暴击率</span><span class="val">${state.暴击率}%</span></div>`;
    } else {
        content.innerHTML = `<div class="sidebar-item"><span>采集能力</span><span class="val">${state.采集能力}</span></div>`;
    }
}

function changeState(effect) {
    for (let key in effect) {
        if (key === "天数" || key === "背包") continue;
        let newValue = (state[key] || 0) + effect[key];
        if (["精力", "生命", "饥饿值", "口渴值"].includes(key)) {
            if (newValue > 100) newValue = 100;
            if (newValue < 0) newValue = 0;
        }
        state[key] = newValue;
    }
}

function goToNextDay() {
    if (isGameOver) return;
    state.饥饿值 = Math.max(0, state.饥饿值 - 15); state.口渴值 = Math.max(0, state.口渴值 - 20); state.精力 = Math.max(0, state.精力 - 5); state.天数++;
    if (state.生命 <= 0) { isGameOver = true; currentEventId = "game_over_death"; }
    else if (state.天数 > 50) { isGameOver = true; currentEventId = "ending_50"; }
    else { currentEventId = "start"; }
    render();
}

function render() {
    const sidebarStats = document.getElementById("sidebar-stats");
    sidebarStats.innerHTML = "";
    ["精力", "生命", "饥饿值", "口渴值"].forEach(key => {
        sidebarStats.innerHTML += `<div class="sidebar-item"><span>${key}</span><span class="val">${state[key]}</span></div>`;
    });

    document.getElementById("day-display").innerText = `第 ${state.天数} 天`;
    const currentEvent = events.find(e => e.id === currentEventId) || events[0];
    document.getElementById("art-box").innerHTML = currentEvent.image ? `<img src="${currentEvent.image}">` : "";
    document.getElementById("text").innerText = currentEvent.text;

    const optionsDiv = document.getElementById("options"); optionsDiv.innerHTML = "";
    if (isGameOver) {
        currentEvent.options.forEach(opt => {
            const btn = document.createElement("button"); btn.innerText = opt.label;
            btn.onclick = () => { if (opt.next === "restart") showScreen('menu-screen'); else { if (opt.effect) changeState(opt.effect); currentEventId = opt.next; render(); } };
            optionsDiv.appendChild(btn);
        });
        return; 
    }

    currentEvent.options.forEach(opt => {
        const btn = document.createElement("button"); btn.innerText = opt.label;
        btn.onclick = () => {
            if (opt.effect) changeState(opt.effect);
            if (opt.action === "searchBeach") {
                state.采集能力 += 1; 
                let gotCoconut = Math.random() < 0.5; 
                if (gotCoconut) {
                    if (state.背包.length < 50) {
                        state.背包.push("椰子");
                        unlockItem("椰子"); // 【新增】触发图鉴解锁和弹窗提示
                        let nextEvt = events.find(e => e.id === opt.next); if(nextEvt) nextEvt.text = "【搜寻结束。你幸运地发现了一个椰子！(已放入背包)】";
                    } else {
                        let nextEvt = events.find(e => e.id === opt.next); if(nextEvt) nextEvt.text = "【搜寻结束。你发现了椰子，但背包已经满了！】";
                    }
                } else {
                    let nextEvt = events.find(e => e.id === opt.next); if(nextEvt) nextEvt.text = "【搜寻结束。你一无所获，但积累了经验。】";
                }
            }
            if (opt.next) currentEventId = opt.next; render(); 
        };
        optionsDiv.appendChild(btn);
    });

    const nextDayBtn = document.createElement("button");
    nextDayBtn.innerText = "—— 结束今天的行动 ——"; nextDayBtn.style.marginTop = "30px"; nextDayBtn.style.backgroundColor = "#333";
    nextDayBtn.onclick = goToNextDay; optionsDiv.appendChild(nextDayBtn);
}

let touchStartX = 0; let touchEndX = 0;
document.addEventListener('touchstart', e => { touchStartX = e.changedTouches[0].screenX; });
document.addEventListener('touchend', e => { 
    touchEndX = e.changedTouches[0].screenX;
    const gameScreen = document.getElementById('game-screen');
    if (gameScreen.classList.contains('hidden')) return;
    const sidebar = document.getElementById('sidebar');
    const swipeDistance = touchEndX - touchStartX;
    if (swipeDistance > 50 && !sidebar.classList.contains('active')) toggleSidebar();
    else if (swipeDistance < -50 && sidebar.classList.contains('active') && document.getElementById('sidebar-main').classList.contains('hidden') === false) toggleSidebar();
});

loadSettings();

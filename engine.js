let state = { ...initialState };
let currentEventId = "start";
let isGameOver = false;
let currentLoadContext = 'menu'; 
let currentCodexTab = 'items';
let currentSlotMode = 'load';
let globalCodex = { items: [], events: [], characters: [] };

function loadGlobalCodex() { const saved = localStorage.getItem('oc_game_codex'); if (saved) globalCodex = JSON.parse(saved); }
function saveGlobalCodex() { localStorage.setItem('oc_game_codex', JSON.stringify(globalCodex)); }

let settings = { confirmBeforeAction: true, showProb: true };
function loadSettings() {
    const saved = localStorage.getItem('oc_game_settings');
    if (saved) settings = { ...settings, ...JSON.parse(saved) };
    document.getElementById('toggle-confirm').checked = settings.confirmBeforeAction;
    document.getElementById('toggle-show-prob').checked = settings.showProb;
}
function toggleConfirmSetting(val) { settings.confirmBeforeAction = val; localStorage.setItem('oc_game_settings', JSON.stringify(settings)); }
function toggleShowProbSetting(val) { settings.showProb = val; localStorage.setItem('oc_game_settings', JSON.stringify(settings)); render(); }
function resetSettings() {
    settings.confirmBeforeAction = true; settings.showProb = true;
    document.getElementById('toggle-confirm').checked = true; document.getElementById('toggle-show-prob').checked = true;
    localStorage.setItem('oc_game_settings', JSON.stringify(settings)); render();
    showToast("设置已重置", "所有选项已恢复为默认开启状态");
}

function showScreen(screenId) { document.querySelectorAll('.screen').forEach(el => el.classList.add('hidden')); document.getElementById(screenId).classList.remove('hidden'); }
function enterMenu() { document.getElementById('welcome-screen').classList.add('hidden'); showScreen('menu-screen'); }
function toggleSidebar() { document.getElementById('sidebar').classList.toggle('active'); document.getElementById('overlay').classList.toggle('active'); }
function switchSidebarPage(pageId) { document.querySelectorAll('.sidebar-page').forEach(el => el.classList.add('hidden')); document.getElementById(pageId).classList.remove('hidden'); if (pageId === 'sidebar-abilities') switchAbilityTab('combat'); }
function closeModal(modalId) { document.getElementById(modalId).classList.add('hidden'); }

function showConfirm(title, msg, onConfirm) {
    if (!settings.confirmBeforeAction) { onConfirm(); return; }
    document.getElementById('confirm-title').innerText = title;
    document.getElementById('confirm-msg').innerText = msg;
    document.getElementById('btn-confirm-cancel').style.display = 'block'; 
    const btnYes = document.getElementById('btn-confirm-yes');
    const newBtnYes = btnYes.cloneNode(true); btnYes.parentNode.replaceChild(newBtnYes, btnYes);
    newBtnYes.onclick = () => { closeModal('confirm-modal'); onConfirm(); };
    document.getElementById('confirm-modal').classList.remove('hidden');
}
function showAlert(title, msg) {
    document.getElementById('confirm-title').innerText = title; document.getElementById('confirm-msg').innerText = msg;
    document.getElementById('btn-confirm-cancel').style.display = 'none'; 
    const btnYes = document.getElementById('btn-confirm-yes');
    const newBtnYes = btnYes.cloneNode(true); btnYes.parentNode.replaceChild(newBtnYes, btnYes);
    newBtnYes.onclick = () => { closeModal('confirm-modal'); };
    document.getElementById('confirm-modal').classList.remove('hidden');
}

function confirmExitToMenu() {
    const currentCore = JSON.stringify({ state: state, currentEventId: currentEventId, isGameOver: isGameOver });
    let isSaved = false;
    for (let i = 1; i <= 3; i++) {
        const saved = localStorage.getItem(`oc_game_save_${i}`);
        if (saved) {
            const data = JSON.parse(saved);
            const savedCore = JSON.stringify({ state: data.state, currentEventId: data.currentEventId, isGameOver: data.isGameOver });
            if (currentCore === savedCore) { isSaved = true; break; }
        }
    }
    if (isSaved) { toggleSidebar(); showScreen('menu-screen'); } 
    else { showConfirm("返回主菜单", "当前进度还未保存，如果返回将会丢失。确定要返回主菜单吗？", () => { toggleSidebar(); showScreen('menu-screen'); }); }
}

function openBag() { toggleSidebar(); showScreen('bag-screen'); renderBagScreen(); }
function openEquipment() { toggleSidebar(); showScreen('equipment-screen'); renderEquipmentScreen(); }

function renderEquipmentScreen() {
    const slots = { "头部": "slot-head", "身体": "slot-body", "左手": "slot-lh", "右手": "slot-rh", "鞋子": "slot-shoes", "饰品": "slot-accessory" };
    for (let type in slots) {
        const el = document.getElementById(slots[type]);
        const itemKey = state.装备栏[type];
        if (itemKey) {
            const item = itemDatabase[itemKey];
            el.innerHTML = `<div class="equip-item-card"><span class="equip-item-name">${item.name}</span><button onclick="unequipItem('${type}')" style="padding: 4px 8px; font-size: 12px; width: auto; background: #ff3b30; border:none;">卸下</button></div>`;
        } else {
            el.innerHTML = `<span class="equip-empty">空</span>`;
        }
    }
}

function equipItemFromBag(index) {
    const itemKey = state.背包[index];
    const itemData = itemDatabase[itemKey];
    if (!itemData || !itemData.equipType) return;
    const type = itemData.equipType;
    const currentEquipped = state.装备栏[type];
    
    state.背包.splice(index, 1);
    state.装备栏[type] = itemKey;
    if (currentEquipped) state.背包.push(currentEquipped);
    
    let subText = `已装备至[${type}]栏位`;
    if (itemData.buffs) {
        let buffStrs = [];
        if (itemData.buffs.正面概率) buffStrs.push(`正面概率+${itemData.buffs.正面概率 * 100}%`);
        if (itemData.buffs.负面概率) buffStrs.push(`负面概率${itemData.buffs.负面概率 * 100}%`);
        if (buffStrs.length > 0) subText += ` (${buffStrs.join('，')})`;
    }
    showToast(`装备了 ${itemData.name}`, subText);
    renderBagScreen();
}

function unequipItem(type) {
    const itemKey = state.装备栏[type];
    if (getBagTotalWeight() + itemDatabase[itemKey].weight > state.背包上限) { 
        showAlert("背包超重", "背包重量不足，无法卸下装备！"); return; 
    }
    state.背包.push(itemKey);
    state.装备栏[type] = null;
    
    // 身体部位的特殊文案
    if (type === "身体") {
        showToast(`卸下了 ${itemDatabase[itemKey].name}`, "似乎有点不体面，但在荒岛上似乎也没事。");
    } else {
        showToast(`卸下了 ${itemDatabase[itemKey].name}`, `${type}栏位已空出，加成效用已移除`);
    }
    
    renderEquipmentScreen();
}

function getBagTotalWeight() {
    let total = 0;
    state.背包.forEach(itemName => {
        if (itemDatabase[itemName]) total += itemDatabase[itemName].weight || 0;
    });
    return Math.round(total * 100) / 100; 
}

function renderBagScreen() {
    const currentWeight = getBagTotalWeight();
    document.getElementById('bag-count').innerText = `(${currentWeight.toFixed(2)}kg / ${state.背包上限.toFixed(2)}kg)`;
    
    const equipSlot = document.getElementById('equip-slot');
    if (state.装备的容器) {
        const containerData = itemDatabase[state.装备的容器];
        equipSlot.innerHTML = `<div class="equip-card"><div><div style="font-weight:bold;">${containerData.name}</div><div style="font-size:12px; opacity:0.8;">容量 +${containerData.capacity}kg</div></div><button onclick="unequipContainer()">卸下</button></div>`;
    } else { equipSlot.innerHTML = `<div class="empty-equip">未装备容器</div>`; }

    const list = document.getElementById('bag-list'); list.innerHTML = "";
    if (state.背包.length === 0) { list.innerHTML = `<div class="empty-equip">空空如也</div>`; return; }
    
    state.背包.forEach((itemName, index) => {
        const itemData = itemDatabase[itemName];
        const div = document.createElement("div"); div.className = "bag-card";
        let useBtnHtml = `<button class="btn-use" onclick="useBagItem(${index})">使用</button>`;
        if (itemData) {
            if (itemData.equipType) useBtnHtml = `<button class="btn-use" onclick="equipItemFromBag(${index})">装备</button>`;
            else if (itemData.isContainer) useBtnHtml = `<button class="btn-use" onclick="equipContainerFromBag(${index})">装备</button>`;
            else if (itemName === "贝壳") useBtnHtml = `<button class="btn-use" disabled style="background-color: #333; color:#777;">使用</button>`;
        }
        div.innerHTML = `<div class="bag-card-info"><span class="bag-card-name">${itemName}</span><span class="bag-card-desc">${itemData ? itemData.bagDesc : ""}</span></div><div class="bag-card-actions">${useBtnHtml}<button class="btn-drop" onclick="dropBagItem(${index})">扔掉</button></div>`;
        list.appendChild(div);
    });
}

function equipContainerFromBag(index) {
    if (state.装备的容器) { showAlert("无法装备", "你已经装备了一个容器，请先卸下当前容器。"); return; }
    const containerKey = state.背包[index]; const containerData = itemDatabase[containerKey];
    state.背包.splice(index, 1); state.装备的容器 = containerKey; state.背包上限 += containerData.capacity;
    renderBagScreen();
}
function unequipContainer() {
    if (!state.装备的容器) return;
    const containerKey = state.装备的容器; const containerData = itemDatabase[containerKey]; const capacityLoss = containerData.capacity;
    
    const newLimit = state.背包上限 - capacityLoss;
    if (getBagTotalWeight() + containerData.weight > newLimit) { 
        showAlert("无法卸下", `背包承重不足！卸下后承重上限将减至 ${newLimit.toFixed(2)}kg，无法装下当前的物品和容器本身。请先清理背包。`); 
        return; 
    }
    
    showConfirm("卸下容器", `确定要卸下 ${containerData.name} 吗？承重上限将减少 ${capacityLoss}kg。`, () => {
        state.背包上限 -= capacityLoss; state.装备的容器 = null; state.背包.push(containerKey); renderBagScreen();
    });
}

function useBagItem(index) {
    const itemName = state.背包[index]; const itemData = itemDatabase[itemName];
    if (itemData && itemData.effect) {
        let hasPositive = false; let isAllPositiveFull = true;
        for (let key in itemData.effect) {
            let val = itemData.effect[key];
            if (val > 0) { hasPositive = true; let limit = ["精力", "生命", "饥饿值", "口渴值"].includes(key) ? 100 : 999999; if (state[key] < limit) isAllPositiveFull = false; }
        }
        const doUse = () => {
            if (itemData.timeCost) addTime(itemData.timeCost);
            changeState(itemData.effect); 
            state.背包.splice(index, 1);
            let subText = itemData.effectDesc || "已使用";
            showToast(`使用了 ${itemName}`, subText);
            renderBagScreen(); render();
        };
        if (hasPositive && isAllPositiveFull) { showConfirm("属性已满", `确定还要使用 ${itemName} 吗？`, doUse); } else { doUse(); }
    }
}
function dropBagItem(index) { const itemName = state.背包[index]; showConfirm("扔掉物品", `确定要扔掉 ${itemName} 吗？`, () => { state.背包.splice(index, 1); renderBagScreen(); }); }

function openCodex() { showScreen('codex-screen'); switchCodexTab('items'); }
function clearCodex() { showConfirm("清空图鉴", "确定要清除吗？", () => { globalCodex = { items: [], events: [], characters: [] }; saveGlobalCodex(); switchCodexTab(currentCodexTab); showToast("已清空", ""); }); }
function switchCodexTab(tab) {
    currentCodexTab = tab; document.querySelectorAll('.tab-buttons button').forEach(btn => btn.classList.remove('active')); document.getElementById(`codex-tab-${tab}`).classList.add('active');
    const listDiv = document.getElementById('codex-list'); const progressText = document.getElementById('codex-progress'); listDiv.innerHTML = "";
    let db, unlockedList;
    if (tab === 'items') { db = itemDatabase; unlockedList = globalCodex.items; } else if (tab === 'events') { db = eventDatabase; unlockedList = globalCodex.events; } else { db = characterDatabase; unlockedList = globalCodex.characters; }
    const allKeys = Object.keys(db); let unlockedCount = 0;
    if (allKeys.length === 0) { listDiv.innerHTML = "<div class='codex-empty'>这里还没有内容</div>"; progressText.innerText = `收集度：0 / 0`; return; }
    allKeys.forEach(key => {
        const isUnlocked = unlockedList.includes(key); if (isUnlocked) unlockedCount++;
        const itemDiv = document.createElement("div"); itemDiv.className = `codex-item ${isUnlocked ? 'unlocked' : 'locked'}`;
        if (isUnlocked) { itemDiv.innerText = db[key].name; if (tab === 'items') itemDiv.onclick = () => showItemDetail(key); } else { itemDiv.innerText = "？？？"; }
        listDiv.appendChild(itemDiv);
    });
    progressText.innerText = `收集度：${unlockedCount} / ${allKeys.length}`;
}
function showItemDetail(itemKey) {
    const item = itemDatabase[itemKey]; document.getElementById('codex-detail-name').innerText = item.name; document.getElementById('codex-detail-desc').innerText = item.codexDesc;
    let effectText = ""; if (item.effect) { for (let k in item.effect) effectText += `${k} +${item.effect[k]}<br>`; }
    if (item.isContainer) effectText += `承重上限 +${item.capacity}kg<br>`;
    if (item.buffs) { for (let k in item.buffs) effectText += `${k}事件倍率 ${item.buffs[k] * 100}%<br>`; }
    if (item.warmth) effectText += `保暖度 +${item.warmth}<br>`;
    if (item.weight) effectText += `<span style="color:#888;">物品重量：${item.weight.toFixed(2)}kg</span>`;
    document.getElementById('codex-detail-effect').innerHTML = effectText || "无"; document.getElementById('codex-detail-modal').classList.remove('hidden');
}
let toastTimer = null;
function showToast(title, sub) { const toast = document.getElementById('toast'); document.getElementById('toast-title').innerText = title; document.getElementById('toast-sub').innerText = sub; toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => { toast.classList.remove('show'); }, 2500); }
function unlockItem(itemKey) { if (!globalCodex.items.includes(itemKey)) { globalCodex.items.push(itemKey); saveGlobalCodex(); showToast(`你发现了${itemDatabase[itemKey].name}！`, "图鉴已解锁"); } }

let prologueIndex = 0, typingTimer = null, isTyping = false, fullPrologueText = "";
const TYPE_SPEED = 60; 

function startNewGame() { 
    state = JSON.parse(JSON.stringify(initialState)); 
    state.已解锁地区 = []; 
    state.气温 = Math.floor(Math.random() * 17) + 16; 
    let initWeathers = ["晴", "多云", "阴"];
    state.天气 = initWeathers[Math.floor(Math.random() * initWeathers.length)];
    currentEventId = "start"; 
    isGameOver = false; 
    prologueIndex = 0; 
    showScreen('prologue-screen'); 
    renderPrologue(); 
}
function renderPrologue() {
    if (prologueIndex < prologueData.length) {
        fullPrologueText = prologueData[prologueIndex];
        const textEl = document.getElementById('prologue-text-content'); 
        textEl.innerText = ""; 
        let currentLength = 0; 
        isTyping = true;
        document.getElementById('prologue-hint').classList.add('hidden');
        clearInterval(typingTimer); 
        typingTimer = setInterval(() => {
            if (currentLength < fullPrologueText.length) {
                textEl.innerText += fullPrologueText.charAt(currentLength); 
                currentLength++;
            } else { 
                clearInterval(typingTimer); 
                isTyping = false; 
                document.getElementById('prologue-hint').classList.remove('hidden');
            }
        }, TYPE_SPEED);
    }
}
function nextPrologue() {
    if (isTyping) { 
        clearInterval(typingTimer); 
        document.getElementById('prologue-text-content').innerText = fullPrologueText; 
        isTyping = false; 
        document.getElementById('prologue-hint').classList.remove('hidden');
        return; 
    }
    prologueIndex++;
    if (prologueIndex >= prologueData.length) { 
        clearInterval(typingTimer); 
        document.getElementById('prologue-hint').classList.add('hidden'); 
        if (!state.已解锁地区.includes("海滩")) { addExplorationProgress("海滩", 0); }
        showScreen('game-screen'); 
        render(); 
    } else {
        renderPrologue();
    }
}
function skipPrologue(e) { 
    if (e) e.stopPropagation(); 
    clearInterval(typingTimer); 
    isTyping = false; 
    prologueIndex = prologueData.length; 
    document.getElementById('prologue-hint').classList.add('hidden'); 
    if (!state.已解锁地区.includes("海滩")) { addExplorationProgress("海滩", 0); }
    showScreen('game-screen'); 
    render(); 
}

function saveGame(slot) {
    const saveData = { state: state, currentEventId: currentEventId, isGameOver: isGameOver, timestamp: Date.now() };
    const existingSaveStr = localStorage.getItem(`oc_game_save_${slot}`);
    if (existingSaveStr) {
        const existingSave = JSON.parse(existingSaveStr);
        const currentCore = JSON.stringify({ state: state, currentEventId: currentEventId, isGameOver: isGameOver });
        const existingCore = JSON.stringify({ state: existingSave.state, currentEventId: existingSave.currentEventId, isGameOver: existingSave.isGameOver });
        if (currentCore === existingCore) { showToast("无需覆盖", "当前状态已是最新存档"); closeModal('load-modal'); return; }
        showConfirm("覆盖存档", `存档 ${slot} 已存在，确定覆盖吗？`, () => { localStorage.setItem(`oc_game_save_${slot}`, JSON.stringify(saveData)); showToast("存档成功", `已保存到存档位 ${slot}`); closeModal('load-modal'); openSlotModal('save', currentLoadContext === 'game'); });
    } else { localStorage.setItem(`oc_game_save_${slot}`, JSON.stringify(saveData)); showToast("存档成功", `已保存到存档位 ${slot}`); closeModal('load-modal'); openSlotModal('save', currentLoadContext === 'game'); }
}

function openSlotModal(mode, isFromGame = false) {
    currentSlotMode = mode; currentLoadContext = isFromGame ? 'game' : 'menu';
    const modalTitle = document.querySelector('#load-modal h3');
    if (modalTitle) modalTitle.innerText = mode === 'save' ? '选择保存的存档位' : '选择读取的存档位';
    const slotsDiv = document.getElementById('load-slots'); slotsDiv.innerHTML = "";
    for (let i = 1; i <= 3; i++) {
        const saved = localStorage.getItem(`oc_game_save_${i}`);
        const container = document.createElement("div"); container.className = "slot-container";
        const btn = document.createElement("button"); btn.className = "slot-btn";
        if (saved) {
            const data = JSON.parse(saved); 
            btn.innerText = `存档 ${i}：第 ${data.state.天数} 天 - ${data.state.当前地区 || "未知"}`;
            btn.onclick = () => { if (currentSlotMode === 'save') saveGame(i); else confirmLoad(i); };
        } else { 
            btn.innerText = `存档 ${i}：空`; 
            if (mode === 'load') { btn.classList.add("empty"); btn.disabled = true; } 
            else { btn.onclick = () => saveGame(i); }
        }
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
    const data = JSON.parse(localStorage.getItem(`oc_game_save_${slot}`));
    const doLoad = () => {
        state = data.state; currentEventId = data.currentEventId; isGameOver = data.isGameOver;
        closeModal('load-modal'); toggleSidebar(); showScreen('game-screen'); render();
    };
    if (currentLoadContext === 'game') {
        const currentCore = JSON.stringify({ state: state, currentEventId: currentEventId, isGameOver: isGameOver });
        const savedCore = JSON.stringify({ state: data.state, currentEventId: data.currentEventId, isGameOver: data.isGameOver });
        if (currentCore === savedCore) { showToast("无需读取", "当前进度与该存档完全一致"); closeModal('load-modal'); return; }
        showConfirm("读取存档", "读取后当前进度将会丢失，且无法恢复，确定要读取吗？", doLoad);
    } else { doLoad(); }
}
function confirmDelete(slot) { showConfirm("删除存档", `确定要删除存档 ${slot} 吗？`, () => { localStorage.removeItem(`oc_game_save_${slot}`); openSlotModal(currentSlotMode, currentLoadContext === 'game'); }); }
function switchAbilityTab(tab) { document.getElementById('tab-btn-combat').classList.remove('active'); document.getElementById('tab-btn-skill').classList.remove('active'); document.getElementById(`tab-btn-${tab}`).classList.add('active'); const content = document.getElementById('ability-content'); content.innerHTML = ""; if (tab === 'combat') { content.innerHTML = `<div class="sidebar-item"><span>攻击力</span><span class="val">${state.攻击力}</span></div><div class="sidebar-item"><span>防御力</span><span class="val">${state.防御力}</span></div><div class="sidebar-item"><span>暴击率</span><span class="val">${state.暴击率}%</span></div>`; } else { content.innerHTML = `<div class="sidebar-item"><span>采集能力</span><span class="val">${state.采集能力}</span></div>`; } }
function changeState(effect) { for (let key in effect) { if (key === "天数" || key === "时间" || key === "背包") continue; let newValue = (state[key] || 0) + effect[key]; if (["精力", "生命", "饥饿值", "口渴值"].includes(key)) { if (newValue > 100) newValue = 100; if (newValue < 0) newValue = 0; } state[key] = newValue; } }

// ====== 天气与体感系统 ======
function getTotalWarmth() {
    let total = 0;
    for (let slot in state.装备栏) {
        const itemKey = state.装备栏[slot];
        if (itemKey && itemDatabase[itemKey].warmth) { total += itemDatabase[itemKey].warmth; }
    }
    return total;
}

function updateBodyTemp() {
    let temp = state.气温;
    let warmth = getTotalWarmth();
    let prevFeel = state.体感;
    
    if (temp >= 9 && temp <= 24) {
        if (temp >= 9 && temp <= 15 && warmth >= 7 && warmth <= 12) state.体感 = Math.min(50, prevFeel + 2);
        else if (temp >= 16 && temp <= 24 && warmth >= 4 && warmth <= 10) state.体感 = Math.min(50, prevFeel + 2);
    } else {
        if (temp >= -4 && temp <= 8 && warmth < 8) state.体感 = Math.max(0, prevFeel - 3);
        else if (temp >= -12 && temp <= -5 && warmth < 12) state.体感 = Math.max(0, prevFeel - 3);
        else if (temp >= -20 && temp <= -13 && warmth < 14) state.体感 = Math.max(0, prevFeel - 8);
        else if (temp >= 25 && temp <= 32 && warmth > 8) state.体感 = Math.min(100, prevFeel + 4);
    }

    let isPrecip = ["小雨", "中雨", "大雨", "暴雨", "小雪", "中雪", "大雪", "暴雪"].includes(state.天气);
    if (isPrecip && (temp < 9 || temp > 24)) {
        let isBigPrecip = ["大雨", "暴雨", "大雪", "暴雪"].includes(state.天气);
        if (isBigPrecip) state.体感 = Math.max(0, state.体感 - 3);
        else state.体感 = Math.max(0, state.体感 - 1);
    }
    if (state.体感 > 100) state.体感 = 100;
    if (state.体感 < 0) state.体感 = 0;
}

function getTempRange() {
    let daysPassed = state.天数 - 1;
    let maxTemp = 32 - Math.floor(daysPassed / 2); if (maxTemp < 5) maxTemp = 5;
    let minTemp = 16 - daysPassed; if (minTemp < -20) minTemp = -20;
    return { min: minTemp, max: maxTemp };
}

function updateTemperature() {
    let range = getTempRange();
    let midTemp = (range.min + range.max) / 2;
    let prevTemp = state.气温;
    let newTemp = prevTemp;
    let r = Math.random();
    
    if (r < 0.3) newTemp = prevTemp;
    else {
        if (prevTemp <= range.min) { newTemp = Math.random() < 0.5 ? prevTemp + 1 : prevTemp + 2; }
        else if (prevTemp >= range.max) { newTemp = Math.random() < 0.5 ? prevTemp - 1 : prevTemp - 2; }
        else if (prevTemp < midTemp) {
            let r2 = Math.random();
            if (r2 < 0.25) newTemp = prevTemp + 1; else if (r2 < 0.50) newTemp = prevTemp + 2;
            else if (r2 < 0.60) newTemp = prevTemp - 1; else newTemp = prevTemp - 2;
        } else if (prevTemp > midTemp) {
            let r2 = Math.random();
            if (r2 < 0.25) newTemp = prevTemp - 1; else if (r2 < 0.50) newTemp = prevTemp - 2;
            else if (r2 < 0.60) newTemp = prevTemp + 1; else newTemp = prevTemp + 2;
        }
    }
    if (newTemp > range.max) newTemp = range.max;
    if (newTemp < range.min) newTemp = range.min;
    state.气温 = newTemp;
}

function updateWeather() {
    let current = state.天气, temp = state.气温;
    let sunny = "晴", cloudy = "多云", overcast = "阴", rSmall = "小雨", rMid = "中雨", rBig = "大雨", rExt = "暴雨", sSmall = "小雪", sMid = "中雪", sBig = "大雪", sExt = "暴雪";
    let nextWeather = current, r = Math.random();

    if (current === sunny) nextWeather = r < 0.5 ? sunny : cloudy;
    else if (current === cloudy) { if (r < 0.33) nextWeather = cloudy; else if (r < 0.66) nextWeather = sunny; else nextWeather = overcast; }
    else if (current === overcast) {
        if (r < 0.33) nextWeather = overcast;
        else if (r < 0.66) nextWeather = cloudy;
        else {
            let canRain = temp >= -2, canSnow = temp <= 2;
            if (canRain && canSnow) nextWeather = Math.random() < 0.5 ? rSmall : sSmall;
            else if (canRain) nextWeather = rSmall; else if (canSnow) nextWeather = sSmall; else nextWeather = overcast;
        }
    }
    else if (current === rSmall || current === sSmall) {
        let isRain = current.includes("雨");
        if (r < 0.33) nextWeather = current; else if (r < 0.66) nextWeather = overcast; else nextWeather = isRain ? rMid : sMid;
    }
    else if (current === rMid || current === sMid) {
        let isRain = current.includes("雨");
        if (r < 0.33) nextWeather = current; else if (r < 0.66) nextWeather = isRain ? rSmall : sSmall; else nextWeather = isRain ? rBig : sBig;
    }
    else if (current === rBig || current === sBig) {
        let isRain = current.includes("雨");
        if (r < 0.33) nextWeather = current; else if (r < 0.66) nextWeather = isRain ? rMid : sMid; else nextWeather = isRain ? rExt : sExt;
    }
    else if (current === rExt || current === sExt) {
        let isRain = current.includes("雨");
        if (r < 0.5) nextWeather = current; else nextWeather = isRain ? rBig : sBig;
    }

    if (nextWeather.includes("雨")) {
        if (temp < -2) nextWeather = current;
        if ((nextWeather === rBig || nextWeather === rExt) && temp > 26) nextWeather = current;
    }
    if (nextWeather.includes("雪")) {
        if (temp > 2) nextWeather = current;
        if ((nextWeather === sBig || nextWeather === sExt) && temp > -12) nextWeather = current;
    }
    state.天气 = nextWeather;
}

function addTime(hours) {
    if (isGameOver || hours <= 0) return;
    const hungerPerHour = 15 / 24, thirstPerHour = 20 / 24;
    
    for (let i = 0; i < hours; i++) {
        state.时间++;
        if (state.时间 >= 24) { state.时间 = 0; state.天数++; }
        
        updateTemperature();
        updateWeather();
        updateBodyTemp();

        state.饥饿值 = Math.max(0, state.饥饿值 - hungerPerHour);
        state.口渴值 = Math.max(0, state.口渴值 - thirstPerHour);
        if (state.饥饿值 <= 0) { state.生命 = Math.max(0, state.生命 - 2); }
        if (state.口渴值 <= 0) { state.生命 = Math.max(0, state.生命 - 3); }
        
        let sanityLoss = 0;
        if (state.饥饿值 <= 20) sanityLoss += 0.5;
        if (state.口渴值 <= 20) sanityLoss += 0.5;
        if (state.体感 <= 10 || state.体感 >= 91) sanityLoss += 1;
        if (sanityLoss > 0) { state.理智 = Math.max(0, state.理智 - sanityLoss); }

        if (state.饥饿值 >= 80 && state.口渴值 >= 80 && state.体感 >= 36 && state.体感 <= 65) {
            state.生命 = Math.min(100, state.生命 + 0.1);
            state.理智 = Math.min(100, state.理智 + 0.1);
        }

        if (state.生命 <= 0) { isGameOver = true; currentEventId = "game_over_death"; break; }
        if (state.天数 > 50) { isGameOver = true; currentEventId = "ending_50"; break; }
    }
}

function formatTime(hour) { return `${hour.toString().padStart(2, '0')}:00`; }

function render() {
    const sidebarStats = document.getElementById("sidebar-stats"); sidebarStats.innerHTML = "";
    const statsConfig = [
        { key: '精力', color: '#007aff' }, { key: '生命', color: '#ff3b30' },
        { key: '饥饿值', color: '#ff9500' }, { key: '口渴值', color: '#5ac8fa' },
        { key: '理智', color: '#BF00FF' }, { key: '体感', color: '#00FF00' }
    ];
    
    statsConfig.forEach(cfg => {
        let val = state[cfg.key] || 0;
        let displayVal = Math.floor(val); 
        let pct = Math.max(0, Math.min(100, val)); 
        let isDanger = false; let warningText = ""; let barColor = cfg.color; let textStyle = '';

        if (cfg.key === "体感") {
            if (val <= 10) { displayVal = "失温"; barColor = "#0000FF"; }
            else if (val <= 35) { displayVal = "寒冷"; barColor = "#5ac8fa"; }
            else if (val <= 65) { displayVal = "舒适"; barColor = "#00FF00"; }
            else if (val <= 90) { displayVal = "炎热"; barColor = "#FF8C00"; }
            else { displayVal = "中暑"; barColor = "#FF0000"; }
        } else {
            if (cfg.key === "理智" && val > 20 && val <= 40) { textStyle = 'style="color: #ff8c00; font-weight: bold;"'; warningText = "理智处于较低水平，建议寻找平复心境的方法。"; isDanger = true; }
            if (val <= 20) {
                if (cfg.key === "生命") { isDanger = true; warningText = "生命值目前正处于危险的低水平，可以通过治疗或消除负面状态来恢复。"; }
                else if (cfg.key === "饥饿值") { isDanger = true; warningText = "饥饿值目前正处于危险的低水平，可以通过寻找并食用食物来恢复。"; }
                else if (cfg.key === "口渴值") { isDanger = true; warningText = "口渴值目前正处于危险的低水平，可以通过寻找并饮用淡水来恢复。"; }
                else if (cfg.key === "理智") { isDanger = true; warningText = "理智值目前正处于危险的低水平，可能会引发未知的危险，请尽快寻找恢复理智的方法。"; }
                if (isDanger) textStyle = 'style="color: #ff3b30; font-weight: bold;"';
            }
        }

        sidebarStats.innerHTML += `
            <div class="stat-row">
                <div class="stat-header"><span>${cfg.key}</span><span ${textStyle}>${displayVal}</span></div>
                <div class="bar-container"><div class="bar-fill" style="width: ${pct}%; background: ${barColor};"></div></div>
                ${isDanger ? `<div class="stat-warning">${warningText}</div>` : ''}
            </div>
        `;
    });

    if (state.饥饿值 >= 80 && state.口渴值 >= 80 && state.体感 >= 36 && state.体感 <= 65) {
        sidebarStats.innerHTML += `<div class="stat-warning" style="color: #00FF00; margin-top: 15px; text-align: center;">当前身体状态非常舒适，生命与理智正在缓慢恢复。</div>`;
    }

    document.getElementById("day-display").innerText = `第 ${state.天数} 天 ${formatTime(state.时间)}`;
    document.getElementById("location-display").innerText = `当前地区：${state.当前地区}`;
    document.getElementById("weather-display").innerText = `气温：${state.气温}℃ / ${state.天气}`;
    
    const currentEvent = events.find(e => e.id === currentEventId) || events[0];
    document.getElementById("art-box").innerHTML = currentEvent.image ? `<img src="${currentEvent.image}">` : "";
    document.getElementById("text").innerText = currentEvent.text;
    const optionsDiv = document.getElementById("options"); optionsDiv.innerHTML = "";

    if (isGameOver) {
        currentEvent.options.forEach(opt => {
            const btn = document.createElement("button"); btn.innerText = opt.label;
            btn.onclick = () => { 
                if (opt.next === "restart") { showScreen('welcome-screen'); document.getElementById('welcome-screen').classList.remove('hidden'); isGameOver = false; } 
                else { if (opt.effect) changeState(opt.effect); currentEventId = opt.next; render(); } 
            };
            optionsDiv.appendChild(btn);
        });
        return; 
    }

    let posMultiplier = 1; let negMultiplier = 1;
    for (let slot in state.装备栏) {
        const itemKey = state.装备栏[slot];
        if (itemKey) {
            const item = itemDatabase[itemKey];
            if (item.buffs) {
                if (item.buffs.正面概率) posMultiplier += item.buffs.正面概率;
                if (item.buffs.负面概率) negMultiplier += item.buffs.负面概率;
            }
        }
    }

    currentEvent.options.forEach(opt => {
        const btn = document.createElement("button"); 
        let actionName = opt.label.replace(/【|】/g, ''); 
        let descParts = [];
        
        if (opt.action === "searchBeach" && settings.showProb) {
            let finalPosProb = 0.5 * posMultiplier;
            if (finalPosProb > 1) finalPosProb = 1; if (finalPosProb < 0) finalPosProb = 0;
            descParts.push(`<span style="color:#ffffff;">概率：</span><span style="color:#4169E1;">${Math.round(finalPosProb * 100)}%</span>`);
        }
        if (opt.timeCost && opt.timeCost > 0) descParts.push(`<span style="color:#ffffff;">耗时：</span><span style="color:#4169E1;">${opt.timeCost}小时</span>`);
        
        let isEnergyEnough = true;
        if (opt.energyCost && state.精力 < opt.energyCost) {
            isEnergyEnough = false;
            descParts.push(`<span style="color:#ff3b30;">精力不足</span>`);
            btn.disabled = true; btn.style.backgroundColor = '#222222'; btn.style.border = '1px dashed #555555';
        } else { btn.style.backgroundColor = '#000000'; btn.style.border = '1px solid #ffffff'; }

        let btnHTML = `<div style="font-size:16px; font-weight:bold; margin-bottom: 6px; color: #ffffff;">${actionName}</div>`;
        if (descParts.length > 0) {
            let separator = `<span style="color:#aaaaaa; margin:0 8px;">│</span>`;
            btnHTML += `<div style="font-size:12px; font-weight:normal; line-height:1.5;">${descParts.join(separator)}</div>`;
        }
        btn.innerHTML = btnHTML;
        
        btn.onclick = () => {
            if (opt.energyCost && state.精力 < opt.energyCost) return;
            if (opt.energyCost) state.精力 = Math.max(0, state.精力 - opt.energyCost);
            if (opt.effect) changeState(opt.effect);
            
            if (opt.action === "searchBeach") {
                state.采集能力 += 1; 
                addExplorationProgress("海滩", 20); 
                let finalPosProb = 0.5 * posMultiplier; let finalNegProb = 0.05 * negMultiplier;
                if (finalPosProb > 1) finalPosProb = 1; if (finalNegProb > 1) finalNegProb = 1;
                if (finalPosProb < 0) finalPosProb = 0; if (finalNegProb < 0) finalNegProb = 0;
                let gotItems = Math.random() < finalPosProb; let gotCoconut = false; let gotShell = false;
                if (gotItems) {
                    let itemRoll = Math.random();
                    if (itemRoll < 0.4) gotCoconut = true; else if (itemRoll < 0.8) gotShell = true; else { gotCoconut = true; gotShell = true; }
                }
                let gotCrab = Math.random() < finalNegProb;
                let textResult = "【搜寻结束。";
                if (gotItems) {
                    textResult += "你发现了一些物资：";
                    if (gotCoconut) { if (getBagTotalWeight() + itemDatabase["椰子"].weight <= state.背包上限) { state.背包.push("椰子"); unlockItem("椰子"); textResult += "椰子 "; } else { textResult += "(椰子因为背包超重掉在地上) "; } }
                    if (gotShell) { if (getBagTotalWeight() + itemDatabase["贝壳"].weight <= state.背包上限) { state.背包.push("贝壳"); unlockItem("贝壳"); textResult += "贝壳 "; } else { textResult += "(贝壳因为背包超重掉在地上) "; } }
                } else { textResult += "你一无所获 "; }
                if (gotCrab) { changeState({ 生命: -5 }); textResult += "。哎呀！你在翻找时被一只螃蟹夹到了手，生命值-5！ "; }
                textResult += "】";
                let nextEvt = events.find(e => e.id === opt.next); if(nextEvt) nextEvt.text = textResult;
            }

            if (opt.action === "rest") {
                if (!state.触发过帆布袋事件) { state.触发过帆布袋事件 = true; state.装备的容器 = "帆布袋"; state.背包上限 += itemDatabase["帆布袋"].capacity; unlockItem("帆布袋"); currentEventId = "rest_bag"; if (opt.timeCost) addTime(opt.timeCost); render(); return; } 
                else { currentEventId = "rest_normal"; if (opt.timeCost) addTime(opt.timeCost); render(); return; }
            }

            if (opt.timeCost) addTime(opt.timeCost);
            if (isGameOver) { render(); return; }
            if (opt.next) currentEventId = opt.next; render(); 
        };
        optionsDiv.appendChild(btn);
    });
    
    if (state.理智 <= 20) {
        const gameScreen = document.getElementById('game-screen');
        if (gameScreen && !gameScreen.classList.contains('hidden')) applyMadnessEffect(gameScreen);
        const sidebar = document.getElementById('sidebar');
        if (sidebar) applyMadnessEffect(sidebar);
    }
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
loadGlobalCodex();
document.getElementById('welcome-screen').classList.remove('hidden');

function applyMadnessEffect(element) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, null, false);
    const glitchChars = ["▓", "▒", "░", "█", "╳", "╬", "┼", "※", "§", "×", "◆", "◇", "▲", "▼"];
    let node;
    while (node = walker.nextNode()) {
        const text = node.nodeValue;
        if (!text || text.trim() === "") continue;
        let newText = "";
        for (let i = 0; i < text.length; i++) {
            const char = text[i];
            if (char === ' ' || char === '\n') newText += char;
            else newText += (Math.random() < 0.05) ? glitchChars[Math.floor(Math.random() * glitchChars.length)] : char;
        }
        node.nodeValue = newText;
    }
}

function openExploration() { toggleSidebar(); showScreen('exploration-screen'); renderExploration(); }
function renderExploration() {
    document.getElementById('explore-progress-text').innerText = `解锁地区：${state.已解锁地区.length}/${Object.keys(locationsDatabase).length}`;
    const list = document.getElementById('explore-list'); list.innerHTML = "";
    for (let key in locationsDatabase) {
        const loc = locationsDatabase[key]; const isUnlocked = state.已解锁地区.includes(key); const progress = state.地区探索度[key] || 0;
        const card = document.createElement("div"); card.className = "explore-card";
        const seg1 = Math.min(100, Math.max(0, (progress / 33.333) * 100));
        const seg2 = Math.min(100, Math.max(0, ((progress - 33.333) / 33.333) * 100));
        const seg3 = Math.min(100, Math.max(0, ((progress - 66.666) / 33.333) * 100));
        let html = `<div class="explore-header"><span>${isUnlocked ? loc.name : "？？？"}</span><span style="font-size:14px; color:#888;">${isUnlocked ? Math.floor(progress) + "%" : "未解锁"}</span></div><div class="explore-bar"><div class="explore-segment"><div class="fill" style="width: ${seg1}%"></div></div><div class="explore-segment"><div class="fill" style="width: ${seg2}%"></div></div><div class="explore-segment"><div class="fill" style="width: ${seg3}%"></div></div></div><div class="explore-details">`;
        if (isUnlocked) {
            if (progress > 0 && progress < 34) html += `<p class="text-gray">${loc.desc}</p>`;
            else if (progress >= 34 && progress < 67) html += `<p class="text-gray">${loc.desc}</p><p>危险等级：<span class="text-highlight">${loc.danger}</span></p><p>物资丰富度：<span class="text-highlight">${loc.wealth}</span></p>`;
            else if (progress >= 67) html += `<p class="text-gray">${loc.desc}</p><p>危险等级：<span class="text-highlight">${loc.danger}</span></p><p>物资丰富度：<span class="text-highlight">${loc.wealth}</span></p><p>常见物资：<span class="text-highlight">${loc.items}</span></p>`;
            else html += `<p class="text-gray">【尚未踏入此处，没有任何信息。】</p>`;
        } else html += `<p class="text-gray">【未知的领域】</p>`;
        html += `</div>`; card.innerHTML = html; list.appendChild(card);
    }
}

function addExplorationProgress(locName, amount) {
    if (!state.已解锁地区.includes(locName)) { state.已解锁地区.push(locName); showToast(`解锁地区：${locName}`, "已记录至探索档案"); }
    let oldProgress = state.地区探索度[locName] || 0; let newProgress = Math.min(100, oldProgress + amount);
    if (oldProgress < 34 && newProgress >= 34) showToast(`探索深入：${locName}`, "解锁了危险等级与物资丰富度");
    else if (oldProgress < 67 && newProgress >= 67) showToast(`探索深入：${locName}`, "解锁了该地区的常见物资");
    else if (oldProgress < 100 && newProgress >= 100) showToast(`探索完成：${locName}`, "对该地区已了如指掌");
    state.地区探索度[locName] = newProgress;
}

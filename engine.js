let state = { ...initialState };
let currentEventId = "start";
let isGameOver = false;
let currentLoadContext = 'menu'; 
let currentCodexTab = 'items';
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
function enterMenu() {
    document.getElementById('welcome-screen').classList.add('hidden');
    showScreen('menu-screen');
}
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
            el.innerHTML = `<div class="equip-item-card"><span class="equip-item-name">${item.name}</span><button onclick="unequipItem('${type}')" style="padding: 4px 8px; font-size: 12px; width: auto; background: #ff3b30;">卸下</button></div>`;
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
     // 【新增】身体部位的特殊文案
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
            else if (itemName === "贝壳") useBtnHtml = `<button class="btn-use" disabled style="background-color: #ccc;">使用</button>`;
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
    
    // 【规则1：第一天，气温可能在16-32℃之间】
    state.气温 = Math.floor(Math.random() * 17) + 16; 
    // 初始天气随机（可从晴、多云、阴里挑一个，这里简化为随机晴或阴）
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
        const textEl = document.getElementById('prologue-text-content'); // 改这里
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
        
        // 【新增】剧情结束，正式进入游戏时，解锁海滩
        if (!state.已解锁地区.includes("海滩")) {
            addExplorationProgress("海滩", 0);
        }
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
    
    // 【新增】跳过剧情时，解锁海滩
    if (!state.已解锁地区.includes("海滩")) {
        addExplorationProgress("海滩", 0);
    }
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
        
        if (currentCore === existingCore) { 
            showToast("无需覆盖", "当前状态已是最新存档"); 
            closeModal('load-modal'); 
            return; 
        }
        
        showConfirm("覆盖存档", `存档 ${slot} 已存在，确定覆盖吗？`, () => { 
            localStorage.setItem(`oc_game_save_${slot}`, JSON.stringify(saveData)); 
            showToast("存档成功", `已保存到存档位 ${slot}`); 
            closeModal('load-modal'); 
            openSlotModal('save', currentLoadContext === 'game'); // 刷新列表
        });
    } else { 
        localStorage.setItem(`oc_game_save_${slot}`, JSON.stringify(saveData)); 
        showToast("存档成功", `已保存到存档位 ${slot}`); 
        closeModal('load-modal'); 
        openSlotModal('save', currentLoadContext === 'game'); // 刷新列表
    }
}
let currentSlotMode = 'load'; // 记录当前弹窗是存档还是读档

function openSlotModal(mode, isFromGame = false) {
    currentSlotMode = mode;
    currentLoadContext = isFromGame ? 'game' : 'menu';
    
    // 动态改弹窗标题
    const modalTitle = document.querySelector('#load-modal h3');
    if (modalTitle) {
        modalTitle.innerText = mode === 'save' ? '选择保存的存档位' : '选择读取的存档位';
    }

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
            btn.innerText = `存档 ${i}：第 ${data.state.天数} 天 - ${data.state.当前地区 || "未知"}`;
            btn.onclick = () => {
                if (currentSlotMode === 'save') saveGame(i);
                else confirmLoad(i);
            };
        } else { 
            btn.innerText = `存档 ${i}：空`; 
            if (mode === 'load') {
                btn.classList.add("empty"); 
                btn.disabled = true; 
            } else {
                // 如果是存档模式，空档位也可以直接点击保存
                btn.onclick = () => saveGame(i);
            }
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
function confirmDelete(slot) { 
    showConfirm("删除存档", `确定要删除存档 ${slot} 吗？`, () => { 
        localStorage.removeItem(`oc_game_save_${slot}`); 
        // 删除后根据当前模式刷新弹窗
        openSlotModal(currentSlotMode, currentLoadContext === 'game'); 
    }); 
}
function switchAbilityTab(tab) { document.getElementById('tab-btn-combat').classList.remove('active'); document.getElementById('tab-btn-skill').classList.remove('active'); document.getElementById(`tab-btn-${tab}`).classList.add('active'); const content = document.getElementById('ability-content'); content.innerHTML = ""; if (tab === 'combat') { content.innerHTML = `<div class="sidebar-item"><span>攻击力</span><span class="val">${state.攻击力}</span></div><div class="sidebar-item"><span>防御力</span><span class="val">${state.防御力}</span></div><div class="sidebar-item"><span>暴击率</span><span class="val">${state.暴击率}%</span></div>`; } else { content.innerHTML = `<div class="sidebar-item"><span>采集能力</span><span class="val">${state.采集能力}</span></div>`; } }
function changeState(effect) { for (let key in effect) { if (key === "天数" || key === "时间" || key === "背包") continue; let newValue = (state[key] || 0) + effect[key]; if (["精力", "生命", "饥饿值", "口渴值"].includes(key)) { if (newValue > 100) newValue = 100; if (newValue < 0) newValue = 0; } state[key] = newValue; } }

// 【新增】计算全身总保暖度
function getTotalWarmth() {
    let total = 0;
    for (let slot in state.装备栏) {
        const itemKey = state.装备栏[slot];
        if (itemKey && itemDatabase[itemKey].warmth) {
            total += itemDatabase[itemKey].warmth;
        }
    }
    return total;
}

// 【新增】更新体感温度（每小时执行）
function updateBodyTemp() {
    let temp = state.气温;
    let warmth = getTotalWarmth();
    let prevFeel = state.体感;
    
    // 规则：9-24℃时向50靠拢，其他温度偏离50
    if (temp >= 9 && temp <= 24) {
        if (temp >= 9 && temp <= 15 && warmth >= 7 && warmth <= 12) {
            state.体感 = Math.min(50, prevFeel + 2);
        } else if (temp >= 16 && temp <= 24 && warmth >= 4 && warmth <= 10) {
            state.体感 = Math.min(50, prevFeel + 2);
        }
    } 
    else {
        // 低温区间
        if (temp >= -4 && temp <= 8 && warmth < 8) {
            state.体感 = Math.max(0, prevFeel - 3);
        } else if (temp >= -12 && temp <= -5 && warmth < 12) {
            state.体感 = Math.max(0, prevFeel - 3);
        } else if (temp >= -20 && temp <= -13 && warmth < 14) {
            state.体感 = Math.max(0, prevFeel - 8);
        }
        // 高温区间
        else if (temp >= 25 && temp <= 32 && warmth > 8) {
            state.体感 = Math.min(100, prevFeel + 4);
        }
    }

    // 天气对体感的额外影响
    let isPrecip = ["小雨", "中雨", "大雨", "暴雨", "小雪", "中雪", "大雪", "暴雪"].includes(state.天气);
    if (isPrecip && (temp < 9 || temp > 24)) {
        let isBigPrecip = ["大雨", "暴雨", "大雪", "暴雪"].includes(state.天气);
        if (isBigPrecip) state.体感 = Math.max(0, state.体感 - 3);
        else state.体感 = Math.max(0, state.体感 - 1);
    }

    // 极限限制
    if (state.体感 > 100) state.体感 = 100;
    if (state.体感 < 0) state.体感 = 0;
}

function addTime(hours) {
    if (isGameOver || hours <= 0) return;
    
    const hungerPerHour = 15 / 24;
    const thirstPerHour = 20 / 24;
    
    for (let i = 0; i < hours; i++) {
        state.时间++;
        if (state.时间 >= 24) {
            state.时间 = 0;
            state.天数++;
        }
        
        // 【新增】每个小时，先温度判定，再天气判定
        updateTemperature();
        updateWeather();
        updateBodyTemp(); // 【新增】更新体感

        // 1. 基础饥渴消耗
        state.饥饿值 = Math.max(0, state.饥饿值 - hungerPerHour);
        state.口渴值 = Math.max(0, state.口渴值 - thirstPerHour);
        
        // 2. 饥渴掉血机制
        if (state.饥饿值 <= 0) { state.生命 = Math.max(0, state.生命 - 2); }
        if (state.口渴值 <= 0) { state.生命 = Math.max(0, state.生命 - 3); }
        
        // 3. 理智下降机制
        let sanityLoss = 0;
        if (state.饥饿值 <= 20) sanityLoss += 0.5;
        if (state.口渴值 <= 20) sanityLoss += 0.5;
        if (state.体感 <= 10 || state.体感 >= 91) sanityLoss += 1;
        if (sanityLoss > 0) { state.理智 = Math.max(0, state.理智 - sanityLoss); }

        // 4. 极度舒适恢复机制
        if (state.饥饿值 >= 80 && state.口渴值 >= 80 && state.体感 >= 36 && state.体感 <= 65) {
            state.生命 = Math.min(100, state.生命 + 0.1);
            state.理智 = Math.min(100, state.理智 + 0.1);
        }

        // 5. 死亡/结局判定
        if (state.生命 <= 0) { isGameOver = true; currentEventId = "game_over_death"; break; }
        if (state.天数 > 50) { isGameOver = true; currentEventId = "ending_50"; break; }
    }
}

function formatTime(hour) {
    return `${hour.toString().padStart(2, '0')}:00`;
}

function render() {
    const sidebarStats = document.getElementById("sidebar-stats"); sidebarStats.innerHTML = "";
    const statsConfig = [
        { key: '精力', color: '#007aff' },
        { key: '生命', color: '#ff3b30' },
        { key: '饥饿值', color: '#ff9500' },
        { key: '口渴值', color: '#5ac8fa' },
        { key: '理智', color: '#BF00FF' },
        { key: '体感', color: '#00FF00' }
    ];
    
    statsConfig.forEach(cfg => {
        let val = state[cfg.key] || 0;
        let displayVal = Math.floor(val); 
        let pct = Math.max(0, Math.min(100, val)); 
        let isDanger = false;
        let warningText = "";
        let barColor = cfg.color;
        let textStyle = '';

        if (cfg.key === "体感") {
            if (val <= 10) { displayVal = "失温"; barColor = "#0000FF"; }
            else if (val <= 35) { displayVal = "寒冷"; barColor = "#5ac8fa"; }
            else if (val <= 65) { displayVal = "舒适"; barColor = "#00FF00"; }
            else if (val <= 90) { displayVal = "炎热"; barColor = "#FF8C00"; }
            else { displayVal = "中暑"; barColor = "#FF0000"; }
        } else {
            // 理智的中度警告（20-40之间，不包含20，因为20以下是红色）
            if (cfg.key === "理智" && val > 20 && val <= 40) {
                textStyle = 'style="color: #ff8c00; font-weight: bold;"'; // 橙色
                warningText = "理智处于较低水平，建议寻找平复心境的方法。";
                // 为了能显示这个提示，我们借用 isDanger 的机制，但不把数字变红
                isDanger = true; 
            }
            
            // 极度危险警告（<=20）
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

    // 【新增】全局舒适恢复提示（加在所有条条的最下方）
    if (state.饥饿值 >= 80 && state.口渴值 >= 80 && state.体感 >= 36 && state.体感 <= 65) {
        sidebarStats.innerHTML += `<div class="stat-warning" style="color: #00FF00; margin-top: 15px; text-align: center;">当前身体状态非常舒适，生命与理智正在缓慢恢复。</div>`;
    }

    document.getElementById("day-display").innerText = `第 ${state.天数} 天 ${formatTime(state.时间)}`;
    // 【新增】更新当前地区显示
    document.getElementById("location-display").innerText = `当前地区：${state.当前地区}`;
    // 【新增】更新天气显示
    document.getElementById("weather-display").innerText = `气温：${state.气温}℃ / ${state.天气}`;
    
    const currentEvent = events.find(e => e.id === currentEventId) || events[0];
    document.getElementById("art-box").innerHTML = currentEvent.image ? `<img src="${currentEvent.image}">` : "";
    document.getElementById("text").innerText = currentEvent.text;
    const optionsDiv = document.getElementById("options"); optionsDiv.innerHTML = "";

    if (isGameOver) {
        currentEvent.options.forEach(opt => {
            const btn = document.createElement("button"); 
            btn.innerText = opt.label;
            btn.onclick = () => { 
                if (opt.next === "restart") {
                    showScreen('welcome-screen');
                    document.getElementById('welcome-screen').classList.remove('hidden');
                    isGameOver = false; 
                } else { 
                    if (opt.effect) changeState(opt.effect); 
                    currentEventId = opt.next; 
                    render(); 
                } 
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
    
    // 1. 处理动作名称（去掉括号）
    let actionName = opt.label.replace(/【|】/g, ''); 
    
    // 2. 准备说明文字
    let descParts = [];
    
    // 概率
    if (opt.action === "searchBeach" && settings.showProb) {
        let finalPosProb = 0.5 * posMultiplier;
        if (finalPosProb > 1) finalPosProb = 1;
        if (finalPosProb < 0) finalPosProb = 0;
        descParts.push(`<span style="color:#ffffff;">概率：</span><span style="color:#4169E1;">${Math.round(finalPosProb * 100)}%</span>`);
    }
    
    // 耗时
    if (opt.timeCost && opt.timeCost > 0) {
        descParts.push(`<span style="color:#ffffff;">耗时：</span><span style="color:#4169E1;">${opt.timeCost}小时</span>`);
    }
    
    // 精力不足提示
    let isEnergyEnough = true;
    if (opt.energyCost && state.精力 < opt.energyCost) {
        isEnergyEnough = false;
        descParts.push(`<span style="color:#ff3b30;">精力不足</span>`);
        btn.disabled = true;
        // 禁用状态的底色：深灰
        btn.style.backgroundColor = '#222222'; 
        btn.style.border = '1px dashed #555555';
    } else {
        // 【新增】正常按钮强制变成黑底白框
        btn.style.backgroundColor = '#000000'; 
        btn.style.border = '1px solid #ffffff';
    }

    // 3. 拼接按钮内部的 HTML
    let btnHTML = `<div style="font-size:16px; font-weight:bold; margin-bottom: 6px; color: #ffffff;">${actionName}</div>`;
    if (descParts.length > 0) {
        // 把竖线改成白色/浅灰色，提高可见度
        let separator = `<span style="color:#aaaaaa; margin:0 8px;">│</span>`;
        btnHTML += `<div style="font-size:12px; font-weight:normal; line-height:1.5;">${descParts.join(separator)}</div>`;
    }
    btn.innerHTML = btnHTML;
    
    // 4. 绑定点击事件（逻辑完全保持不变）
    btn.onclick = () => {
        if (opt.energyCost && state.精力 < opt.energyCost) return;

        if (opt.energyCost) {
            state.精力 = Math.max(0, state.精力 - opt.energyCost);
        }

        if (opt.effect) changeState(opt.effect);
        
        if (opt.action === "searchBeach") {
            state.采集能力 += 1; 
            addExplorationProgress("海滩", 20); 
            
            let finalPosProb = 0.5 * posMultiplier;
            let finalNegProb = 0.05 * negMultiplier;
            if (finalPosProb > 1) finalPosProb = 1;
            if (finalNegProb > 1) finalNegProb = 1;
            if (finalPosProb < 0) finalPosProb = 0;
            if (finalNegProb < 0) finalNegProb = 0;

            let gotItems = Math.random() < finalPosProb;
            let gotCoconut = false; let gotShell = false;
            if (gotItems) {
                let itemRoll = Math.random();
                if (itemRoll < 0.4) gotCoconut = true;
                else if (itemRoll < 0.8) gotShell = true;
                else { gotCoconut = true; gotShell = true; }
            }
            
            let gotCrab = Math.random() < finalNegProb;
            
            let textResult = "【搜寻结束。";
            if (gotItems) {
                textResult += "你发现了一些物资：";
                if (gotCoconut) {
                    if (getBagTotalWeight() + itemDatabase["椰子"].weight <= state.背包上限) { state.背包.push("椰子"); unlockItem("椰子"); textResult += "椰子 "; } 
                    else { textResult += "(椰子因为背包超重掉在地上) "; }
                }
                if (gotShell) {
                    if (getBagTotalWeight() + itemDatabase["贝壳"].weight <= state.背包上限) { state.背包.push("贝壳"); unlockItem("贝壳"); textResult += "贝壳 "; } 
                    else { textResult += "(贝壳因为背包超重掉在地上) "; }
                }
            } else { textResult += "你一无所获 "; }
            
            if (gotCrab) { changeState({ 生命: -5 }); textResult += "。哎呀！你在翻找时被一只螃蟹夹到了手，生命值-5！ "; }
            textResult += "】";
            
            let nextEvt = events.find(e => e.id === opt.next); if(nextEvt) nextEvt.text = textResult;
        }

        if (opt.action === "rest") {
            if (!state.触发过帆布袋事件) { state.触发过帆布袋事件 = true; state.装备的容器 = "帆布袋"; state.背包上限 += itemDatabase["帆布袋"].capacity; unlockItem("帆布袋"); currentEventId = "rest_bag"; 
            if (opt.timeCost) addTime(opt.timeCost); render(); return; } 
            else { currentEventId = "rest_normal"; 
            if (opt.timeCost) addTime(opt.timeCost); render(); return; }
        }

        if (opt.timeCost) addTime(opt.timeCost);

        if (isGameOver) { render(); return; }

        if (opt.next) currentEventId = opt.next; render(); 
    };
    optionsDiv.appendChild(btn);
});
    
    // 【新增】理智危险时的乱码特效
    if (state.理智 <= 20) {
        // 对整个游戏界面和侧边栏生效
        const gameScreen = document.getElementById('game-screen');
        if (gameScreen && !gameScreen.classList.contains('hidden')) {
            applyMadnessEffect(gameScreen);
        }
        
        const sidebar = document.getElementById('sidebar');
        if (sidebar) {
            applyMadnessEffect(sidebar);
        }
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

// 【新增】网页加载完成后，显示引导页
document.getElementById('welcome-screen').classList.remove('hidden');

// 【新增】理智崩坏乱码特效
function applyMadnessEffect(element) {
    // 使用 TreeWalker 只遍历文本节点，绝不破坏 HTML 结构
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, null, false);
    const glitchChars = ["▓", "▒", "░", "█", "╳", "╬", "┼", "※", "§", "×", "◆", "◇", "▲", "▼"];
    
    let node;
    while (node = walker.nextNode()) {
        const text = node.nodeValue;
        // 排除空节点、纯空格或换行
        if (!text || text.trim() === "") continue;
        
        let newText = "";
        for (let i = 0; i < text.length; i++) {
            const char = text[i];
            // 不替换空格和换行符
            if (char === ' ' || char === '\n') {
                newText += char;
            } else {
                // 5% 概率替换
                if (Math.random() < 0.05) {
                    newText += glitchChars[Math.floor(Math.random() * glitchChars.length)];
                } else {
                    newText += char;
                }
            }
        }
        node.nodeValue = newText;
    }
}

// ====== 探索系统 ======
function openExploration() {
    toggleSidebar();
    showScreen('exploration-screen');
    renderExploration();
}

function renderExploration() {
    document.getElementById('explore-progress-text').innerText = `解锁地区：${state.已解锁地区.length}/${Object.keys(locationsDatabase).length}`;
    const list = document.getElementById('explore-list');
    list.innerHTML = "";

    for (let key in locationsDatabase) {
        const loc = locationsDatabase[key];
        const isUnlocked = state.已解锁地区.includes(key);
        const progress = state.地区探索度[key] || 0;
        
        const card = document.createElement("div");
        card.className = "explore-card";
        
        // 【修改】平滑计算每一段的填充百分比
        const seg1 = Math.min(100, Math.max(0, (progress / 33.333) * 100));
        const seg2 = Math.min(100, Math.max(0, ((progress - 33.333) / 33.333) * 100));
        const seg3 = Math.min(100, Math.max(0, ((progress - 66.666) / 33.333) * 100));

        let html = `
            <div class="explore-header">
                <span>${isUnlocked ? loc.name : "？？？"}</span>
                <span style="font-size:14px; color:#888;">${isUnlocked ? Math.floor(progress) + "%" : "未解锁"}</span>
            </div>
            <div class="explore-bar">
                <div class="explore-segment"><div class="fill" style="width: ${seg1}%"></div></div>
                <div class="explore-segment"><div class="fill" style="width: ${seg2}%"></div></div>
                <div class="explore-segment"><div class="fill" style="width: ${seg3}%"></div></div>
            </div>
            <div class="explore-details">
        `;

        if (isUnlocked) {
            if (progress > 0 && progress < 34) {
                html += `<p class="text-gray">${loc.desc}</p>`;
            } else if (progress >= 34 && progress < 67) {
                html += `<p class="text-gray">${loc.desc}</p>`;
                html += `<p>危险等级：<span class="text-highlight">${loc.danger}</span></p>`;
                html += `<p>物资丰富度：<span class="text-highlight">${loc.wealth}</span></p>`;
            } else if (progress >= 67) {
                html += `<p class="text-gray">${loc.desc}</p>`;
                html += `<p>危险等级：<span class="text-highlight">${loc.danger}</span></p>`;
                html += `<p>物资丰富度：<span class="text-highlight">${loc.wealth}</span></p>`;
                html += `<p>常见物资：<span class="text-highlight">${loc.items}</span></p>`;
            } else {
                html += `<p class="text-gray">【尚未踏入此处，没有任何信息。】</p>`;
            }
        } else {
            html += `<p class="text-gray">【未知的领域】</p>`;
        }

        html += `</div>`;
        card.innerHTML = html;
        list.appendChild(card);
    }
}


function addExplorationProgress(locName, amount) {
    // 如果没有解锁，先解锁并提示
    if (!state.已解锁地区.includes(locName)) {
        state.已解锁地区.push(locName);
        showToast(`解锁地区：${locName}`, "已记录至探索档案");
    }

    let oldProgress = state.地区探索度[locName] || 0;
    let newProgress = Math.min(100, oldProgress + amount);
    
    // 阶段突破提示
    if (oldProgress < 34 && newProgress >= 34) {
        showToast(`探索深入：${locName}`, "解锁了危险等级与物资丰富度");
    } else if (oldProgress < 67 && newProgress >= 67) {
        showToast(`探索深入：${locName}`, "解锁了该地区的常见物资");
    } else if (oldProgress < 100 && newProgress >= 100) {
        showToast(`探索完成：${locName}`, "对该地区已了如指掌");
    }
    
    state.地区探索度[locName] = newProgress;
}

// ====== 天气系统 ======

// 【规则1：气温的范围和天数有关系】
function getTempRange() {
    // 每过两天，上限下降1℃，降到5℃为止。
    // 计算：第1、2天上限32；第3、4天上限31...
    let daysPassed = state.天数 - 1;
    let maxTemp = 32 - Math.floor(daysPassed / 2);
    if (maxTemp < 5) maxTemp = 5;

    // 每过一天，下限下降1℃，降到-20℃为止。
    let minTemp = 16 - daysPassed;
    if (minTemp < -20) minTemp = -20;

    return { min: minTemp, max: maxTemp };
}

// 【规则2：每个小时，温度变化一次】
function updateTemperature() {
    let range = getTempRange();
    let midTemp = (range.min + range.max) / 2;
    let prevTemp = state.气温;
    let newTemp = prevTemp;

    let r = Math.random();
    
    // 不变的概率，恒定为30％
    if (r < 0.3) {
        newTemp = prevTemp; // 维持原状
    } else {
        // 如果已经到了当天范围的最低值
        if (prevTemp <= range.min) {
            let r2 = Math.random();
            if (r2 < 0.5) newTemp = prevTemp + 1;      // 35%
            else newTemp = prevTemp + 2;               // 35%
        }
        // 如果已经到了最高值
        else if (prevTemp >= range.max) {
            let r2 = Math.random();
            if (r2 < 0.5) newTemp = prevTemp - 1;      // 35%
            else newTemp = prevTemp - 2;               // 35%
        }
        // 如果前一个小时的温度比平均值还要低
        else if (prevTemp < midTemp) {
            let r2 = Math.random();
            if (r2 < 0.25) newTemp = prevTemp + 1;      // 25% +1
            else if (r2 < 0.50) newTemp = prevTemp + 2; // 25% +2
            else if (r2 < 0.60) newTemp = prevTemp - 1; // 10% -1
            else newTemp = prevTemp - 2;                // 10% -2
        }
        // 如果比平均值还要高
        else if (prevTemp > midTemp) {
            let r2 = Math.random();
            if (r2 < 0.25) newTemp = prevTemp - 1;      // 25% -1
            else if (r2 < 0.50) newTemp = prevTemp - 2; // 25% -2
            else if (r2 < 0.60) newTemp = prevTemp + 1; // 10% +1
            else newTemp = prevTemp + 2;                // 10% +2
        }
    }

    // 兜底限制，气温绝对不能超出当天的最高和最低
    if (newTemp > range.max) newTemp = range.max;
    if (newTemp < range.min) newTemp = range.min;
    
    state.气温 = newTemp;
}

// 【规则3：每个小时，天气变化一次】
function updateWeather() {
    let current = state.天气;
    let temp = state.气温;
    
    // 天气分组，方便判断同类变化
    let sunny = "晴", cloudy = "多云", overcast = "阴";
    let rainSmall = "小雨", rainMid = "中雨", rainBig = "大雨", rainExtreme = "暴雨";
    let snowSmall = "小雪", snowMid = "中雪", snowBig = "大雪", snowExtreme = "暴雪";
    
    let nextWeather = current;
    let r = Math.random();

    // 基础判定规则：先假设所有的变化方向都成立，计算出权重
    // 然后根据温度去剔除不满足的天气，把概率加到维持原状上
    
    if (current === sunny) { // 晴：维持 50%，多云 50%
        if (r < 0.5) nextWeather = sunny;
        else nextWeather = cloudy;
    } 
    else if (current === cloudy) { // 多云：各 1/3
        if (r < 0.33) nextWeather = cloudy;
        else if (r < 0.66) nextWeather = sunny;
        else nextWeather = overcast;
    } 
    else if (current === overcast) { // 阴：维持、多云、降水 各 1/3
        if (r < 0.33) nextWeather = overcast;
        else if (r < 0.66) nextWeather = cloudy;
        else {
            // 决定降水的类型
            let canRain = temp >= -2;
            let canSnow = temp <= 2;
            if (canRain && canSnow) {
                // 同时满足，一半一半
                nextWeather = Math.random() < 0.5 ? rainSmall : snowSmall;
            } else if (canRain) {
                nextWeather = rainSmall;
            } else if (canSnow) {
                nextWeather = snowSmall;
            } else {
                nextWeather = overcast; // 都不满足，概率转移到维持原状
            }
        }
    } 
    else if (current === rainSmall || current === snowSmall) { // 小降水
        let isRain = current.includes("雨");
        if (r < 0.33) nextWeather = current;
        else if (r < 0.66) nextWeather = overcast;
        else nextWeather = isRain ? rainMid : snowMid;
    }
    else if (current === rainMid || current === snowMid) { // 中降水
        let isRain = current.includes("雨");
        if (r < 0.33) nextWeather = current;
        else if (r < 0.66) nextWeather = isRain ? rainSmall : snowSmall;
        else nextWeather = isRain ? rainBig : snowBig;
    }
    else if (current === rainBig || current === snowBig) { // 大降水
        let isRain = current.includes("雨");
        if (r < 0.33) nextWeather = current;
        else if (r < 0.66) nextWeather = isRain ? rainMid : snowMid;
        else nextWeather = isRain ? rainExtreme : snowExtreme;
    }
    else if (current === rainExtreme || current === snowExtreme) { // 暴降水
        let isRain = current.includes("雨");
        if (r < 0.5) nextWeather = current;
        else nextWeather = isRain ? rainBig : snowBig;
    }

    // ====== 最后校验温度是否满足该天气的要求 ======
    // 如果不满足，直接退回维持原状
    if (nextWeather.includes("雨")) {
        if (temp < -2) nextWeather = current;
        // 大雨和暴雨只会出现在26℃以下
        if ((nextWeather === rainBig || nextWeather === rainExtreme) && temp > 26) nextWeather = current;
    }
    if (nextWeather.includes("雪")) {
        if (temp > 2) nextWeather = current;
        // 大雪和暴雪只出现在-12℃以下
        if ((nextWeather === snowBig || nextWeather === snowExtreme) && temp > -12) nextWeather = current;
    }

    state.天气 = nextWeather;
}

let state = { ...initialState };
let currentEventId = "start";
let isGameOver = false;
let currentLoadContext = 'menu'; 
let currentCodexTab = 'items';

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
    if (pageId === 'sidebar-abilities') switchAbilityTab('combat');
}

function showConfirm(title, msg, onConfirm) {
    if (!settings.confirmBeforeAction) { onConfirm(); return; }
    document.getElementById('confirm-title').innerText = title;
    document.getElementById('confirm-msg').innerText = msg;
    document.getElementById('btn-confirm-cancel').style.display = 'block'; // 恢复取消按钮
    const btnYes = document.getElementById('btn-confirm-yes');
    const newBtnYes = btnYes.cloneNode(true);
    btnYes.parentNode.replaceChild(newBtnYes, btnYes);
    newBtnYes.onclick = () => { closeModal('confirm-modal'); onConfirm(); };
    document.getElementById('confirm-modal').classList.remove('hidden');
}
// 【新增】强制提示框（用于报错，无视设置直接弹，且没有取消按钮）
function showAlert(title, msg) {
    document.getElementById('confirm-title').innerText = title;
    document.getElementById('confirm-msg').innerText = msg;
    document.getElementById('btn-confirm-cancel').style.display = 'none'; // 隐藏取消按钮
    const btnYes = document.getElementById('btn-confirm-yes');
    const newBtnYes = btnYes.cloneNode(true);
    btnYes.parentNode.replaceChild(newBtnYes, btnYes);
    newBtnYes.onclick = () => { closeModal('confirm-modal'); };
    document.getElementById('confirm-modal').classList.remove('hidden');
}

function closeModal(modalId) { document.getElementById(modalId).classList.add('hidden'); }

function confirmExitToMenu() {
    showConfirm("返回主菜单", "当前未保存的进度将会丢失，确定要返回主菜单吗？", () => {
        toggleSidebar(); 
        showScreen('menu-screen');
    });
}

// ====== 背包系统 ======
function openBag() {
    toggleSidebar(); 
    showScreen('bag-screen');
    renderBagScreen();
}

function renderBagScreen() {
    document.getElementById('bag-count').innerText = `(${state.背包.length}/${state.背包上限})`;
    
    // 渲染装备栏
    const equipSlot = document.getElementById('equip-slot');
    if (state.装备的容器) {
        const containerData = itemDatabase[state.装备的容器];
        equipSlot.innerHTML = `
            <div class="equip-card">
                <div>
                    <div style="font-weight:bold;">${containerData.name}</div>
                    <div style="font-size:12px; opacity:0.8;">容量 +${containerData.capacity}</div>
                </div>
                <button onclick="unequipContainer()">卸下</button>
            </div>
        `;
    } else {
        equipSlot.innerHTML = `<div class="empty-equip">未装备容器</div>`;
    }

    // 渲染物品列表
    const list = document.getElementById('bag-list');
    list.innerHTML = "";
    if (state.背包.length === 0) {
        list.innerHTML = `<div class="empty-equip">空空如也</div>`;
        return;
    }
    
    state.背包.forEach((itemName, index) => {
        const itemData = itemDatabase[itemName];
        const div = document.createElement("div");
        div.className = "bag-card";
        
        let useBtnHtml = `<button class="btn-use" onclick="useBagItem(${index})">使用</button>`;
        if (itemData && itemData.isContainer) {
            useBtnHtml = `<button class="btn-use" onclick="equipContainerFromBag(${index})">装备</button>`;
        }

        div.innerHTML = `
            <div class="bag-card-info">
                <span class="bag-card-name">${itemName}</span>
                <span class="bag-card-desc">${itemData ? itemData.bagDesc : ""}</span>
            </div>
            <div class="bag-card-actions">
                ${useBtnHtml}
                <button class="btn-drop" onclick="dropBagItem(${index})">扔掉</button>
            </div>
        `;
        list.appendChild(div);
    });
}

function equipContainerFromBag(index) {
    if (state.装备的容器) {
        showAlert("无法装备", "你已经装备了一个容器，请先卸下当前容器。");
        return;
    }
    const containerKey = state.背包[index];
    const containerData = itemDatabase[containerKey];
    state.背包.splice(index, 1);
    state.装备的容器 = containerKey;
    state.背包上限 += containerData.capacity;
    renderBagScreen();
}

function unequipContainer() {
    if (!state.装备的容器) return;
    const containerKey = state.装备的容器;
    const containerData = itemDatabase[containerKey];
    const capacityLoss = containerData.capacity;
    
    // 卸下后，物品数+1必须小于等于(上限 - 失去的容量)
    if (state.背包.length + 1 > state.背包上限 - capacityLoss) {
        showAlert("无法卸下", `背包空间不足！卸下后最大容量将减至 ${state.背包上限 - capacityLoss} 格，无法装下当前的物品和容器本身。请先清理背包。`);
        return;
    }
    
    showConfirm("卸下容器", `确定要卸下 ${containerData.name} 吗？容量将减少 ${capacityLoss}。`, () => {
        state.背包上限 -= capacityLoss;
        state.装备的容器 = null;
        state.背包.push(containerKey);
        renderBagScreen();
    });
}

function useBagItem(index) {
    const itemName = state.背包[index];
    const itemData = itemDatabase[itemName];
    if (itemData && itemData.effect) {
        changeState(itemData.effect); 
        state.背包.splice(index, 1);
        renderBagScreen(); render();
    }
}
function dropBagItem(index) {
    const itemName = state.背包[index];
    showConfirm("扔掉物品", `确定要扔掉 ${itemName} 吗？`, () => { 
        state.背包.splice(index, 1); 
        renderBagScreen(); 
    });
}

// ====== 图鉴逻辑 ======
function openCodex() {
    showScreen('codex-screen');
    switchCodexTab('items'); 
}

function switchCodexTab(tab) {
    currentCodexTab = tab;
    document.querySelectorAll('.tab-buttons button').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`codex-tab-${tab}`).classList.add('active');

    const listDiv = document.getElementById('codex-list');
    const progressText = document.getElementById('codex-progress');
    listDiv.innerHTML = "";

    let db, unlockedList;
    if (tab === 'items') { db = itemDatabase; unlockedList = state.unlockedItems; } 
    else if (tab === 'events') { db = eventDatabase; unlockedList = state.unlockedEvents; } 
    else { db = characterDatabase; unlockedList = state.unlockedCharacters; }

    const allKeys = Object.keys(db);
    let unlockedCount = 0;

    if (allKeys.length === 0) {
        listDiv.innerHTML = "<div class='codex-empty'>这里还没有内容</div>";
        progressText.innerText = `收集度：0 / 0`;
        return;
    }

    allKeys.forEach(key => {
        const isUnlocked = unlockedList.includes(key);
        if (isUnlocked) unlockedCount++;

        const itemDiv = document.createElement("div");
        itemDiv.className = `codex-item ${isUnlocked ? 'unlocked' : 'locked'}`;
        if (isUnlocked) {
            itemDiv.innerText = db[key].name;
            if (tab === 'items') itemDiv.onclick = () => showItemDetail(key);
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
    let effectText = "";
    if (item.effect) {
        for (let k in item.effect) effectText += `${k} +${item.effect[k]}<br>`;
    }
    if (item.isContainer) effectText += `容量 +${item.capacity}`;
    
    document.getElementById('codex-detail-effect').innerHTML = effectText || "无";
    document.getElementById('codex-detail-modal').classList.remove('hidden');
}

let toastTimer = null;
function showToast(title, sub) {
    const toast = document.getElementById('toast');
    document.getElementById('toast-title').innerText = title;
    document.getElementById('toast-sub').innerText = sub;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.classList.remove('show'); }, 2500); 
}

function unlockItem(itemKey) {
    if (!state.unlockedItems.includes(itemKey)) {
        state.unlockedItems.push(itemKey);
        showToast(`你发现了${itemDatabase[itemKey].name}！`, "图鉴已解锁");
    }
}

// ====== 剧情与存档 ======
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
    const doSave = () => { 
        localStorage.setItem(`oc_game_save_${slot}`, JSON.stringify(saveData)); 
        showToast("存档成功", `已保存到存档位 ${slot}`);
    };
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
            
            // 处理海滩搜寻
            if (opt.action === "searchBeach") {
                state.采集能力 += 1; 
                let gotCoconut = Math.random() < 0.5; 
                if (gotCoconut) {
                    if (state.背包.length < state.背包上限) { // 用动态上限
                        state.背包.push("椰子");
                        unlockItem("椰子"); 
                        let nextEvt = events.find(e => e.id === opt.next); if(nextEvt) nextEvt.text = "【搜寻结束。你幸运地发现了一个椰子！(已放入背包)】";
                    } else {
                        let nextEvt = events.find(e => e.id === opt.next); if(nextEvt) nextEvt.text = "【搜寻结束。你发现了椰子，但背包已经满了！】";
                    }
                } else {
                    let nextEvt = events.find(e => e.id === opt.next); if(nextEvt) nextEvt.text = "【搜寻结束。你一无所获，但积累了经验。】";
                }
            }

            // 【新增】处理休息事件与帆布袋获取
            if (opt.action === "rest") {
                if (!state.触发过帆布袋事件) {
                    state.触发过帆布袋事件 = true;
                    state.装备的容器 = "帆布袋";
                    state.背包上限 += 30;
                    unlockItem("帆布袋");
                    currentEventId = "rest_bag"; // 强制跳转到获得袋子的事件
                    render();
                    return; // 拦截原本的 next
                } else {
                    currentEventId = "rest_normal";
                    render();
                    return;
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

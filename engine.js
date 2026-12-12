let state = { ...initialState };
let currentEventId = "start";
let isGameOver = false;
let currentLoadContext = 'menu'; 
let currentCodexTab = 'items';

let globalCodex = { items: [], events: [], characters: [] };

function loadGlobalCodex() {
    const saved = localStorage.getItem('oc_game_codex');
    if (saved) globalCodex = JSON.parse(saved);
}
function saveGlobalCodex() {
    localStorage.setItem('oc_game_codex', JSON.stringify(globalCodex));
}

let settings = { confirmBeforeAction: true, showProb: true };

function loadSettings() {
    const saved = localStorage.getItem('oc_game_settings');
    if (saved) {
        const parsed = JSON.parse(saved);
        settings = { ...settings, ...parsed };
    }
    document.getElementById('toggle-confirm').checked = settings.confirmBeforeAction;
    document.getElementById('toggle-show-prob').checked = settings.showProb;
}
function toggleConfirmSetting(val) {
    settings.confirmBeforeAction = val;
    localStorage.setItem('oc_game_settings', JSON.stringify(settings));
}
function toggleShowProbSetting(val) {
    settings.showProb = val;
    localStorage.setItem('oc_game_settings', JSON.stringify(settings));
    render(); 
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
    document.getElementById('btn-confirm-cancel').style.display = 'block'; 
    const btnYes = document.getElementById('btn-confirm-yes');
    const newBtnYes = btnYes.cloneNode(true);
    btnYes.parentNode.replaceChild(newBtnYes, btnYes);
    newBtnYes.onclick = () => { closeModal('confirm-modal'); onConfirm(); };
    document.getElementById('confirm-modal').classList.remove('hidden');
}
function showAlert(title, msg) {
    document.getElementById('confirm-title').innerText = title;
    document.getElementById('confirm-msg').innerText = msg;
    document.getElementById('btn-confirm-cancel').style.display = 'none'; 
    const btnYes = document.getElementById('btn-confirm-yes');
    const newBtnYes = btnYes.cloneNode(true);
    btnYes.parentNode.replaceChild(newBtnYes, btnYes);
    newBtnYes.onclick = () => { closeModal('confirm-modal'); };
    document.getElementById('confirm-modal').classList.remove('hidden');
}
function closeModal(modalId) { document.getElementById(modalId).classList.add('hidden'); }

function confirmExitToMenu() {
    // 提取当前的核心状态，用于比对
    const currentCore = JSON.stringify({ state: state, currentEventId: currentEventId, isGameOver: isGameOver });
    let isSaved = false;

    // 遍历 1、2、3 三个存档位
    for (let i = 1; i <= 3; i++) {
        const saved = localStorage.getItem(`oc_game_save_${i}`);
        if (saved) {
            const data = JSON.parse(saved);
            const savedCore = JSON.stringify({ state: data.state, currentEventId: data.currentEventId, isGameOver: data.isGameOver });
            // 如果发现当前状态和哪个存档一模一样，说明已经保存过了
            if (currentCore === savedCore) {
                isSaved = true;
                break;
            }
        }
    }

    // 核心判定
    if (isSaved) {
        // 已经保存过了，直接退出，不弹烦人的警告
        toggleSidebar();
        showScreen('menu-screen');
    } else {
        // 有未保存的新进度，弹窗拦截
        showConfirm("返回主菜单", "当前进度还未保存，如果返回将会丢失。确定要返回主菜单吗？", () => {
            toggleSidebar(); 
            showScreen('menu-screen');
        });
    }
}

function openBag() {
    toggleSidebar(); 
    showScreen('bag-screen');
    renderBagScreen();
}

function renderBagScreen() {
    document.getElementById('bag-count').innerText = `(${state.背包.length}/${state.背包上限})`;
    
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
        } else if (itemName === "贝壳") {
            // 【新增】把贝壳的使用按钮置灰且不可点击
            useBtnHtml = `<button class="btn-use" disabled style="background-color: #ccc; cursor: not-allowed;">使用</button>`;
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
        // 1. 检查物品增加的正面属性是否全满
        let hasPositive = false;
        let isAllPositiveFull = true;
        for (let key in itemData.effect) {
            let val = itemData.effect[key];
            if (val > 0) {
                hasPositive = true;
                let limit = ["精力", "生命", "饥饿值", "口渴值"].includes(key) ? 100 : 999999;
                if (state[key] < limit) isAllPositiveFull = false;
            }
        }

        // 2. 核心使用逻辑
        const doUse = () => {
            // 记录使用前的状态
            const oldState = JSON.parse(JSON.stringify(state)); 
            // 改变数值
            changeState(itemData.effect); 
            // 扣除物品
            state.背包.splice(index, 1);
            
            // 3. 计算实际发生的变化（防止溢出100后提示错误）
            let actualChanges = [];
            for (let key in itemData.effect) {
                let diff = state[key] - oldState[key];
                if (diff !== 0) {
                    actualChanges.push(`${key}${diff > 0 ? '+' : ''}${diff}`);
                }
            }
            
            // 4. 弹出右上角美观提示
            let msg = actualChanges.length > 0 ? `${actualChanges.join('，')}` : `属性已是满值，无变化`;
            showToast(`使用了 ${itemName}`, msg);
            
            renderBagScreen(); 
            render();
        };

        // 5. 拦截判定（受设置开关控制）
        if (hasPositive && isAllPositiveFull) {
            showConfirm("属性已满", `当前增加的属性已经全满，确定还要使用 ${itemName} 吗？`, doUse);
        } else {
            doUse();
        }
    }
}
function dropBagItem(index) {
    const itemName = state.背包[index];
    showConfirm("扔掉物品", `确定要扔掉 ${itemName} 吗？`, () => { 
        state.背包.splice(index, 1); 
        renderBagScreen(); 
    });
}

function openCodex() {
    showScreen('codex-screen');
    switchCodexTab('items'); 
}

function clearCodex() {
    showConfirm("清空图鉴", "确定要清除所有已解锁的图鉴数据吗？此操作不可逆！", () => {
        globalCodex = { items: [], events: [], characters: [] };
        saveGlobalCodex();
        switchCodexTab(currentCodexTab); 
        showToast("图鉴已清空", "所有进度已归零");
    });
}

function switchCodexTab(tab) {
    currentCodexTab = tab;
    document.querySelectorAll('.tab-buttons button').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`codex-tab-${tab}`).classList.add('active');

    const listDiv = document.getElementById('codex-list');
    const progressText = document.getElementById('codex-progress');
    listDiv.innerHTML = "";

    let db, unlockedList;
    if (tab === 'items') { db = itemDatabase; unlockedList = globalCodex.items; } 
    else if (tab === 'events') { db = eventDatabase; unlockedList = globalCodex.events; } 
    else { db = characterDatabase; unlockedList = globalCodex.characters; }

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
    if (!globalCodex.items.includes(itemKey)) {
        globalCodex.items.push(itemKey);
        saveGlobalCodex();
        showToast(`你发现了${itemDatabase[itemKey].name}！`, "图鉴已解锁");
    }
}

let prologueIndex = 0, typingTimer = null, isTyping = false, fullPrologueText = "";
const TYPE_SPEED = 60; 

function startNewGame() {
    state = JSON.parse(JSON.stringify(initialState)); 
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

// 【修改】加入“无变化不弹窗”的判定
function saveGame(slot) {
    const saveData = { state: state, currentEventId: currentEventId, isGameOver: isGameOver, timestamp: Date.now() };
    const existingSaveStr = localStorage.getItem(`oc_game_save_${slot}`);
    
    if (existingSaveStr) {
        const existingSave = JSON.parse(existingSaveStr);
        
        // 深度对比核心数据：当前状态、当前事件、是否结束（忽略时间戳）
        const currentCore = JSON.stringify({ state: state, currentEventId: currentEventId, isGameOver: isGameOver });
        const existingCore = JSON.stringify({ state: existingSave.state, currentEventId: existingSave.currentEventId, isGameOver: existingSave.isGameOver });
        
        if (currentCore === existingCore) {
            // 完全一样，直接给个提示，不拦截
            showToast("无需覆盖", "当前状态已是最新存档");
            return;
        }
        
        // 有区别，弹窗确认覆盖
        showConfirm("覆盖存档", `存档 ${slot} 已经有记录了，确定要覆盖吗？`, () => {
            localStorage.setItem(`oc_game_save_${slot}`, JSON.stringify(saveData)); 
            showToast("存档成功", `已保存到存档位 ${slot}`);
        });
    } else {
        // 空白槽位直接存
        localStorage.setItem(`oc_game_save_${slot}`, JSON.stringify(saveData)); 
        showToast("存档成功", `已保存到存档位 ${slot}`);
    }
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
        const btn = document.createElement("button"); 
        let btnText = opt.label;
        if (opt.probDesc && settings.showProb) btnText += opt.probDesc;
        btn.innerText = btnText;

        btn.onclick = () => {
            if (opt.effect) changeState(opt.effect);
            
            // 这是 render 内部按钮点击事件里的代码
            if (opt.action === "searchBeach") {
                state.采集能力 += 1; 
    
                // 1. 判定物资掉落（50%总概率）
                let gotItems = Math.random() < 0.5;
                let gotCoconut = false;
                let gotShell = false;
    
                if (gotItems) {
                    let itemRoll = Math.random();
                    if (itemRoll < 0.4) {
                        gotCoconut = true; // 40% 椰子
                    } else if (itemRoll < 0.8) {
                        gotShell = true;   // 40% 贝壳
                    } else {
                        gotCoconut = true; // 20% 两个都有
                        gotShell = true;
                    }
                }
    
                // 2. 判定负面事件（5%被螃蟹夹）
                let gotCrab = Math.random() < 0.05;
    
                // 3. 组装文案与背包处理
                let textResult = "【搜寻结束。";
    
                if (gotItems) {
                    textResult += "你发现了一些物资：";
                    if (gotCoconut) {
                        if (state.背包.length < state.背包上限) {
                            state.背包.push("椰子");
                            unlockItem("椰子");
                            textResult += "椰子 ";
                        } else {
                            textResult += "(椰子因为背包满了掉在地上) ";
                        }
                    }
                    if (gotShell) {
                        if (state.背包.length < state.背包上限) {
                            state.背包.push("贝壳");
                            unlockItem("贝壳");
                            textResult += "贝壳 ";
                        } else {
                            textResult += "(贝壳因为背包满了掉在地上) ";
                        }
                    }
                } else {
                    textResult += "你一无所获 ";
                }
    
                // 追加负面事件文案
                if (gotCrab) {
                    changeState({ 生命: -5 }); // 扣除一点点血量
                    textResult += "。哎呀！你在翻找时被一只螃蟹夹到了手，生命值-5！ ";
                }
    
                textResult += "】";
    
                let nextEvt = events.find(e => e.id === opt.next); 
                if(nextEvt) nextEvt.text = textResult;
            }

            if (opt.action === "rest") {
                if (!state.触发过帆布袋事件) {
                    state.触发过帆布袋事件 = true;
                    state.装备的容器 = "帆布袋";
                    state.背包上限 += 30;
                    unlockItem("帆布袋");
                    currentEventId = "rest_bag"; 
                    render();
                    return; 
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
loadGlobalCodex();

let state = { ...initialState };
let currentEventId = "start";
let isGameOver = false; // 新增游戏结束标记

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(el => el.classList.add('hidden'));
    document.getElementById(screenId).classList.remove('hidden');
}

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('active');
    document.getElementById('overlay').classList.toggle('active');
}

function startGame() {
    // 重置所有数据
    state = { ...initialState };
    currentEventId = "start";
    isGameOver = false;
    showScreen('game-screen');
    render(); 
}

// 统一的数值结算函数（含限制）
function changeState(effect) {
    for (let key in effect) {
        if (key === "天数") continue; // 天数不通过effect增加
        let newValue = (state[key] || 0) + effect[key];
        if (newValue > 100) newValue = 100;
        if (newValue < 0) newValue = 0;
        state[key] = newValue;
    }
}

// 推进到第二天
function goToNextDay() {
    if (isGameOver) return;

    // 1. 每天固定生存消耗（中等难度，不吃饭不喝水会掉状态）
    state.饥饿值 = Math.max(0, state.饥饿值 - 15);
    state.口渴值 = Math.max(0, state.口渴值 - 20);
    state.精力 = Math.max(0, state.精力 - 5);

    // 2. 增加天数
    state.天数++;

    // 3. 判定结束条件（50天目标 / 死亡判定）
    if (state.生命 <= 0) {
        isGameOver = true;
        currentEventId = "game_over_death"; // 需要在 data.js 里写这个事件
    } else if (state.天数 > 50) {
        isGameOver = true;
        currentEventId = "ending_50"; // 需要在 data.js 里写这个结局
    } else {
        // 回到每日开始的主事件
        currentEventId = "start"; 
    }

    render();
}

// 游戏渲染逻辑
function render() {
    // 1. 渲染侧边栏数值
    const sidebarStats = document.getElementById("sidebar-stats");
    sidebarStats.innerHTML = "";
    for (let key in state) {
        if (key === "天数") continue; // 天数单独在外面显示
        sidebarStats.innerHTML += `
            <div class="sidebar-item">
                <span>${key}</span>
                <span class="val">${state[key]}</span>
            </div>
        `;
    }

    // 渲染顶部天数
    document.getElementById("day-display").innerText = `第 ${state.天数} 天`;

    // 2. 找事件（如果找不到对应ID，就默认显示开局）
    const currentEvent = events.find(e => e.id === currentEventId) || events[0];

    // 3. 渲染立绘
    const artBox = document.getElementById("art-box");
    artBox.innerHTML = currentEvent.image ? `<img src="${currentEvent.image}" alt="立绘">` : "";

    // 4. 渲染文本
    document.getElementById("text").innerText = currentEvent.text;

    // 5. 渲染选项
    const optionsDiv = document.getElementById("options");
    optionsDiv.innerHTML = "";

    // 如果游戏结束了，不需要“结束当天”按钮，只显示事件选项
    if (isGameOver) {
        // 结束状态的选项处理（比如重新开始）
        currentEvent.options.forEach(opt => {
            const btn = document.createElement("button");
            btn.innerText = opt.label;
            btn.onclick = () => {
                if (opt.next === "restart") {
                    showScreen('menu-screen');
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

    // 正常游玩状态的选项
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

    // 6. 在每个事件选项下方，加一个“结束今天的行动”按钮
    const nextDayBtn = document.createElement("button");
    nextDayBtn.innerText = "—— 结束今天的行动 ——";
    nextDayBtn.style.marginTop = "30px";
    nextDayBtn.style.backgroundColor = "#333";
    nextDayBtn.onclick = goToNextDay;
    optionsDiv.appendChild(nextDayBtn);
}

// 滑动监听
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

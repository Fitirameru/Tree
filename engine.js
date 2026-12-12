let state = { ...initialState };
let currentEventId = "event1";

// 界面切换函数
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(el => el.classList.add('hidden'));
    document.getElementById(screenId).classList.remove('hidden');
}

// 开启/关闭侧边栏
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('overlay');
    sidebar.classList.toggle('active');
    overlay.classList.toggle('active');
}

// 点击“进入游戏”
function startGame() {
    showScreen('game-screen');
    render(); 
}

// 游戏渲染逻辑
function render() {
    // 1. 渲染侧边栏数值
    const sidebarStats = document.getElementById("sidebar-stats");
    sidebarStats.innerHTML = "";
    for (let key in state) {
        sidebarStats.innerHTML += `
            <div class="sidebar-item">
                <span>${key}</span>
                <span class="val">${state[key]}</span>
            </div>
        `;
    }

    // 2. 找到当前事件
    const currentEvent = events.find(e => e.id === currentEventId) || events[0];

    // 3. 渲染立绘
    const artBox = document.getElementById("art-box");
    artBox.innerHTML = currentEvent.image ? `<img src="${currentEvent.image}" alt="立绘">` : "";

    // 4. 渲染文本
    document.getElementById("text").innerText = currentEvent.text;

    // 5. 渲染选项
    const optionsDiv = document.getElementById("options");
    optionsDiv.innerHTML = "";
    currentEvent.options.forEach(opt => {
        const btn = document.createElement("button");
        btn.innerText = opt.label;
        btn.onclick = () => {
            if (opt.effect) {
                for (let key in opt.effect) {
                    // 结算数值，并强制限制在 0 - 100 之间
                    let newValue = (state[key] || 0) + opt.effect[key];
                    if (newValue > 100) newValue = 100;
                    if (newValue < 0) newValue = 0;
                    state[key] = newValue;
                }
            }
            if (opt.next) currentEventId = opt.next;
            render(); 
        };
        optionsDiv.appendChild(btn);
    });
}

// ===== 监听手机滑动操作 =====
let touchStartX = 0;
let touchEndX = 0;

document.addEventListener('touchstart', e => {
    touchStartX = e.changedTouches[0].screenX;
});

document.addEventListener('touchend', e => {
    touchEndX = e.changedTouches[0].screenX;
    handleSwipe();
});

function handleSwipe() {
    const gameScreen = document.getElementById('game-screen');
    // 只有在游戏界面才允许滑动呼出
    if (gameScreen.classList.contains('hidden')) return;

    const sidebar = document.getElementById('sidebar');
    const swipeDistance = touchEndX - touchStartX;

    // 如果向右滑动距离超过 50 像素，并且侧边栏没开，就打开它
    // (通常侧边栏在左边，所以从左边往右划是打开)
    if (swipeDistance > 50 && !sidebar.classList.contains('active')) {
        toggleSidebar();
    }
    // 如果向左滑动距离超过 50 像素，并且侧边栏是打开的，就关上它
    else if (swipeDistance < -50 && sidebar.classList.contains('active')) {
        toggleSidebar();
    }
}

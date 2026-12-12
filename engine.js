let state = { ...initialState };
let currentEventId = "event1";

// 界面切换函数
function showScreen(screenId) {
    // 1. 隐藏所有界面
    document.querySelectorAll('.screen').forEach(el => {
        el.classList.add('hidden');
    });
    // 2. 显示指定的界面
    document.getElementById(screenId).classList.remove('hidden');
}

// 点击“进入游戏”时调用
function startGame() {
    showScreen('game-screen');
    render(); // 切换过去后，重新渲染一次当前游戏状态
}

// 游戏渲染逻辑
function render() {
    // 1. 渲染数值
    const statsDiv = document.getElementById("stats");
    statsDiv.innerHTML = "";
    for (let key in state) {
        if (key !== "天数") { 
            statsDiv.innerHTML += `<span>${key}：<b>${state[key]}</b></span>`;
        }
    }

    // 2. 找到当前事件
    const currentEvent = events.find(e => e.id === currentEventId) || events[0];

    // 3. 渲染立绘
    const artBox = document.getElementById("art-box");
    if (currentEvent.image) {
        artBox.innerHTML = `<img src="${currentEvent.image}" alt="立绘">`;
    } else {
        artBox.innerHTML = "";
    }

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
                    state[key] = (state[key] || 0) + opt.effect[key];
                }
            }
            if (opt.next) {
                currentEventId = opt.next;
            }
            state.天数 += 1;
            render(); 
        };
        optionsDiv.appendChild(btn);
    });
}

// 注意：这里我们删掉了原本最后一行直接调用的 render();
// 现在游戏加载后，默认显示的是菜单界面，不立刻渲染，直到玩家点进游戏。

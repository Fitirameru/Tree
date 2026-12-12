let state = { ...initialState };
let currentEventId = "event1";

function render() {
    // 1. 渲染数值
    const statsDiv = document.getElementById("stats");
    statsDiv.innerHTML = "";
    for (let key in state) {
        if (key !== "天数") { // 天数先不展示，或者展示都可以
            statsDiv.innerHTML += `<span>${key}：<b>${state[key]}</b></span>`;
        }
    }

    // 2. 找到当前事件的数据
    const currentEvent = events.find(e => e.id === currentEventId) || events[0];

    // 3. 渲染立绘（如果事件里写了图片路径）
    const artBox = document.getElementById("art-box");
    if (currentEvent.image) {
        artBox.innerHTML = `<img src="${currentEvent.image}" alt="立绘">`;
    } else {
        artBox.innerHTML = ""; // 没图就留空
    }

    // 4. 渲染文本
    document.getElementById("text").innerText = currentEvent.text;

    // 5. 渲染选项按钮
    const optionsDiv = document.getElementById("options");
    optionsDiv.innerHTML = "";
    
    currentEvent.options.forEach(opt => {
        const btn = document.createElement("button");
        btn.innerText = opt.label;
        btn.onclick = () => {
            // 结算数值
            if (opt.effect) {
                for (let key in opt.effect) {
                    state[key] = (state[key] || 0) + opt.effect[key];
                }
            }
            // 跳转下一个事件
            if (opt.next) {
                currentEventId = opt.next;
            }
            state.天数 += 1;
            render(); // 重新渲染页面
        };
        optionsDiv.appendChild(btn);
    });
}

// 游戏启动
render();

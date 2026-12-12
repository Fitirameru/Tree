// 你的游戏初始数值
const initialState = {
    精力: 100,
    生命: 100,
    饥饿值: 100,
    口渴值: 100
};

// 你的事件库 (后面你想加新事件，就在这个数组里加 {id: "...", text: "...", options: [...]})
const events = [
    {
        id: "event1",
        image: null, 
        text: "今天在街上，你遇到了你的 OC 角色。他/她看起来心情不太好。你打算怎么做？",
        options: [
            { label: "请他/她吃大餐", effect: { 饥饿值: 20, 口渴值: -10 }, next: "event1" },
            { label: "激烈争吵", effect: { 精力: -20, 生命: -10 }, next: "event1" }
        ]
    }
];

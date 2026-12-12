// 你的游戏初始数值
const initialState = {
    好感度: 0,
    金钱: 50,
    天数: 1
};

// 你的事件库
const events = [
    {
        id: "event1",
        // 如果你有立绘，未来在 assets 文件夹放图后，把文件名填在这里，比如 image: "assets/oc1.png"
        image: null, 
        text: "今天在街上，你遇到了你的 OC 角色。他/她看起来心情不太好。",
        options: [
            { label: "请他/她喝杯奶茶", effect: { 好感度: 10, 金钱: -15 }, next: "event2" },
            { label: "假装没看见", effect: { 好感度: -5 }, next: "event1" }
        ]
    },
    {
        id: "event2",
        image: null,
        text: "他/她开心地接过了奶茶，对你笑了笑。",
        options: [
            { label: "趁机聊几句", effect: { 好感度: 5 }, next: "event1" },
            { label: "匆匆告别", effect: { 好感度: 0 }, next: "event1" }
        ]
    }
];

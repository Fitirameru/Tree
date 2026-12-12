// 你的游戏初始数值
const initialState = {
    天数: 1,
    精力: 100,
    生命: 100,
    饥饿值: 100,
    口渴值: 100
};

// 【新增】开头剧情（3屏）
const prologueData = [
    "【占位文本：第 1 屏 - 在无垠的深海上，海浪拍打着礁石。沉重的呼吸声伴随着冰冷的雨水，她紧紧抓着残破的救生衣，意识逐渐模糊……】",
    "【占位文本：第 2 屏 - 当她再次睁开眼时，刺眼的阳光和陌生的沙滩映入眼帘。作为测绘专家的本能，让她立刻开始环顾四周。】",
    "【占位文本：第 3 屏 - “有人吗……”回应她的只有海鸥的鸣叫。她不知道这里是哪里，也不知道自己为何在此，生存，成了当下的第一要务。】"
];

// 你的事件库
const events = [
    {
        id: "start",
        image: null, 
        text: "【占位文本：流落荒岛的第一天，终山绮的内心独白或场景描写】",
        options: [
            { label: "【占位文本：去海滩寻找物资】", effect: { 精力: -15, 饥饿值: -10, 口渴值: -15 }, next: "beach" },
            { label: "【占位文本：在树林里休息】", effect: { 精力: 20, 饥饿值: -5, 口渴值: -5 }, next: "forest" }
        ]
    },
    {
        id: "beach",
        image: null,
        text: "【占位文本：海滩上的见闻，可能捡到淡水或食物】",
        options: [
            { label: "【占位文本：捡到了椰子】", effect: { 口渴值: 30, 饥饿值: 10 }, next: "next_day" },
            { label: "【占位文本：什么也没找到】", effect: { 精力: -10 }, next: "next_day" }
        ]
    },
    {
        id: "forest",
        image: null,
        text: "【占位文本：树林里的见闻，可能遇到危险或发现果实】",
        options: [
            { label: "【占位文本：采摘野果】", effect: { 饥饿值: 20 }, next: "next_day" },
            { label: "【占位文本：似乎听到了奇怪的声音】", effect: { 精力: -5 }, next: "next_day" }
        ]
    },
    // 【需要你在未来补全的结束事件】
    {
        id: "game_over_death",
        image: null,
        text: "【占位文本：终山绮倒在了荒岛上。意识消散前，她似乎听到了某个熟悉的声音在呼唤她……（Game Over）】",
        options: [{ label: "返回主菜单", next: "restart" }]
    },
    {
        id: "ending_50",
        image: null,
        text: "【占位文本：第 50 天。海平线上终于出现了船只，但这一切……真的是真实的吗？（结局达成）】",
        options: [{ label: "返回主菜单", next: "restart" }]
    }
];

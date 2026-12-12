// 全局物品库（以后加了新物品，都在这里定义它的名字和效果）
const itemDatabase = {
    "椰子": { name: "椰子", desc: "能在关键时刻救命。", effect: { 饥饿值: 20, 口渴值: 20 } }
};

// 你的游戏初始数值
const initialState = {
    天数: 1,
    精力: 100,
    生命: 100,
    饥饿值: 100,
    口渴值: 100,
    // 新增战斗与技能数值
    攻击力: 0,
    防御力: 0,
    暴击率: 0,
    采集能力: 0,
    // 新增背包（数组，最多装50个）
    背包: [] 
};

// 开头剧情（3屏）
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
            // 注意这里的 action 字段，它会让引擎强制去执行判定逻辑
            { label: "【去海滩寻找物资】", effect: { 精力: -15, 饥饿值: -10, 口渴值: -15 }, action: "searchBeach", next: "beach_result" },
            { label: "【在树林里休息】", effect: { 精力: 20, 饥饿值: -5, 口渴值: -5 }, next: "next_day" }
        ]
    },
    // 这个事件只是用来中转，文字会被引擎动态覆盖
    {
        id: "beach_result",
        image: null,
        text: "正在搜寻……",
        options: [
            { label: "【带着结果返回】", next: "start" }
        ]
    },
    {
        id: "game_over_death",
        image: null,
        text: "【占位文本：终山绮倒在了荒岛上……（Game Over）】",
        options: [{ label: "返回主菜单", next: "restart" }]
    },
    {
        id: "ending_50",
        image: null,
        text: "【占位文本：第 50 天。海平线上终于出现了船只……（结局达成）】",
        options: [{ label: "返回主菜单", next: "restart" }]
    }
];

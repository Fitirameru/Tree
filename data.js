// 【全新】综合物品库：包含图鉴描述、背包描述和效果
const itemDatabase = {
    "椰子": { 
        name: "椰子", 
        codexDesc: "【占位文本：图鉴描述。一颗坚硬的椰子，外壳被海水冲刷得很光滑。在这个荒岛上，它是难得的水源。】", 
        bagDesc: "【占位文本：背包描述。能解渴。】", 
        effect: { 饥饿值: 20, 口渴值: 20 } 
    }
    // 未来有新物品，继续在这里加逗号添加
};

// 事件图鉴库
const eventDatabase = {
    "evt_beach": { name: "海滩搜寻", desc: "【占位文本：在海滩上仔细翻找，试图寻找有用的物资。】" }
};

// 人物图鉴库
const characterDatabase = {
    "char_qi": { name: "终山绮", desc: "【占位文本：有着紫色长发的测绘专家。】" }
};

// 你的游戏初始数值
const initialState = {
    天数: 1, 精力: 100, 生命: 100, 饥饿值: 100, 口渴值: 100,
    攻击力: 0, 防御力: 0, 暴击率: 0, 采集能力: 0,
    背包: [],
    // 【新增】记录已解锁的图鉴
    unlockedItems: [], 
    unlockedEvents: [],
    unlockedCharacters: []
};

// 开头剧情（3屏）
const prologueData = [
    "【占位文本：第 1 屏 - 在无垠的深海上，海浪拍打着礁石……】",
    "【占位文本：第 2 屏 - 当她再次睁开眼时，刺眼的阳光和陌生的沙滩映入眼帘……】",
    "【占位文本：第 3 屏 - “有人吗……”回应她的只有海鸥的鸣叫……】"
];

// 你的事件库
const events = [
    {
        id: "start",
        image: null, 
        text: "【占位文本：流落荒岛的第一天，终山绮的内心独白或场景描写】",
        options: [
            { label: "【去海滩寻找物资】", effect: { 精力: -15, 饥饿值: -10, 口渴值: -15 }, action: "searchBeach", next: "beach_result" },
            { label: "【在树林里休息】", effect: { 精力: 20, 饥饿值: -5, 口渴值: -5 }, next: "next_day" }
        ]
    },
    {
        id: "beach_result",
        image: null,
        text: "正在搜寻……",
        options: [{ label: "【带着结果返回】", next: "start" }]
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

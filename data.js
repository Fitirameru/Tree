const itemDatabase = {
    "椰子": { 
        name: "椰子", 
        codexDesc: "【占位文本：图鉴描述。一颗坚硬的椰子，外壳被海水冲刷得很光滑。在这个荒岛上，它是难得的水源。】", 
        bagDesc: "【占位文本：背包描述。能解渴。】", 
        effect: { 饥饿值: 20, 口渴值: 20 } 
    },
    "帆布袋": {
        name: "帆布袋",
        codexDesc: "【占位文本：图鉴描述。一个不知是谁留下的帆布袋，虽然旧但很结实。】",
        bagDesc: "【占位文本：装备后增加背包容量。】",
        isContainer: true, // 标记它是容器
        capacity: 30       // 增加的格子数
    }
};

const eventDatabase = {
    "evt_beach": { name: "海滩搜寻", desc: "【占位文本：在海滩上仔细翻找，试图寻找有用的物资。】" },
    "evt_rest": { name: "树林休息", desc: "【占位文本：在树林里找个安全的地方休息。】" }
};

const characterDatabase = {
    "char_qi": { name: "终山绮", desc: "【占位文本：有着紫色长发的测绘专家。】" }
};

const initialState = {
    天数: 1, 精力: 100, 生命: 100, 饥饿值: 100, 口渴值: 100,
    攻击力: 0, 防御力: 0, 暴击率: 0, 采集能力: 0,
    背包: [],
    背包上限: 20,         // 【新增】初始容量20
    装备的容器: null,     // 【新增】当前装备的容器
    触发过帆布袋事件: false, // 【新增】控制事件只触发一次
    unlockedItems: [], unlockedEvents: [], unlockedCharacters: []
};

const prologueData = [
    "【占位文本：第 1 屏 - 在无垠的深海上……】",
    "【占位文本：第 2 屏 - 当她再次睁开眼时……】",
    "【占位文本：第 3 屏 - “有人吗……”】"
];

const events = [
    {
        id: "start",
        image: null, 
        text: "【占位文本：流落荒岛的第一天，终山绮的内心独白或场景描写】",
        options: [
            { label: "【去海滩寻找物资】", effect: { 精力: -15, 饥饿值: -10, 口渴值: -15 }, action: "searchBeach", next: "beach_result" },
            { label: "【在树林里休息】", effect: { 精力: 20, 饥饿值: -5, 口渴值: -5 }, action: "rest", next: "rest_normal" }
        ]
    },
    {
        id: "beach_result",
        image: null,
        text: "正在搜寻……",
        options: [{ label: "【带着结果返回】", next: "start" }]
    },
    {
        id: "rest_normal",
        image: null,
        text: "【占位文本：你躲在树荫下休息，恢复了少许精力。】",
        options: [{ label: "【回到沙滩】", next: "start" }]
    },
    {
        id: "rest_bag",
        image: null,
        text: "【占位文本：你正准备休息，突然在草丛里发现了一个不知是谁扔掉的帆布袋。你把它捡了起来并装备上，背包容量增加了！】",
        options: [{ label: "【回到沙滩】", next: "start" }]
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

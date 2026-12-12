const itemDatabase = {
    "幸运项链": {
        name: "幸运项链",
        codexDesc: "【占位文本：图鉴描述。一条闪闪发光的项链，似乎能带来好运。】",
        bagDesc: "【占位文本：背包描述。装备后提升正面事件概率。】",
        equipType: "饰品", 
        buffs: { 正面概率: 0.1, 负面概率: -0.1 },
        weight: 0.05
    },
    "椰子": { 
        name: "椰子", 
        codexDesc: "【占位文本：图鉴描述。】", 
        bagDesc: "【占位文本：能解渴。】", 
        effect: { 饥饿值: 20, 口渴值: 20 },
        effectDesc: "【恢复少量饥饿与口渴】", 
        weight: 1.20,
        timeCost: 1 
    },
    "贝壳": { 
        name: "贝壳", 
        codexDesc: "【占位文本：图鉴描述。】", 
        bagDesc: "【占位文本：不能吃。】", 
        effect: {},
        weight: 0.10
    },
    "帆布袋": {
        name: "帆布袋",
        codexDesc: "【占位文本：图鉴描述。】",
        bagDesc: "【占位文本：装备后增加背包容量。】",
        isContainer: true, 
        capacity: 10, 
        weight: 0.50
    }
};

const eventDatabase = {
    "evt_beach": { name: "海滩搜寻", desc: "【占位文本：在海滩上仔细翻找。】" }
};
const characterDatabase = { "char_qi": { name: "终山绮", desc: "【占位文本：】" } };

const initialState = {
    天数: 1, 
    时间: 8, 
    精力: 100, 
    生命: 100, 
    饥饿值: 100, 
    口渴值: 100,
    理智: 100, // 【新增】
    体感: 50,  // 【新增】
    攻击力: 0, 
    防御力: 0, 
    暴击率: 0, 
    采集能力: 0,
    背包: ["幸运项链"], 
    背包上限: 20, 
    装备的容器: null,     
    触发过帆布袋事件: false,
    装备栏: { 头部: null, 身体: null, 左手: null, 右手: null, 鞋子: null, 饰品: null }
};

const prologueData = [
    "【占位文本：第 1 屏 - 在无垠的深海上，海浪拍打着礁石。沉重的呼吸声伴随着冰冷的雨水，她紧紧抓着残破的救生衣，意识逐渐模糊……】",
    "【占位文本：第 2 屏 - 当她再次睁开眼时，刺眼的阳光和陌生的沙滩映入眼帘。作为测绘专家的本能，让她立刻开始环顾四周。】",
    "【占位文本：第 3 屏 - “有人吗……”回应她的只有海鸥的鸣叫。她不知道这里是哪里，也不知道自己为何在此，生存，成了当下的第一要务。】"
];

const events = [
    {
        id: "start", image: null, text: "【占位文本：流落荒岛的第一天，终山绮的内心独白或场景描写】",
        options: [
            // 【修改】剥离了 effect 里的精力，改用 energyCost 控制
            { label: "【去海滩寻找物资】", effect: { 饥饿值: -10, 口渴值: -15 }, energyCost: 15, action: "searchBeach", next: "beach_result", timeCost: 3 },
            { label: "【在树林里休息】", effect: { 精力: 20, 饥饿值: -5, 口渴值: -5 }, energyCost: 0, action: "rest", next: "rest_normal", timeCost: 2 }
        ]
    },
    { id: "beach_result", image: null, text: "正在搜寻……", options: [{ label: "【带着结果返回】", next: "start", timeCost: 0 }] },
    { id: "rest_normal", image: null, text: "【占位文本：你躲在树荫下休息，恢复了少许精力。】", options: [{ label: "【回到沙滩】", next: "start", timeCost: 0 }] },
    { id: "rest_bag", image: null, text: "【占位文本：你正准备休息，突然在草丛里发现了一个不知是谁扔掉的帆布袋。你把它捡了起来并装备上，背包容量增加了！】", options: [{ label: "【回到沙滩】", next: "start", timeCost: 0 }] },
    { id: "game_over_death", image: null, text: "【占位文本：终山绮倒在了荒岛上……（Game Over）】", options: [{ label: "返回主菜单", next: "restart" }] },
    { id: "ending_50", image: null, text: "【占位文本：第 50 天。海平线上终于出现了船只……（结局达成）】", options: [{ label: "返回主菜单", next: "restart" }] }
];

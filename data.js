const itemDatabase = {
    "幸运项链": {
        name: "幸运项链",
        codexDesc: "【占位文本：图鉴描述。一条闪闪发光的项链，似乎能带来好运。】",
        bagDesc: "【占位文本：背包描述。装备后提升正面事件概率。】",
        equipType: "饰品", 
        buffs: { 正面概率: 0.1, 负面概率: -0.1 } 
    },
    "椰子": { 
        name: "椰子", 
        codexDesc: "【占位文本：图鉴描述。】", 
        bagDesc: "【占位文本：能解渴。】", 
        effect: { 饥饿值: 20, 口渴值: 20 } 
    },
    "贝壳": { 
        name: "贝壳", 
        codexDesc: "【占位文本：图鉴描述。】", 
        bagDesc: "【占位文本：不能吃。】", 
        effect: {} 
    },
    "帆布袋": {
        name: "帆布袋",
        codexDesc: "【占位文本：图鉴描述。】",
        bagDesc: "【占位文本：装备后增加背包容量。】",
        isContainer: true, 
        capacity: 30       
    }
};

const eventDatabase = {
    "evt_beach": { name: "海滩搜寻", desc: "【占位文本：在海滩上仔细翻找。】" }
};
const characterDatabase = { "char_qi": { name: "终山绮", desc: "【占位文本：】" } };

const initialState = {
    天数: 1, 精力: 100, 生命: 100, 饥饿值: 100, 口渴值: 100,
    攻击力: 0, 防御力: 0, 暴击率: 0, 采集能力: 0,
    背包: ["幸运项链"], 
    背包上限: 20,         
    装备的容器: null,     
    触发过帆布袋事件: false,
    装备栏: { 头部: null, 身体: null, 左手: null, 右手: null, 鞋子: null, 饰品: null }
};

const prologueData = ["【占位文本：剧情占位……】"];

const events = [
    {
        id: "start", image: null, text: "【占位文本：流落荒岛】",
        options: [
            // 【修改】去掉了写死的 probDesc
            { label: "【去海滩】", effect: { 精力: -15, 饥饿值: -10, 口渴值: -15 }, action: "searchBeach", next: "beach_result" },
            { label: "【休息】", effect: { 精力: 20 }, action: "rest", next: "rest_normal" }
        ]
    },
    { id: "beach_result", image: null, text: "正在搜寻……", options: [{ label: "返回", next: "start" }] },
    { id: "rest_normal", image: null, text: "你休息了一下。", options: [{ label: "返回", next: "start" }] },
    { id: "rest_bag", image: null, text: "你捡到了帆布袋！", options: [{ label: "返回", next: "start" }] }
]

const itemDatabase = {
    "幸运项链": { 
        name: "幸运项链", codexDesc: "【占位文本】", bagDesc: "【占位文本】", 
        category: "装备", // 【新增】分类
        equipType: "饰品", buffs: { 正面概率: 0.1, 负面概率: -0.1 }, weight: 0.05 
    },
    "连衣裙": { 
        name: "连衣裙", codexDesc: "【占位文本】", bagDesc: "【占位文本】", 
        category: "装备",
        equipType: "身体", warmth: 6, weight: 0.40 
    },
    "小皮鞋": { 
        name: "小皮鞋", codexDesc: "【占位文本】", bagDesc: "【占位文本】", 
        category: "装备",
        equipType: "鞋子", warmth: 3, weight: 0.80 
    },
    "帆布袋": { 
        name: "帆布袋", codexDesc: "【占位文本】", bagDesc: "【占位文本】", 
        category: "装备",
        isContainer: true, capacity: 10, weight: 0.50 
    },
    "椰子": { 
        name: "椰子", codexDesc: "【占位文本】", bagDesc: "【占位文本】", 
        category: "消耗品",
        effect: { 饱腹: 20, 水分: 20 }, effectDesc: "【恢复少量饱腹与水分】", weight: 1.20, timeCost: 1 
    },
    "贝壳": { 
        name: "贝壳", codexDesc: "【占位文本】", bagDesc: "【占位文本】", 
        category: "消耗品", // 暂时归为消耗品
        effect: {}, weight: 0.10 
    }
};

const eventDatabase = { "evt_beach": { name: "海滩搜寻", desc: "【占位】" } };
const characterDatabase = { "char_qi": { name: "终山绮", desc: "【占位】" } };

const locationsDatabase = {
    "海滩": { name: "海滩", desc: "【占位文本：阳光照耀的沙滩。】", danger: "低", wealth: "一般", items: "椰子、贝壳" },
    "森林": { name: "森林", desc: "【占位文本：茂密的树林。】", danger: "中", wealth: "较高", items: "野果、木材" },
    "火山": { name: "火山", desc: "【占位文本：空气中弥漫着硫磺的味道。】", danger: "极高", wealth: "极低", items: "硫磺、火山石" }
};

const initialState = {
    天数: 1, 时间: 8, 精力: 100, 生命: 100, 饱腹: 100, 水分: 100, 理智: 100, 体感: 50, 气温: 16, 天气: "晴",
    攻击力: 0, 防御力: 0, 暴击率: 0, 采集能力: 0,
    背包: ["幸运项链"], 背包上限: 20, 装备的容器: null, 触发过帆布袋事件: false,
    装备栏: { 头部: null, 身体: "连衣裙", 左手: null, 右手: null, 鞋子: "小皮鞋", 饰品: null },
    当前地区: "海滩", 地区探索度: { "海滩": 0, "森林": 0, "火山": 0 }, 已解锁地区: ["海滩"] 
};

const prologueData = [
    "【占位文本：第 1 屏 - 在无垠的深海上……】",
    "【占位文本：第 2 屏 - 当她再次睁开眼时……】",
    "【占位文本：第 3 屏 - “有人吗……”】"
];

const events = [
    {
        id: "start", image: null, text: "【占位文本：流落荒岛的第一天】",
        options: [
            { label: "【去海滩寻找物资】", effect: { 饱腹: -10, 水分: -15 }, energyCost: 15, action: "searchBeach", next: "beach_result", timeCost: 3 },
            { label: "【在树林里休息】", effect: { 精力: 20, 饱腹: -5, 水分: -5 }, energyCost: 0, action: "rest", next: "rest_normal", timeCost: 2 }
        ]
    },
    { id: "beach_result", image: null, text: "正在搜寻……", options: [{ label: "【带着结果返回】", next: "start", timeCost: 0 }] },
    { id: "rest_normal", image: null, text: "【占位文本：你躲在树荫下休息。】", options: [{ label: "【回到沙滩】", next: "start", timeCost: 0 }] },
    { id: "rest_bag", image: null, text: "【占位文本：你捡到了帆布袋！】", options: [{ label: "【回到沙滩】", next: "start", timeCost: 0 }] },
    { id: "game_over_death", image: null, text: "【占位文本：终山绮倒在了荒岛上……】", options: [{ label: "返回主菜单", next: "restart" }] },
    { id: "ending_50", image: null, text: "【占位文本：第 50 天……】", options: [{ label: "返回主菜单", next: "restart" }] }
];

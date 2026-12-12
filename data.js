// 你的游戏初始数值
const initialState = {
    天数: 1, // 新增天数，目标50天
    精力: 100,
    生命: 100,
    饥饿值: 100,
    口渴值: 100
};

// 你的事件库
const events = [
    {
        id: "start",
        image: null, // 未来填 "assets/qi_start.png"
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
    }
];

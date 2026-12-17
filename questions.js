// Chapter 01 · 思维测试 — 定稿题库 (14题)
// 同步自 questions_ch1.csv，可随时在此增删题目

window.GAME_DATA = {
  chapter: {
    id: 'ch1',
    number: '01',
    title: '思维测试',
    subtitle: '感知底色 × 立场与社会化',
    intro: '你们每个人之间的思维有什么差异呢？可以来试试看。',
    note: '所有记录仅保存在当前浏览器的本地存储中，不会上传到任何服务器。每位成员可随时暂存进度，下次接管时继续作答。'
  },

  charts: {
    perception: {
      id: 'perception',
      title: '感知与思维',
      subtitle: '怎么看世界',
      axes: [
        { key: '具象感官', label: '具象感官' },
        { key: '视觉意象', label: '视觉意象' },
        { key: '幻想抽象', label: '幻想抽象' },
        { key: '情绪存在', label: '情绪存在' },
        { key: '逻辑秩序', label: '逻辑秩序' },
        { key: '留白抽离', label: '留白抽离' }
      ]
    },
    stance: {
      id: 'stance',
      title: '立场与社会化',
      subtitle: '怎么对待他人、规则与善恶',
      axes: [
        { key: '理想利他', label: '理想利他' },
        { key: '现实利己', label: '现实利己' },
        { key: '掌控秩序', label: '掌控秩序' },
        { key: '混沌观测', label: '混沌观测' },
        { key: '思辨解构', label: '思辨解构' },
        { key: '虚无抽离', label: '虚无抽离' }
      ]
    }
  },

  // 成员可选纯色板（高区分度、低噪点印刷色系）
  palette: [
    { id: 'vermilion', name: '朱砂', hex: '#C84B31' },
    { id: 'indigo', name: '靛蓝', hex: '#2D5A88' },
    { id: 'moss', name: '苔绿', hex: '#3B7A57' },
    { id: 'ochre', name: '赭黄', hex: '#C28426' },
    { id: 'plum', name: '烟紫', hex: '#7A4E7A' },
    { id: 'teal', name: '青灰', hex: '#2B7A78' },
    { id: 'sienna', name: '陶褐', hex: '#9A5B3A' },
    { id: 'slate', name: '墨灰', hex: '#4B5563' }
  ],

  questions: [
    // === 感知与思维 (8题) ===
    {
      id: 1,
      chart: 'perception',
      chartLabel: '感知与思维',
      prompt: '提到「冬天」，哪个最接近你的第一印象？',
      options: [
        { dim: '具象感官', text: '冷' },
        { dim: '视觉意象', text: '白色' },
        { dim: '幻想抽象', text: '梦' },
        { dim: '情绪存在', text: '死亡' },
        { dim: '逻辑秩序', text: '年末' },
        { dim: '留白抽离', text: '我不知道' }
      ]
    },
    {
      id: 2,
      chart: 'perception',
      chartLabel: '感知与思维',
      prompt: '描述一场雨，你觉得它的核心是什么？',
      options: [
        { dim: '具象感官', text: '空气里的潮湿和凉意' },
        { dim: '视觉意象', text: '玻璃上的水痕和地上的水洼' },
        { dim: '幻想抽象', text: '哭泣的夏天' },
        { dim: '情绪存在', text: '沉静' },
        { dim: '逻辑秩序', text: '我会被淋湿吗？' },
        { dim: '留白抽离', text: '没什么特别的感觉' }
      ]
    },
    {
      id: 3,
      chart: 'perception',
      chartLabel: '感知与思维',
      prompt: '失眠的时候，你会想到什么',
      options: [
        { dim: '具象感官', text: '困倦的身体和呼吸声' },
        { dim: '视觉意象', text: '天亮时候的太阳' },
        { dim: '幻想抽象', text: '不走动的时间' },
        { dim: '情绪存在', text: '痛' },
        { dim: '逻辑秩序', text: '明天睡不醒了' },
        { dim: '留白抽离', text: '不知道怎么办' }
      ]
    },
    {
      id: 4,
      chart: 'perception',
      chartLabel: '感知与思维',
      prompt: '想象一片没有边际的大海，你心里浮现的是？',
      options: [
        { dim: '具象感官', text: '海风和咸味' },
        { dim: '视觉意象', text: '深蓝与海平线' },
        { dim: '幻想抽象', text: '我不曾拥有的某个假期' },
        { dim: '情绪存在', text: '溺水时的感觉' },
        { dim: '逻辑秩序', text: '潮汐、深度和洋流' },
        { dim: '留白抽离', text: '什么也没想' }
      ]
    },
    {
      id: 5,
      chart: 'perception',
      chartLabel: '感知与思维',
      prompt: '如果你有必杀技，你会怎样命名它？',
      options: [
        { dim: '具象感官', text: '陨石流星' },
        { dim: '视觉意象', text: '凶恶大砍刀' },
        { dim: '幻想抽象', text: '宇宙终结' },
        { dim: '情绪存在', text: '末日地狱' },
        { dim: '逻辑秩序', text: '超级必杀技' },
        { dim: '留白抽离', text: '随便怎么都好' }
      ]
    },
    {
      id: 6,
      chart: 'perception',
      chartLabel: '感知与思维',
      prompt: '你生命的密码是什么？',
      options: [
        { dim: '具象感官', text: '我所感觉到的一切总和' },
        { dim: '视觉意象', text: '回忆' },
        { dim: '幻想抽象', text: '我的意识' },
        { dim: '情绪存在', text: '与宇宙真理相同' },
        { dim: '逻辑秩序', text: 'DNA' },
        { dim: '留白抽离', text: '没有这种密码' }
      ]
    },
    {
      id: 7,
      chart: 'perception',
      chartLabel: '感知与思维',
      prompt: '如果要把一个秘密藏起来，你会藏在哪里？',
      options: [
        { dim: '具象感官', text: '埋进土里或沉到水底' },
        { dim: '视觉意象', text: '写进日记本里' },
        { dim: '幻想抽象', text: '宇宙的尽头' },
        { dim: '情绪存在', text: '以一种从未有过的语言写入历史的缝隙' },
        { dim: '逻辑秩序', text: '加密存进文件夹' },
        { dim: '留白抽离', text: '不藏，反正早晚会忘' }
      ]
    },
    {
      id: 8,
      chart: 'perception',
      chartLabel: '感知与思维',
      prompt: '你做了一场梦。梦里，你坐上电梯，电梯意外停在了「4.5 层」，门外有什么？',
      options: [
        { dim: '具象感官', text: '呼啸的风声、高层落地窗' },
        { dim: '视觉意象', text: '一座光鲜亮丽或者灰蒙蒙的城市' },
        { dim: '幻想抽象', text: '另一个电梯门' },
        { dim: '情绪存在', text: '坠落' },
        { dim: '逻辑秩序', text: '高楼大厦的走廊' },
        { dim: '留白抽离', text: '有什么不重要，因为毕竟是梦' }
      ]
    },

    // === 立场与社会化 (6题) ===
    {
      id: 9,
      chart: 'stance',
      chartLabel: '立场与社会化',
      prompt: '突然获得了让全世界的人都获得幸福的能力，但是你会很痛苦。你会怎么做？',
      options: [
        { dim: '理想利他', text: '我会想尝试建立乌托邦世界' },
        { dim: '现实利己', text: '想办法用这个能力给自己谋取一些实际利益再说' },
        { dim: '掌控秩序', text: '将自己塑造为宗教领袖。' },
        { dim: '混沌观测', text: '我想看看会发生什么。不在乎其他人是否真的幸福。' },
        { dim: '思辨解构', text: '首先，什么是幸福？' },
        { dim: '虚无抽离', text: '我不在乎其他人，也不在乎我自己。' }
      ]
    },
    {
      id: 10,
      chart: 'stance',
      chartLabel: '立场与社会化',
      prompt: '有一台「因果擦除机」，可以抹掉人类历史上任意一件事，代价是所有人都会彻底忘记你也存在过。你会？',
      options: [
        { dim: '理想利他', text: '抹掉一场最大的灾难，被忘记也无所谓' },
        { dim: '现实利己', text: '不按；或者只抹掉曾让我吃亏的那件事' },
        { dim: '掌控秩序', text: '看看能不能利用它给自己搞到更大的利益' },
        { dim: '混沌观测', text: '随便抹掉一件微不足道的小事，看蝴蝶效应会把世界拧成什么样' },
        { dim: '思辨解构', text: '先确认“抹掉因果”本身会不会引发逻辑悖论' },
        { dim: '虚无抽离', text: '先放着，以后再说吧' }
      ]
    },
    {
      id: 11,
      chart: 'stance',
      chartLabel: '立场与社会化',
      prompt: '街头突然出现一座「绝对诚实之塔」，方圆十公里内任何人都无法撒谎。你觉得应该？',
      options: [
        { dim: '理想利他', text: '也许可以妥善利用让世界变好？' },
        { dim: '现实利己', text: '赶紧跑远点保住自己的隐私' },
        { dim: '掌控秩序', text: '把塔围起来当做测谎仪' },
        { dim: '混沌观测', text: '飞速过去看热闹' },
        { dim: '思辨解构', text: '好奇判定标准是“客观事实”，还是“说话者自以为的真话”' },
        { dim: '虚无抽离', text: '不关我事吧' }
      ]
    },
    {
      id: 12,
      chart: 'stance',
      chartLabel: '立场与社会化',
      prompt: '你捡到一枚硬币，正面是「绝对公平」，反面是「绝对自由」，但只能留一面，另一面会从世界消失。你会？',
      options: [
        { dim: '理想利他', text: '留「公平」，至少不该有人生来就被踩在脚下' },
        { dim: '现实利己', text: '选对现在的我更有利的那一面' },
        { dim: '掌控秩序', text: '先把硬币藏起来，决定权在我手里比结果更重要' },
        { dim: '混沌观测', text: '往天上一抛，让运气替全人类选' },
        { dim: '思辨解构', text: '绝对公平和绝对自由本来就会互相吞噬，这硬币本身就是个陷阱' },
        { dim: '虚无抽离', text: '我不关心人类如何' }
      ]
    },
    {
      id: 13,
      chart: 'stance',
      chartLabel: '立场与社会化',
      prompt: '你误入了一座「愿望收集站」，里面堆满了陌生人的愿望。管理员说你可以拿走一个并且实现。你会？',
      options: [
        { dim: '理想利他', text: '挑一个，帮那个人实现它' },
        { dim: '现实利己', text: '选一个涉及到利益的，然后去要挟那个许愿的陌生人' },
        { dim: '掌控秩序', text: '和管理员讨价还价让自己的权力更大些' },
        { dim: '混沌观测', text: '挑一个看起来最离谱的实现试试' },
        { dim: '思辨解构', text: '研究愿望的实现原理' },
        { dim: '虚无抽离', text: '和管理员聊会儿天，四处走走' }
      ]
    },
    {
      id: 14,
      chart: 'stance',
      chartLabel: '立场与社会化',
      prompt: '如果世界上突然出现一种「共情病毒」，感染后所有人都能直接感受到彼此的痛苦和喜悦。你觉得？',
      options: [
        { dim: '理想利他', text: '人们也许可以互相理解？' },
        { dim: '现实利己', text: '赶紧找个没人地方躲起来' },
        { dim: '掌控秩序', text: '这东西很危险，应该立刻建立隔离和管控机制' },
        { dim: '混沌观测', text: '场面一定会彻底失控，我想在旁边围观' },
        { dim: '思辨解构', text: '观察并记录社会的变化' },
        { dim: '虚无抽离', text: '我不关心人类如何' }
      ]
    }
  ]
};

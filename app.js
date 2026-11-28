/* 丸子小食堂 · 应用逻辑（P0 本机原型）
 * 数据存 localStorage；换成云端时只需要替换 load/save 两个函数。
 */
(function () {
  'use strict';

  /* ---------------- 小工具 ---------------- */
  var DAY = 86400000;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var uid = function () { return Math.random().toString(36).slice(2, 8); };
  var now = function () { return Date.now(); };
  var dayKey = function () { return new Date().toISOString().slice(0, 10); };
  var clock = function (sec) {
    sec = Math.max(0, Math.round(sec));
    return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  };
  var ago = function (ts) {
    if (!ts) return '还没做过';
    var d = Math.floor((now() - ts) / DAY);
    if (d <= 0) return '今天';
    if (d === 1) return '昨天';
    if (d < 7) return d + ' 天前';
    if (d < 30) return Math.floor(d / 7) + ' 周前';
    return Math.floor(d / 30) + ' 个月前';
  };
  var hAgo = function (ts) {
    var m = Math.floor((now() - ts) / 60000);
    if (m < 1) return '刚刚';
    if (m < 60) return m + ' 分钟前';
    var h = Math.floor(m / 60);
    if (h < 24) return h + ' 小时前';
    return Math.floor(h / 24) + ' 天前';
  };

  /* ---------------- 视觉常量 ---------------- */
  var PAL = {
    warm:   { a: '#FFE0C7', b: '#FFC49B' },
    red:    { a: '#FFD8CE', b: '#F8AFA1' },
    green:  { a: '#DCEFD6', b: '#AED8A8' },
    blue:   { a: '#D8EAF4', b: '#A6CDE3' },
    yellow: { a: '#FFF1CC', b: '#F5D67F' },
    purple: { a: '#EADFF5', b: '#C9B6E4' }
  };
  var pal = function (k) { return PAL[k] || PAL.warm; };
  var spiceWord = function (n) { return ['', '微辣', '中辣', '特辣'][Math.min(n || 0, 3)]; };

  var IC = {
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3.4" y="4.2" width="17.2" height="15.6" rx="3.2"/><path d="M7.4 9.2h9.2M7.4 12.4h9.2M7.4 15.6h5.6"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.1c-.3 0-.6-.1-.8-.3C6.9 16.4 3.6 13.3 3.6 9.9 3.6 7.2 5.8 5 8.5 5c1.5 0 2.8.7 3.5 1.8C12.7 5.7 14 5 15.5 5c2.7 0 4.9 2.2 4.9 4.9 0 3.4-3.3 6.5-7.6 9.9-.2.2-.5.3-.8.3z"/></svg>',
    basket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.6 9.4h16.8l-1.6 9.3a1.6 1.6 0 0 1-1.6 1.3H6.8a1.6 1.6 0 0 1-1.6-1.3L3.6 9.4z"/><path d="M8.8 9.4 12 4.1l3.2 5.3"/></svg>',
    paw: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><ellipse cx="7.6" cy="9" rx="2" ry="2.3"/><ellipse cx="12" cy="7.1" rx="2" ry="2.3"/><ellipse cx="16.4" cy="9" rx="2" ry="2.3"/><path d="M12 11.8c2.7 0 4.8 2 4.8 4.2 0 1.7-1.5 2.7-3 2.7-1 0-1.3-.4-1.8-.4s-.8.4-1.8.4c-1.5 0-3-1-3-2.7 0-2.2 2.1-4.2 4.8-4.2z"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="11" cy="11" r="6.1"/><path d="m15.6 15.6 3.6 3.6"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4.3 20.8 19.4H3.2L12 4.3z"/><path d="M12 10v4.1M12 16.9v.7"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.6 4.2 4.2L19 7.2"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><circle cx="12" cy="12" r="8.2"/><path d="M12 7.8v4.4l2.9 1.7"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3.6" y="5.2" width="16.8" height="14.6" rx="3"/><path d="M8.2 3.4v3.4M15.8 3.4v3.4M3.6 10.2h16.8"/><circle cx="12" cy="14.8" r="1.2" fill="currentColor" stroke="none"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="m6.8 6.8 10.4 10.4M17.2 6.8 6.8 17.2"/></svg>'
  };

  /* 猫厨师 —— 美短（银灰虎斑）戴厨师帽，全站唯一吉祥物 */
  var MASCOT =
    '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<path d="M15 27 12.8 12.6 24 18.6" fill="#DCDCDA" stroke="#3A312A" stroke-width="2.3" stroke-linejoin="round"/>' +
      '<path d="M49 27 51.2 12.6 40 18.6" fill="#DCDCDA" stroke="#3A312A" stroke-width="2.3" stroke-linejoin="round"/>' +
      '<path d="M16.8 24.2 15.4 16.8 21.4 19.8z" fill="#F0C0C4"/>' +
      '<path d="M47.2 24.2 48.6 16.8 42.6 19.8z" fill="#F0C0C4"/>' +
      '<ellipse cx="32" cy="36.5" rx="19.2" ry="16.6" fill="#E2E2E0" stroke="#3A312A" stroke-width="2.3"/>' +
      '<path d="M26.6 24.4v5M32 22.8v6.6M37.4 24.4v5" stroke="#A2A29F" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M15.6 34.2h4.6M14.8 38.8h4.2M48.4 34.2h-4.6M49.2 38.8h-4.2" stroke="#A2A29F" stroke-width="1.7" stroke-linecap="round"/>' +
      '<circle cx="25.4" cy="35.6" r="3.2" fill="#3A312A"/>' +
      '<circle cx="38.6" cy="35.6" r="3.2" fill="#3A312A"/>' +
      '<circle cx="26.5" cy="34.5" r="1" fill="#FFFFFF"/>' +
      '<circle cx="39.7" cy="34.5" r="1" fill="#FFFFFF"/>' +
      '<path d="M30.9 39.3h2.2l-1.1 1.5z" fill="#E79AA0"/>' +
      '<path d="M32 40.8v1.2" stroke="#3A312A" stroke-width="1.4" stroke-linecap="round"/>' +
      '<path d="M32 42c-.9 1.2-2.1 1.2-3 0M32 42c.9 1.2 2.1 1.2 3 0" stroke="#3A312A" stroke-width="1.4" stroke-linecap="round" fill="none"/>' +
      '<g stroke="#3A312A" stroke-width="1.9" fill="#FFFDF8">' +
        '<rect x="23.2" y="12.4" width="17.6" height="6.4" rx="2.8"/>' +
        '<circle cx="25.4" cy="9.6" r="4.4"/>' +
        '<circle cx="32" cy="8.2" r="4.8"/>' +
        '<circle cx="38.6" cy="9.6" r="4.4"/>' +
      '</g>' +
    '</svg>';

/* 头像：十二生肖 + 可爱动物 + 搞怪/角色 + 长辈
     （奥特曼、动感超人这类没有对应 emoji，见对话里的说明） */
  var AVATARS = [
    /* 十二生肖 */
    '🐭', '🐮', '🐯', '🐰', '🐲', '🐍', '🐴', '🐑', '🐵', '🐔', '🐶', '🐷',
    /* 可爱动物 */
    '🐼', '🦊', '🐱', '🐨', '🐹', '🐸', '🦄', '🦖', '🐙', '🐧', '🦆', '🐳', '🦉', '🦁', '🐢', '🐺',
    /* 搞怪与角色 */
    '👽', '🤖', '🎃', '💀', '🧟', '🦸', '🦹', '🥷', '👺', '👻', '🐒', '🥸',
    /* 长辈 */
    '👵', '👴', '🧓'
  ];
  var AVOID_TAGS = ['辣', '蛋', '海鲜', '花生', '牛肉', '奶', '小麦', '葱', '蒜', '香菜'];

  var CHIPS = [
    { k: 'all', label: '全部' },
    { k: 'quick', label: '20 分钟内' },
    { k: 'main', label: '硬菜' },
    { k: 'soup', label: '汤' },
    { k: 'light', label: '不辣' },
    { k: 'spicy', label: '想吃辣的' },
    { k: 'fav', label: '收藏' }
  ];

  var AISLES = [
    ['蔬菜', '🥬'], ['肉蛋', '🥩'], ['水产', '🐟'], ['豆制品', '🍥'],
    ['主食', '🍚'], ['调料', '🧂'], ['其他', '🧺']
  ];
  /* 规则按顺序匹配，先命中者生效 */
  var AISLE_RULES = [
    { k: '调料', w: ['油', '盐', '糖', '醋', '酱', '酒', '淀粉', '花椒', '八角', '桂皮', '香叶', '蚝油', '生抽', '老抽', '胡椒', '孜然', '芝麻', '咖喱', '豆豉', '泡椒', '豉油'] },
    { k: '水产', w: ['鱼', '虾', '蟹', '贝', '紫菜', '海带'] },
    { k: '豆制品', w: ['豆腐', '豆干', '腐竹', '千张', '豆浆', '豆皮'] },
    { k: '其他', w: ['牛奶', '可乐', '温水', '蜂蜜', '枸杞', '花生米'] },
    { k: '肉蛋', w: ['猪', '牛', '羊', '鸡', '鸭', '蛋', '肉', '排骨', '里脊', '五花', '培根', '火腿'] },
    { k: '主食', w: ['米', '面', '粉丝', '粉条', '馒头', '年糕', '面包', '吐司'] },
    { k: '蔬菜', w: ['番茄', '西红柿', '菜', '瓜', '茄', '椒', '葱', '姜', '蒜', '萝卜', '土豆', '豆角', '四季豆', '玉米', '洋葱', '芹', '菇', '百合', '木耳', '豆芽', '藕', '笋'] }
  ];
  var AISLE_FIX = {
    '干辣椒': '调料', '豆瓣酱': '调料', '甜面酱': '调料', '番茄酱': '调料',
    '泡椒': '调料', '芽菜': '调料', '咖喱块': '调料',
    '大蒜': '蔬菜', '蒜末': '蔬菜', '小葱': '蔬菜', '青蒜': '蔬菜',
    '蒜苔': '蔬菜', '生姜': '蔬菜', '香菜': '蔬菜',
    '甜玉米': '蔬菜', '鲜百合': '蔬菜',
    '内酯豆腐': '豆制品', '老豆腐': '豆制品', '嫩豆腐': '豆制品',
    '细面': '主食', '米饭': '主食', '紫菜': '水产', '虾皮': '水产',
    '牛奶': '其他', '可乐': '其他', '温水': '其他', '花生米': '其他',
    '西兰花': '蔬菜', '蜂蜜': '其他'
  };
  /* 这些不用买，不进采购清单 */
  var SKIP_ING = { '温水': 1, '清水': 1, '凉水': 1, '开水': 1, '热水': 1, '冰块': 1 };

  /* ---------------- 冰箱选料词表 ----------------
   * 这份词表 = 菜谱库主料 ∪ 精选菜主料（已归并同名），共 51 种。
   * 每一个都能真的搜出菜来 —— test/smoke.mjs 会逐条验证，没有死链 */
  var FRIDGE_GROUPS = [
    { k: '蔬菜', e: '🥬', items: ['番茄', '土豆', '胡萝卜', '洋葱', '黄瓜', '白菜', '包菜', '菠菜', '青菜', '生菜', '芹菜', '青椒', '辣椒', '茄子', '冬瓜', '西葫芦', '西兰花', '花菜', '豆角', '豆芽', '莴笋', '木耳', '菌菇', '苦瓜', '空心菜', '蒜苔', '玉米', '白萝卜', '鲜百合'] },
    { k: '肉蛋', e: '🥩', items: ['猪肉', '骨头', '牛肉', '鸡肉', '羊肉', '鸭肉', '鸡蛋', '皮蛋', '腊肠', '香肠', '午餐肉'] },
    { k: '水产', e: '🐟', items: ['鱼', '虾', '紫菜'] },
    { k: '豆制品', e: '🍥', items: ['豆腐'] },
    { k: '主食', e: '🍚', items: ['米', '面食', '方便面', '面包'] },
    { k: '其他', e: '🧺', items: ['牛奶', '花生米', '可乐'] }
  ];

  /* 精选菜里的叫法 → 冰箱词表的叫法 */
  var MAIN_MAP = {
    '五花肉': '猪肉', '猪里脊': '猪肉', '猪肉末': '猪肉', '排骨': '骨头',
    '牛腩': '牛肉', '牛肉末': '牛肉',
    '鸡腿肉': '鸡肉', '鸡中翅': '鸡肉',
    '虾仁': '虾', '虾皮': '虾', '鲈鱼': '鱼',
    '嫩豆腐': '豆腐', '老豆腐': '豆腐', '内酯豆腐': '豆腐',
    '青尖椒': '青椒', '四季豆': '豆角', '西芹': '芹菜', '香菇': '菌菇', '油菜': '青菜',
    '甜玉米': '玉米', '细面': '面食', '米饭': '米'
  };
  /* 厨房默认有的，不算「要备」的门槛 */
  var PANTRY = {
    '小葱': 1, '大葱': 1, '生姜': 1, '大蒜': 1, '蒜末': 1, '青蒜': 1, '香菜': 1, '葱花': 1,
    '蜂蜜': 1, '枸杞': 1
  };

  /* 菜谱库：window.LIBRARY 里每条 [菜名, 主料, 难度, 做法, 厨具, BV号] */
  var LIB = window.LIBRARY || [];
  var LIB_BY_NAME = {};
  LIB.forEach(function (it, i) { it.push(i); LIB_BY_NAME[it[0]] = it; });

  var PAL_KEYS = ['warm', 'red', 'green', 'blue', 'yellow', 'purple'];
  var LIB_EMOJI = {
    '鸡蛋': '🥚', '番茄': '🍅', '土豆': '🥔', '猪肉': '🥩', '五花肉': '🥩', '牛肉': '🥩',
    '牛腩': '🥩', '鸡肉': '🍗', '鸡翅': '🍗', '鱼': '🐟', '虾': '🍤', '虾仁': '🍤',
    '豆腐': '🍥', '茄子': '🍆', '白菜': '🥬', '包菜': '🥬', '菠菜': '🥬',
    '黄瓜': '🥒', '胡萝卜': '🥕', '洋葱': '🧅', '玉米': '🌽', '面食': '🍜',
    '细面': '🍜', '面粉': '🍞', '面包': '🍞', '米饭': '🍚', '米': '🍚',
    '菌菇': '🍄', '香菇': '🍄', '辣椒': '🌶', '骨头': '🦴', '排骨': '🦴',
    '羊肉': '🍖', '鸭肉': '🍗', '牛奶': '🥛', '紫菜': '🍙', '花生米': '🥜'
  };

  /* ---------------- 状态 ---------------- */
  var KEY = 'wanzi.v4';
  var ME_KEY = 'wanzi.me';   // 「我是谁」只存这台设备，不跟云端走
  var S = null;

  function hydrate() {
    var t = now();
    var dishes = window.SEED.dishes.map(function (d) {
      return {
        id: d.id, title: d.title, sub: d.sub, emoji: d.emoji, pal: d.pal,
        tags: d.tags.slice(), time: d.time, level: d.level, serves: d.serves,
        spice: d.spice || 0, allergens: (d.allergens || []).slice(),
        ing: d.ing.map(function (x) { return x.slice(); }),
        steps: d.steps.slice(),
        cooked: d.cooked || 0,
        last: d.lastDays == null ? null : t - d.lastDays * DAY
      };
    });
    var members = window.SEED.members.map(function (m) {
      return {
        id: m.id, name: m.name, emoji: m.emoji, color: m.color,
        avoid: m.avoid.slice(), favs: m.favs.slice()
      };
    });
    var orders = window.SEED.orders.map(function (o) {
      return {
        id: o.id, dish: o.dish, by: o.by, at: t - o.hoursAgo * 3600000,
        status: o.status,
        doneAt: o.status === 'done' ? t - o.hoursAgo * 3600000 : null
      };
    });
    var wishes = window.SEED.wishes.map(function (w) {
      return { id: w.id, dish: w.dish, by: w.by, at: t - w.hoursAgo * 3600000 };
    });
    return {
      v: 4, me: 'm1', members: members, dishes: dishes,
      orders: orders, wishes: wishes, extra: [], checked: {},
      tab: 'home', filter: 'all', daily: [], dailyDate: '',
      searching: false, query: '', fridge: [], fridgeMode: 'pick',
      libQuery: '', libFilter: 'all', favScope: 'all', custom: [], imgMap: {}, updatedAt: 0
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && o.v === 4 && Array.isArray(o.dishes) && o.dishes.length) {
          /* 老存档可能缺后来加的字段 */
          if (typeof o.libQuery !== 'string') o.libQuery = '';
          if (!o.libFilter) o.libFilter = 'all';
          if (!Array.isArray(o.fridge)) o.fridge = [];
          if (typeof o.updatedAt !== 'number') o.updatedAt = 0;
          if (!Array.isArray(o.custom)) o.custom = [];
          if (!o.imgMap || typeof o.imgMap !== 'object') o.imgMap = {};
          return o;
        }
      }
    } catch (e) { /* 隐私模式等，忽略 */ }
    return hydrate();
  }

  /* 首次拉取成功之前不许推：否则这台设备的初始数据会把全家的覆盖掉 */
  var cloudReady = false;
  var cloudSyncOnce = null;
  var brandTaps = 0, brandTapAt = 0;
  var formId = null, formImg = '';

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 忽略 */ }
    if (window.CLOUD && window.CLOUD.on && cloudReady) window.CLOUD.push(S);
  }

  /* 维护用：清空本机 + 云端，回到初始状态（只有隐藏手势能调） */
  function resetAll() {
    try { localStorage.removeItem(KEY); } catch (e) { /* 忽略 */ }
    S = hydrate();
    migrateFamily();
    render();
    if (window.CLOUD && window.CLOUD.on && window.CLOUD.drop) {
      window.CLOUD.drop().then(function () { window.CLOUD.now(S); });
    }
    toast('已经重来一遍');
  }

  /* 换成云端的版本（家人改过就套用过来）
   * 注意：tab / 筛选 / 搜索 / 冰箱选料这些是「这台设备正看着哪儿」，不跟云端走，
   * 否则你在看采购、家人一改动，你就会被拽到他那页去 */
  function adoptRemote(remote) {
    var p = remote && remote.payload;
    if (!p || p.v !== 4 || !Array.isArray(p.dishes)) return false;
    var ui = {
      tab: S.tab || 'home', filter: S.filter || 'all',
      searching: !!S.searching, query: S.query || '',
      fridge: Array.isArray(S.fridge) ? S.fridge : [], fridgeMode: S.fridgeMode || 'pick',
      libQuery: S.libQuery || '', libFilter: S.libFilter || 'all', favScope: S.favScope || 'all',
      me: localMe() || S.me
    };
    p.updatedAt = remote.updatedAt || 0;
    S = p;
    S.tab = ui.tab; S.filter = ui.filter; S.searching = ui.searching;
    S.query = ui.query; S.fridge = ui.fridge; S.fridgeMode = ui.fridgeMode;
    S.libQuery = ui.libQuery; S.libFilter = ui.libFilter; S.favScope = ui.favScope; S.me = ui.me;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 忽略 */ }
    return true;
  }

  function dish(id) {
    for (var i = 0; i < S.dishes.length; i++) if (S.dishes[i].id === id) return S.dishes[i];
    var cu = S.custom || [];
    for (var j = 0; j < cu.length; j++) if (cu[j].id === id) return cu[j];
    return null;
  }
  function member(id) {
    for (var i = 0; i < S.members.length; i++) if (S.members[i].id === id) return S.members[i];
    return null;
  }
  function me() { return member(S.me) || S.members[0]; }

  /* 本机身份：不随云端同步，换设备要重新选 */
  function localMe() {
    try { return localStorage.getItem(ME_KEY) || ''; } catch (e) { return ''; }
  }
  function setLocalMe(id) {
    try { localStorage.setItem(ME_KEY, id); } catch (e) { /* 忽略 */ }
    S.me = id;
  }

  /* 进门先问「你是谁」；也用来随手换人 */
  function showWho(first) {
    $('#layer').innerHTML =
      '<div class="who-gate"' + (first ? '' : ' data-act="close-layer"') + '></div>' +
      '<article class="sheet who-sheet">' +
        '<div class="who-head">' +
          '<div class="logo-chip">' + MASCOT + '</div>' +
          '<h3>' + (first ? '你是谁呀？' : '换成谁用') + '</h3>' +
          '<p>' + (first ? '点一下自己的名字，这台手机就记住你了' : '只改这台手机，家人的设备不受影响') + '</p>' +
        '</div>' +
        '<div class="who-grid">' + S.members.map(function (m) {
          return '<button class="who-card' + (m.id === S.me ? ' on' : '') +
            '" data-act="pick-me" data-id="' + m.id + '">' +
            '<span class="avatar" style="--c:' + m.color + '">' + m.emoji + '</span>' +
            '<strong>' + esc(m.name) + '</strong></button>';
        }).join('') + '</div>' +
      '</article>';
    document.body.classList.add('lock');
  }
  function isFav(id) {
    var m = me();
    return !!(m && m.favs.indexOf(id) >= 0);
  }

  /* ---------------- 菜谱库 ↔ 菜品 ----------------
   * 精选菜有完整做法；菜谱库的菜只有主料 + 视频教程，
   * 用 lib-<序号> 当 id，这样点菜 / 采购汇总 / 详情页都能复用同一套逻辑 */
  function libItem(id) {
    var s = String(id);
    if (s.indexOf('lib-') !== 0) return null;
    return LIB[Number(s.slice(4))] || null;
  }

  var ALLERGEN_RULES = [
    ['辣', ['辣椒', '小米椒', '花椒', '泡椒', '豆瓣酱', '火锅底料', '辣椒油', '藤椒']],
    ['海鲜', ['虾', '鱼', '紫菜', '蟹', '贝', '海带', '鱿鱼']],
    ['蛋', ['鸡蛋', '皮蛋', '鸭蛋', '咸蛋', '蛋液']],
    ['花生', ['花生']],
    ['牛肉', ['牛肉', '牛腩', '肥牛']],
    ['奶', ['牛奶', '淡奶油', '黄油', '酸奶', '芝士', '奶酪']],
    ['小麦', ['面粉', '面食', '细面', '方便面', '面包', '河粉', '米粉', '烧卖皮', '山东煎饼', '面筋']]
  ];

  function inferAllergens(names) {
    return ALLERGEN_RULES.filter(function (r) {
      return names.some(function (n) {
        return r[1].some(function (w) { return n.indexOf(w) >= 0; });
      });
    }).map(function (r) { return r[0]; });
  }

  function inferSpice(names) {
    var hot = ['辣椒', '小米椒', '花椒', '泡椒', '火锅底料', '豆瓣酱', '藤椒'];
    return names.some(function (n) {
      return hot.some(function (w) { return n.indexOf(w) >= 0; });
    }) ? 2 : 0;
  }

  function libToDish(it) {
    if (!it) return null;
    var stuff = it[1];
    var emoji = '🍲';
    for (var i = 0; i < stuff.length; i++) {
      if (LIB_EMOJI[stuff[i]]) { emoji = LIB_EMOJI[stuff[i]]; break; }
    }
    var h = 0;
    for (var j = 0; j < it[0].length; j++) h = (h * 31 + it[0].charCodeAt(j)) % 9973;
    /* 有 HowToCook 的文字做法就用它，没有就还是只有视频 */
    var extra = (window.STEPS_EXTRA || {})[it[0]];
    return {
      id: 'lib-' + it[6],
      title: it[0],
      sub: [it[2], it[4]].filter(Boolean).join(' · ') || '菜谱库',
      emoji: emoji,
      pal: PAL_KEYS[h % PAL_KEYS.length],
      tags: it[3] ? [it[3]] : [],
      time: 0,
      level: it[2] || '',
      serves: 0,
      spice: inferSpice(stuff),
      allergens: inferAllergens(stuff),
      ing: (extra && extra.ing && extra.ing.length) ? extra.ing : stuff.map(function (n) { return [n, '适量']; }),
      steps: (extra && extra.steps) ? extra.steps : [],
      video: it[5] || '',
      tools: it[4] || '',
      method: it[3] || '',
      cooked: 0,
      last: null,
      fromLib: true
    };
  }

  function resolveDish(id) {
    var d = dish(id);
    if (d) return d;
    return libToDish(libItem(id));
  }

  /* 这道菜「真正需要备」的主料：去掉调料、葱姜蒜 */
  function mainReq(d) {
    if (d.fromLib) return d.ing.map(function (x) { return x[0]; });
    var out = [], seen = {};
    d.ing.forEach(function (x) {
      var n = x[0];
      if (PANTRY[n] || SKIP_ING[n] || aisleOf(n) === '调料') return;
      var k = MAIN_MAP[n] || n;
      if (!seen[k]) { seen[k] = 1; out.push(k); }
    });
    return out;
  }

  /* 冰箱反查：给我现有的食材，列出能做的菜 */
  function fridgeMatch(sel) {    var set = {};
    sel.forEach(function (n) { set[n] = 1; });
    var out = [];
    function consider(d, kind) {
      var req = mainReq(d);
      if (!req.length) return;
      var hit = 0, miss = [];
      req.forEach(function (n) { if (set[n]) hit++; else miss.push(n); });
      if (!hit || miss.length > 3) return;
      out.push({ d: d, kind: kind, hit: hit, miss: miss, total: req.length });
    }
    S.dishes.forEach(function (d) { consider(d, 'curated'); });
    (S.custom || []).forEach(function (d) { consider(d, 'user'); });
    LIB.forEach(function (it) { consider(libToDish(it), 'lib'); });
    /* 缺得少的优先；一样缺时自家的精选菜排前面（有完整做法）；
       再按用上了你多少样食材排，最后按菜名 */
    out.sort(function (a, b) {
      if (a.miss.length !== b.miss.length) return a.miss.length - b.miss.length;
      var ac = a.kind === 'curated' ? 0 : 1;
      var bc = b.kind === 'curated' ? 0 : 1;
      if (ac !== bc) return ac - bc;
      if (a.hit !== b.hit) return b.hit - a.hit;
      return a.d.title.localeCompare(b.d.title, 'zh-Hans-CN');
    });
    return out;
  }

  /* ---------------- 派生数据 ---------------- */
  function daysSince(d) { return d.last ? (now() - d.last) / DAY : null; }

  /* 卡片角标：说人话，不用电影词 */
  function ticketFor(d) {
    if (d.cooked === 0) return '未尝试';
    var dd = daysSince(d);
    if (dd != null && dd < 7) return '刚做过';
    if (d.cooked >= 10) return '招牌';
    return '常做';
  }

  function warnings(d) {
    var out = [];
    S.members.forEach(function (m) {
      var hits = (m.avoid || []).filter(function (t) {
        if (t === '辣') return d.spice >= 2 || (d.allergens || []).indexOf('辣') >= 0;
        return (d.allergens || []).indexOf(t) >= 0;
      });
      if (hits.length) out.push(m.emoji + ' ' + m.name + ' 不吃' + hits.join('、'));
    });
    return out;
  }

  function familyAvoids(tag) {
    return S.members.some(function (m) {
      if (tag === '辣') return m.avoid.indexOf('辣') >= 0;
      return m.avoid.indexOf(tag) >= 0;
    });
  }

  function scoreDish(d) {
    var dd = daysSince(d);
    var s = 0;
    s += Math.min(dd == null ? 30 : dd, 30) / 12;
    s += 2 / (1 + d.cooked / 3);
    if (dd != null && dd < 3) s -= 1.5;
    if (d.spice >= 2 && familyAvoids('辣')) s -= 0.8;
    var wd = new Date().getDay();
    if (d.time > 60 && wd >= 1 && wd <= 5) s -= 0.35;
    return s;
  }

  function ensureDaily(force) {
    var k = dayKey();
    if (!force && S.dailyDate === k && (S.daily || []).length >= 8) return;
    S.daily = pickRecommend(8).map(function (d) { return d.id; });
    S.dailyDate = k;
    save();
  }

  function matchFilter(d) {
    var f = S.filter;
    if (f === 'all') return true;
    if (f === 'quick') return d.time <= 20;
    if (f === 'main') return d.tags.indexOf('硬菜') >= 0;
    if (f === 'soup') return d.tags.indexOf('汤') >= 0;
    if (f === 'light') return d.spice === 0;
    if (f === 'spicy') return d.spice >= 2;
    if (f === 'fav') {
      return S.members.some(function (m) { return m.favs.indexOf(d.id) >= 0; });
    }
    return true;
  }

  function visibleDishes() {
    var q = (S.query || '').trim();
    var list = S.dishes.filter(function (d) {
      if (!matchFilter(d)) return false;
      if (!q) return true;
      return (d.title + d.sub + d.tags.join('')).indexOf(q) >= 0;
    });
    list.sort(function (a, b) { return b.cooked - a.cooked; });
    return list;
  }

  /* ---------------- 采购清单聚合 ---------------- */
  function splitQty(q) {
    var m = String(q).match(/^([\d.]+)\s*(.*)$/);
    if (m) return { num: parseFloat(m[1]), unit: m[2] || '' };
    if (/^半/.test(q)) return { num: 0.5, unit: q.slice(1) };
    return null;
  }

  function aisleOf(name) {
    if (AISLE_FIX[name]) return AISLE_FIX[name];
    for (var i = 0; i < AISLE_RULES.length; i++) {
      var r = AISLE_RULES[i];
      for (var j = 0; j < r.w.length; j++) {
        if (name.indexOf(r.w[j]) >= 0) return r.k;
      }
    }
    return '其他';
  }

  function shoppingData() {
    var map = new Map();
    function push(name, qty, extraId) {
      if (!name || SKIP_ING[name]) return;
      if (!map.has(name)) {
        map.set(name, { name: name, num: 0, unit: '', raws: [], dishes: 0, extraId: null });
      }
      var e = map.get(name);
      if (extraId) { e.extraId = extraId; return; }
      e.dishes++;
      var p = splitQty(qty);
      if (p && p.unit) {
        if (!e.unit || e.unit === p.unit) { e.unit = p.unit; e.num += p.num; }
        else e.raws.push(qty);
      } else if (p) {
        e.num += p.num;
      } else {
        e.raws.push(qty);
      }
    }
    S.orders.filter(function (o) { return o.status === 'open'; }).forEach(function (o) {
      var d = resolveDish(o.dish);
      if (!d) return;
      d.ing.forEach(function (x) { push(x[0], x[1]); });
    });
    S.extra.forEach(function (x) { push(x.name, x.qty, x.id); });

    var groups = {};
    map.forEach(function (e) {
      var k = aisleOf(e.name);
      (groups[k] = groups[k] || []).push(e);
    });
    return groups;
  }

  function qtyText(e) {
    var parts = [];
    if (e.num > 0) parts.push(Math.round(e.num * 100) / 100 + (e.unit || ''));
    if (e.raws.length) parts.push(e.raws.join(' + '));
    return parts.length ? parts.join(' + ') : '适量';
  }

  function cartStats() {
    var g = shoppingData(), all = [], done = 0;
    Object.keys(g).forEach(function (k) {
      g[k].forEach(function (e) {
        all.push(e);
        if (S.checked[k + '|' + e.name]) done++;
      });
    });
    return { total: all.length, done: done };
  }

  /* ---------------- 交互动作 ---------------- */
  function wantDish(id, byId) {
    var d = resolveDish(id);
    if (!d) return;
    if (S.orders.some(function (o) { return o.dish === id && o.status === 'open'; })) {
      toast('这道已经在待做里了');
      return;
    }
    S.orders.push({ id: 'o' + uid(), dish: id, by: byId || S.me, at: now(), status: 'open', doneAt: null });
    var m = me();
    if (m && m.favs.indexOf(id) < 0) m.favs.push(id);
    save();
    toast('已加入待做，采购清单也更新了');
    render();
  }

  /* 许愿：放进愿望清单（可取消） */
  function toggleWish(id) {
    var i = -1;
    for (var k = 0; k < S.wishes.length; k++) {
      if (S.wishes[k].dish === id && S.wishes[k].by === S.me) { i = k; break; }
    }
    if (i >= 0) {
      S.wishes.splice(i, 1);
      save();
      toast('从愿望清单拿掉了');
      return false;
    }
    S.wishes.push({ id: 'w' + uid(), dish: id, by: S.me, at: now() });
    save();
    toast('放进愿望清单了，等有空再做');
    return true;
  }

  /* 待做单：删除 / 放回愿望清单 */
  function dropOrder(orderId, toWish) {
    var idx = -1, o = null;
    for (var i = 0; i < S.orders.length; i++) {
      if (S.orders[i].id === orderId) { idx = i; o = S.orders[i]; break; }
    }
    if (idx < 0) return;
    S.orders.splice(idx, 1);
    if (toWish) {
      var already = S.wishes.some(function (w) { return w.dish === o.dish; });
      if (!already) {
        S.wishes.push({ id: 'w' + uid(), dish: o.dish, by: o.by, at: now() });
      }
    }
    save();
    render();
    toast(toWish ? '已放回愿望清单' : '删掉了');
  }

  function markDone(id) {
    var d = resolveDish(id);
    if (!d) return;
    d.cooked = (d.cooked || 0) + 1;
    d.last = now();
    var o = null;
    for (var i = 0; i < S.orders.length; i++) {
      if (S.orders[i].dish === id && S.orders[i].status === 'open') { o = S.orders[i]; break; }
    }
    if (o) { o.status = 'done'; o.doneAt = now(); }
    save();
  }

  function addIngredients(id) {
    var d = dish(id);
    if (!d) return;
    var g = shoppingData(), have = {};
    Object.keys(g).forEach(function (k) {
      g[k].forEach(function (e) { have[e.name] = true; });
    });
    var added = 0;
    d.ing.forEach(function (x) {
      if (have[x[0]] || SKIP_ING[x[0]]) return;
      S.extra.push({ id: 'e' + uid(), name: x[0], qty: x[1] });
      added++;
    });
    save();
    toast(added ? ('加了 ' + added + ' 样食材') : '这些食材清单里已经有了');
    if (S.tab === 'cart') render();
  }

  function toggleFav(id) {
    var m = me();
    if (!m) return;
    var i = m.favs.indexOf(id);
    if (i >= 0) { m.favs.splice(i, 1); toast('取消了收藏'); }
    else { m.favs.push(id); toast('收藏了，家人都能看到'); }
    save();
    render();
    return i < 0;
  }

  function addExtra() {
    var el = $('#extra-input');
    if (!el) return;
    var v = el.value.trim();
    if (!v) return;
    var m = v.match(/^(.+?)\s+([\d.]+.*)$/);
    S.extra.push({ id: 'e' + uid(), name: m ? m[1] : v, qty: m ? m[2] : '适量' });
    save();
    el.value = '';
    render();
    toast('加进清单了');
  }

  function addWish() {
    var el = $('#wish-input');
    if (!el) return;
    var v = el.value.trim();
    if (!v) return;
    S.wishes.push({ id: 'w' + uid(), title: v, by: S.me, at: now() });
    save();
    el.value = '';
    render();
    toast('记下了，等你录菜谱');
  }

  /* ---------------- 吐司 ---------------- */
  var toastTimer = null;
  function toast(msg) {
    var old = $$('.toast');
    old.forEach(function (n) { n.remove(); });
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    document.body.appendChild(el);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.add('out');
      setTimeout(function () { el.remove(); }, 240);
    }, 1900);
  }

  /* ---------------- 渲染：顶栏 / 导航 ---------------- */
  function topbarHTML(sub) {
    var d = new Date();
    return '' +
      '<header class="topbar">' +
        '<div class="top-row">' +
          '<div class="brand" data-act="brand-tap">' +
            '<div class="logo-chip">' + MASCOT + '</div>' +
            '<div><h1>丸子小食堂</h1><p>' + esc(sub) + '</p></div>' +
          '</div>' +
        '</div>' +
        '<div class="head-line">' +
          '<span class="dl-date">' + IC.cal +
            '<b>' + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日</b>' +
            '<em>' + WEEK[d.getDay()] + '</em></span>' +
          '<span class="dl-clock">' +
            '<svg class="dl-mini" viewBox="0 0 24 24">' +
              '<circle cx="12" cy="12" r="9.2" fill="#FFFDF8" stroke="currentColor" stroke-width="1.7"/>' +
              '<line id="clk-h" x1="12" y1="12" x2="12" y2="7.4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
              '<line id="clk-m" x1="12" y1="12" x2="12" y2="5.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>' +
              '<circle cx="12" cy="12" r="1.1" fill="currentColor"/>' +
            '</svg>' +
            '<b id="dl-time">' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + '</b>' +
          '</span>' +
          '<span class="head-act">' +
            '<button class="who-chip" data-act="who" aria-label="换成谁用">' + (me() ? me().emoji : '🙂') + '</button>' +
            '<button class="icon-btn" data-act="toggle-search" aria-label="搜索">' + IC.search + '</button>' +
          '</span>' +
        '</div>' +
      '</header>';
  }

  function renderTabbar() {
    var openCount = S.orders.filter(function (o) { return o.status === 'open'; }).length;
    var st = cartStats();
    var left = st.total - st.done;
    var tabs = [
      { k: 'home', label: '菜单', icon: 'menu', badge: 0, calm: 0 },
      { k: 'want', label: '想吃', icon: 'heart', badge: openCount, calm: 0 },
      { k: 'cart', label: '采购', icon: 'basket', badge: left, calm: 1 },
      { k: 'us', label: '我们', icon: 'paw', badge: 0, calm: 0 }
    ];
    $('#nav').innerHTML = tabs.map(function (t) {
      return '<button class="tab' + (S.tab === t.k ? ' on' : '') + '" data-tab="' + t.k + '">' +
        (t.badge ? '<span class="badge' + (t.calm ? ' calm' : '') + '">' + (t.badge > 99 ? '99+' : t.badge) + '</span>' : '') +
        IC[t.icon] + '<span>' + t.label + '</span></button>';
    }).join('');
  }

  /* ---------------- 渲染：卡片 ---------------- */
  function posterCard(d) {
    var p = pal(d.pal);
    var favMark = S.members.some(function (m) { return m.favs.indexOf(d.id) >= 0; });
    var meta = d.time + ' 分钟' + (d.spice ? ' · ' + spiceWord(d.spice) : '');
    return '<button class="poster" data-dish="' + d.id + '" style="--a:' + p.a + ';--b:' + p.b + '">' +
      '<span class="poster-img">' +
        '<span class="ticket">' + esc(ticketFor(d)) + '</span>' +
        (favMark ? '<span class="fav">♥</span>' : '') +
        (imgTag(d, 'poster-photo') || ('<span class="plate"><span class="food">' + d.emoji + '</span></span>')) +
      '</span>' +
      '<span class="poster-txt"><strong>' + esc(d.title) + '</strong><em>' + esc(meta) + '</em></span>' +
    '</button>';
  }

  function heroCard(d) {
    var p = pal(d.pal);
    return '<button class="hero" data-dish="' + d.id + '" style="--a:' + p.a + ';--b:' + p.b + '">' +
      '<span class="hero-txt">' +
        '<span class="hero-tag">换换口味</span>' +
        '<strong>' + esc(d.title) + '</strong>' +
        '<span>' + d.time + ' 分钟 · ' + d.serves + ' 人份 · ' + esc(d.level) + '</span>' +
        '<em class="hero-cta">看看怎么做 ›</em>' +
      '</span>' +
      '<span class="hero-food">' + d.emoji + '</span>' +
    '</button>';
  }

  function emptyHTML(title, text) {
    return '<div class="empty">' + MASCOT +
      '<strong>' + esc(title) + '</strong><p>' + esc(text) + '</p></div>';
  }

  /* ---------------- 页面：菜单 ---------------- */
  function gridInner() {
    var list = visibleDishes();
    if (!list.length) {
      return emptyHTML('翻遍片库也没找到', '换个词试试，或者去「想吃」里记一笔，等录进菜谱');
    }
    return '<div class="grid">' + list.map(posterCard).join('') + '</div>';
  }

  function renderHome() {
    ensureDaily();
    var openCount = S.orders.filter(function (o) { return o.status === 'open'; }).length;
    var bdays = bdayMembers();
    var sub = bdays.length
      ? ('今天是 ' + bdays[0].name + ' 的生日 🎂')
      : (openCount ? ('今天有 ' + openCount + ' 单在等') : '今天想吃点什么？');

    if (S.searching) {
      $('#view').innerHTML = topbarHTML(sub) +
        '<div class="searchbar">' + IC.search +
          '<input id="q" type="search" placeholder="找一道菜，比如 番茄" value="' + esc(S.query) + '">' +
          '<button class="muted" data-act="toggle-search" style="font-size:12px">取消</button>' +
        '</div>' +
        '<div id="gridwrap">' + gridInner() + '</div>' +
        '<div id="libwrap">' + searchLibHTML() + '</div>';
      return;
    }

    var daily = (S.daily || []).map(resolveDish).filter(Boolean);
    $('#view').innerHTML = topbarHTML(sub) +
      bdayBannerHTML(bdays) +
      '<button class="fridge-entry" data-act="open-finder">' +
        '<span class="fe-ico">🧭</span>' +
        '<span class="fe-txt"><strong>找菜 / 加菜</strong>' +
          '<em>看冰箱里有什么、翻全部菜品、或自己加一道</em></span>' +
        '<span class="fe-arrow">›</span>' +
      '</button>' +
      seasonPanelHTML() +
      '<section class="sec rec-sec">' +
        '<div class="sec-head"><h2>今日推荐</h2>' +
          '<button class="ghost" data-act="reroll">换一批 ↻</button></div>' +
        '<div class="grid">' + daily.map(posterCard).join('') + '</div>' +
        '<p class="rec-tip">从 ' + (LIB.length + S.dishes.length) + ' 道菜里按「最近没做 + 当季」挑的</p>' +
      '</section>';
    tickClock();
  }

  function refreshGrid() {
    var el = $('#gridwrap');
    if (el) el.innerHTML = gridInner();
    var lw = $('#libwrap');
    if (lw) lw.innerHTML = searchLibHTML();
  }

  /* ---------------- 页面：想吃 ---------------- */
  function orderRow(o) {
    var d = resolveDish(o.dish);
    if (!d) return '';
    var p = pal(d.pal);
    var m = member(o.by);
    return '<div class="order-wrap">' +
      '<div class="order-actions">' +
        '<button class="act-wish" data-act="order-wish" data-id="' + o.id + '">放回愿望</button>' +
        '<button class="act-del" data-act="order-del" data-id="' + o.id + '">删除</button>' +
      '</div>' +
      '<div class="row order-row" data-dish="' + d.id + '">' +
        '<div class="row-thumb" style="--a:' + p.a + ';--b:' + p.b + '">' + d.emoji + '</div>' +
        '<div class="row-main">' +
          '<strong>' + esc(d.title) + '</strong>' +
          '<span>' + esc(m ? m.emoji + ' ' + m.name : '家人') + ' 点的 · ' + hAgo(o.at) + '</span>' +
        '</div>' +
        '<div class="row-act">' +
          '<button class="pill solid" data-act="start-cook" data-dish="' + d.id + '">开做</button>' +
          '<button class="order-more" data-act="order-more" aria-label="更多">⋯</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* 全家收藏的菜 */
  function favScope() { return S.favScope === 'mine' ? 'mine' : 'all'; }

  function favList(scope) {
    var onlyMine = scope === 'mine';
    var map = {}, out = [];
    S.members.forEach(function (m) {
      if (onlyMine && m.id !== S.me) return;
      (m.favs || []).forEach(function (id) {
        var d = resolveDish(id);
        if (!d) return;
        if (!map[id]) { map[id] = { d: d, who: [] }; out.push(map[id]); }
        map[id].who.push(m);
      });
    });
    return out;
  }

  /* 收藏人显示成「我、妈妈」 */
  function whoLabel(who) {
    return who.map(function (m) { return m.id === S.me ? '我' : m.name; }).join('、');
  }

  function wishRow(w) {
    var d = w.dish ? resolveDish(w.dish) : null;
    var m = member(w.by);
    if (!d) {
      return '<div class="row">' +
        '<div class="row-thumb" style="--a:#F1E8DA;--b:#E4D7C3">🍽</div>' +
        '<div class="row-main">' +
          '<strong>' + esc(w.title || '') + '</strong>' +
          '<span>' + esc(m ? m.name : '家人') + ' 想吃的 · 还没录菜谱</span>' +
        '</div>' +
        '<div class="row-act"><button class="pill line icon" data-act="del-wish" data-id="' + w.id + '">✕</button></div>' +
      '</div>';
    }
    var p = pal(d.pal);
    return '<div class="row" data-dish="' + d.id + '">' +
      '<div class="row-thumb" style="--a:' + p.a + ';--b:' + p.b + '">' + d.emoji + '</div>' +
      '<div class="row-main">' +
        '<strong>' + esc(d.title) + '</strong>' +
        '<span>' + esc(m ? m.name : '家人') + ' 想吃的 · ' + d.time + ' 分钟</span>' +
      '</div>' +
      '<div class="row-act">' +
        '<button class="pill solid" data-act="want" data-dish="' + d.id + '">点这道</button>' +
        '<button class="pill line icon" data-act="del-wish" data-id="' + w.id + '">✕</button>' +
      '</div>' +
    '</div>';
  }

  function renderWant() {
    var open = S.orders.filter(function (o) { return o.status === 'open'; })
      .sort(function (a, b) { return b.at - a.at; });
    var done = S.orders.filter(function (o) { return o.status === 'done'; })
      .sort(function (a, b) { return (b.doneAt || b.at) - (a.doneAt || a.at); }).slice(0, 4);
    var wishes = S.wishes.slice().sort(function (a, b) { return b.at - a.at; });
    var allFavs = favList('all');
    var mineFavs = favList('mine');
    var favs = favScope() === 'mine' ? mineFavs : allFavs;

    $('#view').innerHTML = topbarHTML('点菜的人躺着，做饭的人站着') +
      '<section class="sec">' +
        '<div class="sec-head"><h2>待做</h2><span class="muted">' + open.length + ' 单</span></div>' +
        (open.length
          ? '<div class="list">' + open.map(orderRow).join('') + '</div>' +
            '<p class="swipe-tip">← 左滑一行可以「放回愿望」或直接删除</p>'
          : emptyHTML('还没人点菜', '去菜单挑一道，点「我想吃这道」就会出现一单')) +
      '</section>' +
      '<section class="sec">' +
        '<div class="sec-head"><h2>愿望清单</h2><span class="muted">' + wishes.length + ' 条</span></div>' +
        '<div class="add-row" style="margin-bottom:10px">' +
          '<input id="wish-input" type="text" placeholder="想吃什么？写下来" maxlength="18">' +
          '<button class="pill solid" data-act="add-wish">记一笔</button>' +
        '</div>' +
        (wishes.length ? '<div class="list">' + wishes.map(wishRow).join('') + '</div>'
                       : emptyHTML('愿望清单是空的', '想吃的新菜先记这里，不占今天的胃')) +
      '</section>' +
      '<section class="sec">' +
        '<div class="sec-head"><h2>收藏</h2>' +
          '<div class="seg">' +
            '<button class="' + (favScope() === 'all' ? 'on' : '') + '" data-act="fav-scope" data-s="all">全家 ' + allFavs.length + '</button>' +
            '<button class="' + (favScope() === 'mine' ? 'on' : '') + '" data-act="fav-scope" data-s="mine">我的 ' + mineFavs.length + '</button>' +
          '</div></div>' +
        (favs.length
          ? favs.map(function (f) {
              var p = pal(f.d.pal);
              return '<button class="fav-row" data-act="fridge-open" data-id="' + f.d.id + '">' +
                '<span class="row-thumb" style="--a:' + p.a + ';--b:' + p.b + '">' + f.d.emoji + '</span>' +
                '<span class="row-main"><strong>' + esc(f.d.title) + '</strong>' +
                  '<span>' + esc(whoLabel(f.who)) + ' 收藏</span></span>' +
                '<span class="fav-who">' + f.who.map(function (m) { return m.emoji; }).join('') + '</span>' +
              '</button>';
            }).join('')
          : emptyHTML(favScope() === 'mine' ? '你还没收藏过' : '还没有人收藏', '点开一道菜，左下角点心形就收藏了')) +
      '</section>' +
      (done.length ? '<section class="sec">' +
        '<div class="sec-head"><h2>最近做过</h2><span class="muted">' + done.length + ' 道</span></div>' +
        '<div class="list">' + done.map(function (o) {
          var d = resolveDish(o.dish);
          if (!d) return '';
          var p = pal(d.pal);
          return '<div class="row" data-dish="' + d.id + '">' +
            '<div class="row-thumb" style="--a:' + p.a + ';--b:' + p.b + '">' + d.emoji + '</div>' +
            '<div class="row-main"><strong>' + esc(d.title) + '</strong>' +
              '<span>' + ago(o.doneAt || o.at) + ' 做的 · 一共做过 ' + d.cooked + ' 次</span></div>' +
          '</div>';
        }).join('') + '</div>' +
      '</section>' : '');
  }

  /* ---------------- 页面：采购 ---------------- */
  function renderCart() {
    var groups = shoppingData();
    var st = cartStats();
    var pct = st.total ? Math.round(st.done / st.total * 100) : 0;

    var body = '';
    AISLES.forEach(function (a) {
      var list = groups[a[0]];
      if (!list || !list.length) return;
      body += '<div class="group">' +
        '<div class="group-head">' + a[1] + ' ' + a[0] + ' · ' + list.length + '</div>' +
        list.map(function (e) {
          var k = a[0] + '|' + e.name;
          var on = !!S.checked[k];
          return '<button class="check-row' + (on ? ' on' : '') + '" data-act="toggle-check" data-key="' + esc(k) + '">' +
            '<span class="box">' + IC.check + '</span>' +
            '<span class="nm">' + esc(e.name) + '</span>' +
            '<span class="qt">' + esc(qtyText(e)) + '</span>' +
            (e.extraId ? '<span class="qt" data-act="del-extra" data-id="' + e.extraId + '" style="color:#C9B8A8;padding:0 2px">✕</span>' : '') +
          '</button>';
        }).join('') +
      '</div>';
    });

    $('#view').innerHTML = topbarHTML('买菜不用再跑第二趟') +
      '<div class="progress-card">' +
        '<div class="progress-top"><strong>' + (st.total ? '已买 ' + st.done + ' / ' + st.total + ' 样' : '清单空着') + '</strong>' +
          '<span>' + (st.total ? pct + '%' : '去菜单点几道菜') + '</span></div>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
      '</div>' +
      '<div class="add-row">' +
        '<input id="extra-input" type="text" placeholder="顺手要买？比如 牛奶 1L" maxlength="18">' +
        '<button class="pill solid" data-act="add-extra">加上</button>' +
      '</div>' +
      (st.total ? body + '<button class="danger-link" data-act="clear-checked">清空所有勾选</button>'
                : emptyHTML('还没有要买的', '点菜之后，食材会自动汇总到这里，按超市分区排好')) +
      '<div style="height:20px"></div>';
  }

  /* ---------------- 页面：我们 ---------------- */
  function memberCard(m) {
    var tags = (m.avoid || []).map(function (t) {
      return '<span class="tag stop">不吃' + esc(t) + '</span>';
    }).join('');
    if (!tags) tags = '<span class="tag">不忌口</span>';
    if (m.bday) {
      var days = daysToBday(m);
      tags += '<span class="tag bday-tag">' + esc(bdayLabel(m.bday)) +
        (days === 0 ? ' · 今天' : (days > 0 && days <= 30 ? ' · ' + days + ' 天后' : '')) + '</span>';
    }
    return '<button class="member-card" data-member="' + m.id + '">' +
      '<span class="avatar" style="--c:' + m.color + '">' + m.emoji + '</span>' +
      '<span class="member-main">' +
        '<strong>' + esc(m.name) + (m.id === S.me ? '<i>我</i>' : '') + '</strong>' +
        '<span class="tags">' + tags + '<span class="tag">收藏 ' + m.favs.length + '</span></span>' +
      '</span>' +
    '</button>';
  }

  function renderUs() {
    var cloudOn = !!(window.CLOUD && window.CLOUD.on);
    var st = (window.CLOUD && window.CLOUD.status && window.CLOUD.status()) || { state: 'off', detail: '本地模式' };
    var label = st.state === 'ok' ? '已同步' :
                st.state === 'busy' ? '同步中…' :
                st.state === 'err' ? '同步失败' : (cloudOn ? '待同步' : '本地模式');
    var tip = st.detail || (cloudOn ? '家人的改动会自动同步' : '数据只在这台设备上');

    $('#view').innerHTML = topbarHTML('收藏、点过的菜，全家共享') +
      '<section class="sec">' +
        '<div class="code-card">' +
          '<span class="hero-tag">家庭码</span>' +
          '<strong>WZ-7F2K</strong>' +
          '<p>' + (cloudOn
            ? '把这个网址发给家人，在手机浏览器打开、加到桌面，就是全家共用的一份。'
            : '发给家人，扫码就能进。当前是本机演示版，接上云端后这一步会真的生效。') + '</p>' +
          '<button class="primary sm" data-act="copy-code">复制邀请链接</button>' +
        '</div>' +
      '</section>' +
      '<section class="sec">' +
        '<div class="sync-row">' +
          '<span class="sync-dot ' + st.state + '"></span>' +
          '<div class="sync-txt"><strong>' + label + '</strong><em>' + esc(tip) + '</em></div>' +
          (cloudOn ? '<button class="ghost" data-act="sync-now">同步</button>' : '') +
        '</div>' +
      '</section>' +
      '<section class="sec">' + installCardHTML() + '</section>' +
      '<section class="sec">' +
        '<div class="sec-head"><h2>这一家人</h2><span class="muted">点一下可以改</span></div>' +
        '<div class="list">' + S.members.map(memberCard).join('') + '</div>' +
      '</section>' +
      '<section class="sec">' +
        '<div class="note">' + MASCOT +
          '<p>' + (cloudOn
            ? '已经连上云端：谁收藏、谁点了什么、买到哪一步，几秒内同步给全家。不用注册，打开链接就是家人。'
            : '这一版的数据先存在这台设备上。等接上云端，收藏、点过的菜、采购勾选会在几秒内同步给全家 —— 不用注册，扫码就进。') + '</p>' +
        '</div>' +
      '</section>' +
      '<div style="height:20px"></div>';
  }

  /* ---------------- 菜品图片 ----------------
   * 照片存在 Supabase Storage 的公开桶里。
   * 优先用 S.imgMap（手动指定，随数据同步），其次用文件名自动匹配（按菜名或 id）。 */
  function imgOf(d) {
    var manual = (S.imgMap || {})[d.id];
    if (manual) return manual;
    var auto = (window.__autoImg || {})[d.id];
    return auto || '';
  }
  function imgSrc(name) {
    if (!name) return '';
    if (window.CLOUD && window.CLOUD.imgUrl) return window.CLOUD.imgUrl(name);
    return /^https?:\/\//i.test(name) ? name : '';
  }
  function imgTag(d, cls) {
    var src = imgSrc(imgOf(d));
    if (!src) return '';
    return '<img class="' + cls + '" src="' + src + '" alt="" loading="lazy">';
  }
  function imgThumb(d) {
    var src = imgSrc(imgOf(d));
    return src
      ? '<span class="fr-thumb" style="--a:' + pal(d.pal).a + ';--b:' + pal(d.pal).b + '"><img src="' + src + '" alt=""></span>'
      : '<span class="fr-thumb" style="--a:' + pal(d.pal).a + ';--b:' + pal(d.pal).b + '">' + d.emoji + '</span>';
  }

  /* 从桶里拉文件列表，按「文件名 = 菜名或 id」自动配图 */
  function refreshImages(renderAfter) {
    if (!(window.CLOUD && window.CLOUD.on && window.CLOUD.listImages)) return;
    window.CLOUD.listImages().then(function (files) {
      if (!files) return;
      window.__imgs = files;
      var byTitle = {};
      var bySafe = {};
      catalog().forEach(function (d) {
        byTitle[d.title] = d.id;
        /* 导出清单时会把文件名里的非法字符换成 -，这里用同样的规则再兜一次 */
        bySafe[String(d.title).replace(/[\\/:*?"<>|]/g, '-')] = d.id;
      });
      var map = {};
      files.forEach(function (f) {
        var base = String(f.name).replace(/\.[^.]+$/, '');
        if (dish(base) || libItem(base)) { map[base] = f.name; return; }
        if (byTitle[base]) { map[byTitle[base]] = f.name; return; }
        if (bySafe[base]) { map[bySafe[base]] = f.name; }
      });
      window.__autoImg = map;
      if (renderAfter) render();
    });
  }

  /* 手机上选图 → 压小 → 传进桶 → 绑定到这道菜 */
  function shrinkImage(file, maxSide, quality) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight;
        var s = Math.min(1, maxSide / Math.max(w, h));
        var cv = document.createElement('canvas');
        cv.width = Math.round(w * s);
        cv.height = Math.round(h * s);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        cv.toBlob(function (b) {
          if (b) resolve(b); else reject(new Error('压缩失败'));
        }, 'image/jpeg', quality);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('读不出这张图')); };
      img.src = url;
    });
  }

  function pickLocalImage(dishId, onDone) {
    if (!(window.CLOUD && window.CLOUD.on && window.CLOUD.uploadImage)) {
      toast('要先连上云端才能传图');
      return;
    }
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    inp.onchange = function () {
      var f = inp.files && inp.files[0];
      if (!f) return;
      toast('正在压缩上传…');
      shrinkImage(f, 1000, 0.82)
        .then(function (blob) {
          var name = dishId + '-' + Date.now().toString(36) + '.jpg';
          return window.CLOUD.uploadImage(name, blob);
        })
        .then(function (name) {
          window.__imgs = (window.__imgs || []).concat([{ name: name }]);
          if (onDone) { onDone(name); return; }
          S.imgMap = S.imgMap || {};
          S.imgMap[dishId] = name;
          save();
          closeLayer();
          render();
          toast('照片换好了');
        })
        .catch(function (e) {
          toast('传图失败：' + e.message);
        });
    };
    inp.click();
  }

  /* 选图面板 */
  function openImgPicker(id) {
    var d = resolveDish(id);
    if (!d) return;
    var files = window.__imgs || [];
    var cur = imgOf(d);
    var body = files.length
      ? files.map(function (f) {
          return '<button class="fr-row" data-act="set-img" data-dish="' + id + '" data-img="' + esc(f.name) + '">' +
            '<span class="fr-thumb" style="overflow:hidden"><img src="' + imgSrc(f.name) + '" alt=""></span>' +
            '<span class="fr-main"><strong>' + esc(f.name) + '</strong><em>点一下用这张</em></span>' +
          '</button>';
        }).join('')
      : '<p class="fr-more">桶里还没有照片。去 Supabase → Storage → dish-img 上传，再回来点「刷新」。</p>';

    $('#layer').innerHTML =
      '<div class="scrim" data-act="close-layer"></div>' +
      '<article class="sheet fr-sheet">' +
        '<div class="fr-head">' +
          '<button class="icon-btn" data-act="close-layer" aria-label="返回">‹</button>' +
          '<div class="fr-title"><strong>给「' + esc(d.title) + '」配图</strong>' +
            '<span>当前：' + (cur ? esc(cur) : '还没配') + '</span></div>' +
          '<button class="icon-btn" data-act="img-refresh">↻</button>' +
        '</div>' +
        '<div class="fr-body">' +
          '<button class="upload-btn" data-act="pick-local" data-dish="' + id + '">' +
            '<span>📷</span><strong>拍一张 / 从相册选</strong>' +
            '<em>会先压到 1000px，一张约 150KB</em></button>' +
          body +
          '<div class="img-manual">' +
            '<input id="img-path" type="text" placeholder="或直接填文件名 / 图片地址">' +
            '<button class="pill solid" data-act="set-img-manual" data-dish="' + id + '">用这张</button>' +
          '</div>' +
          (cur ? '<button class="danger-link" data-act="clear-img" data-dish="' + id + '">去掉这张图</button>' : '') +
        '</div>' +
      '</article>';
    document.body.classList.add('lock');
  }


  var LIB_FILTERS = [
    ['all', '全部'],
    ['easy', '简单'],
    ['normal', '普通'],
    ['hard', '困难'],
    ['pot', '一口大锅'],
    ['oven', '烤箱'],
    ['air', '空气炸锅'],
    ['rice', '电饭煲']
  ];

  function libDishes(q, f) {
    var qq = (q || '').trim();
    var out = catalog().filter(function (d) {
      var tools = d.tools || '';
      var lv = d.level === '中等' ? '普通' : d.level;
      if (f === 'easy' && lv !== '简单') return false;
      if (f === 'normal' && lv !== '普通') return false;
      if (f === 'hard' && lv !== '困难') return false;
      if (f === 'pot' && tools.indexOf('锅') < 0) return false;
      if (f === 'oven' && tools.indexOf('烤箱') < 0) return false;
      if (f === 'air' && tools.indexOf('空气炸锅') < 0) return false;
      if (f === 'rice' && tools.indexOf('电饭煲') < 0) return false;
      if (qq) {
        var hay = d.title + mainReq(d).join('') + (d.method || '') + tools;
        if (hay.indexOf(qq) < 0) return false;
      }
      return true;
    });
    /* 简单先；同难度里按菜名哈希稳定打散，免得一打开全是白菜 */
    var RANK = { '简单': 0, '普通': 1, '中等': 1, '困难': 2 };
    function hash(s) {
      var h = 0;
      for (var j = 0; j < s.length; j++) h = (h * 31 + s.charCodeAt(j)) >>> 0;
      return h % 9973;
    }
    out.sort(function (a, b) {
      var ra = RANK[a.level] != null ? RANK[a.level] : 3;
      var rb = RANK[b.level] != null ? RANK[b.level] : 3;
      if (ra !== rb) return ra - rb;
      return hash(a.title) - hash(b.title);
    });
    return out;
  }

  /* 通用行：精选菜、菜谱库的菜、自己加的菜都用这一种 */
  function dishRow(d) {
    var p = pal(d.pal);
    var mains = mainReq(d);
    var shown = mains.slice(0, 3).join('、') + (mains.length > 3 ? ' 等' : '');
    var meta = [d.level, shown].filter(Boolean).join(' · ');
    var badge = (d.steps && d.steps.length)
      ? '<span class="fr-badge ok">有步骤</span>'
      : (d.video ? '<span class="fr-badge num">视频</span>'
                 : '<span class="fr-badge num">' + d.ing.length + ' 样</span>');
    return '<button class="fr-row" data-act="fridge-open" data-id="' + d.id + '">' +
      imgThumb(d) +
      '<span class="fr-main"><strong>' + esc(d.title) + '</strong><em>' + esc(meta) + '</em></span>' +
      badge +
    '</button>';
  }

  /* 首页搜索时，顺便把菜谱库的结果也带出来 */
  function searchLibHTML() {
    var q = (S.query || '').trim();
    if (!q) return '';
    var list = libDishes(q, 'all');
    if (!list.length) return '';
    return '<div class="fr-sec" style="margin-top:22px"><span>菜谱库里还有 ' + list.length + ' 道</span></div>' +
      list.slice(0, 8).map(dishRow).join('') +
      (list.length > 8
        ? '<p class="fr-more">看到「菜谱库」入口可以翻全部 ' + LIB.length + ' 道</p>'
        : '');
  }


  /* ---------------- 时令 ----------------
   * 蔬菜名尽量对齐菜谱主料，个别不叫一个名字的走别名 */
  var VEG_ALIAS = { '香菇': '菌菇', '油菜': '青菜', '毛豆': '青豆', '冬笋': '笋', '春笋': '笋' };

  function currentSeason() {
    var m = new Date().getMonth() + 1;
    for (var k in window.SEASON) {
      if (window.SEASON[k].months.indexOf(m) >= 0) return k;
    }
    return '春';
  }
  function seasonData() {
    return (window.SEASON || {})[currentSeason()] || { veg: [], fruits: [] };
  }
  function vegKey(n) { return VEG_ALIAS[n] || n; }

  var SEASON_EMOJI = {
    '白菜': '🥬', '白萝卜': '🥕', '胡萝卜': '🥕', '菠菜': '🥬', '韭菜': '🌿',
    '春笋': '🎋', '冬笋': '🎋', '荠菜': '🌿', '豌豆': '🌿', '莴笋': '🥬',
    '油菜': '🥬', '芹菜': '🌿', '荷兰豆': '🌿', '茭白': '🌾', '黄瓜': '🥒',
    '番茄': '🍅', '茄子': '🍆', '苦瓜': '🥒', '豆角': '🌿', '西葫芦': '🥒',
    '空心菜': '🥬', '青椒': '🌶', '丝瓜': '🥒', '毛豆': '🌿', '南瓜': '🎃',
    '莲藕': '🥔', '山药': '🍠', '芋头': '🍠', '板栗': '🌰', '冬瓜': '🥒',
    '花菜': '🥦', '菌菇': '🍄', '香菇': '🍄', '大葱': '🧅', '土豆': '🥔',
    '豆腐': '🍥', '青豆': '🌿',
    '草莓': '🍓', '枇杷': '🍑', '菠萝': '🍍', '樱桃': '🍒', '西瓜': '🍉',
    '桃子': '🍑', '葡萄': '🍇', '荔枝': '🍈', '芒果': '🥭', '梨': '🍐',
    '柿子': '🍊', '石榴': '🍎', '苹果': '🍎', '柚子': '🍊', '橘子': '🍊',
    '橙子': '🍊', '甘蔗': '🎋', '猕猴桃': '🥝'
  };
  function seasonEmoji(n) { return SEASON_EMOJI[n] || '🥬'; }

  /* ---------------- 统一菜品目录 ----------------
   * 精选菜（有分步做法）+ 菜谱库（有视频）+ 自己加的菜，合成一份。
   * 精选菜的「做过几次 / 上次」在 data.js 里；其余的默认没做过。 */
  function catalog() {
    var out = [];
    S.dishes.forEach(function (d) { d.source = 'seed'; out.push(d); });
    LIB.forEach(function (it) { var d = libToDish(it); if (d) { d.source = 'lib'; out.push(d); } });
    (S.custom || []).forEach(function (c) { c.source = 'user'; out.push(c); });
    return out;
  }

  /* 时令蔬菜在菜里的加权 */
  function hitSeason(d) {
    var veg = seasonData().veg.map(vegKey);
    return mainReq(d).some(function (m) { return veg.indexOf(m) >= 0; });
  }

  /* 用某样蔬菜能做的菜 */
  function useVeg(veg) {
    var key = vegKey(veg);
    return catalog().filter(function (d) {
      return mainReq(d).some(function (m) {
        return m === key || m.indexOf(key) >= 0 || key.indexOf(m) >= 0;
      });
    });
  }

  /* 按权重随机抽，不重复 */
  function sample(pool, k) {
    var arr = pool.slice(), out = [];
    while (out.length < k && arr.length) {
      var total = 0;
      arr.forEach(function (x) { total += x.w; });
      var r = Math.random() * total, i = 0;
      for (; i < arr.length - 1; i++) { r -= arr[i].w; if (r <= 0) break; }
      out.push(arr[i].d);
      arr.splice(i, 1);
    }
    return out;
  }

  /* 是不是汤类：标签里带「汤」，或者菜名里有汤/羹 */
  function isSoup(d) {
    return (d.tags || []).indexOf('汤') >= 0 || /汤|羹/.test(d.title);
  }

  /* 今日推荐：8 道 = 自家挑 2 + 全库挑 4 + 汤挑 2（汤固定在最后两位） */
  function pickRecommend(n) {
    n = n || 8;
    function weight(d) {
      var dd = d.last ? (Date.now() - d.last) / DAY : 45;
      var s;
      if (!d.cooked) s = 1.3;                       // 没做过 → 新鲜感
      else s = 0.35 + Math.min(dd, 45) / 45;        // 越久没做越靠前
      if (d.cooked && dd < 3) s *= 0.2;             // 刚做过 → 压下去
      if (hitSeason(d)) s *= 1.8;                   // 时令的菜加权
      return s;
    }
    function notSoup(d) { return !isSoup(d); }
    var mine = S.dishes.filter(notSoup).map(function (d) { return { d: d, w: weight(d) }; });
    var all = catalog().filter(notSoup).map(function (d) { return { d: d, w: weight(d) }; });
    var soups = catalog().filter(isSoup).map(function (d) { return { d: d, w: weight(d) }; });

    var out = sample(mine, 2);
    var used = {};
    out.forEach(function (d) { used[d.id] = 1; });

    /* 先凑满前面几道（不含汤） */
    var mainWant = Math.max(0, n - 2) - out.length;
    out = out.concat(sample(all.filter(function (x) { return !used[x.d.id]; }), mainWant));
    out.forEach(function (d) { used[d.id] = 1; });

    /* 最后两个位置留给汤 */
    return out.concat(sample(soups.filter(function (x) { return !used[x.d.id]; }), 2));
  }

  /* 时令面板只显示「真能搜出菜」的蔬菜，点进去不会是空的 */
  var _shelfCache = {};
  function shelfVeg() {
    var k = currentSeason();
    if (_shelfCache.season === k && _shelfCache.list) return _shelfCache.list;
    var list = (seasonData().veg || []).filter(function (v) { return useVeg(v).length > 0; });
    _shelfCache = { season: k, list: list };
    return list;
  }

  /* ---------------- 生日 ----------------
   * 生日存成 'solar:08-19' 或 'lunar:10-02'。
   * 农历换算用 Intl 内置的中国农历，不自己维护农历表。 */
  var LUNAR_FMT = null;
  function lunarMD(date) {
    try {
      if (!LUNAR_FMT) {
        LUNAR_FMT = new Intl.DateTimeFormat('en-u-ca-chinese', { month: 'numeric', day: 'numeric' });
      }
      var p = LUNAR_FMT.formatToParts(date);
      var m = 0, d = 0;
      for (var i = 0; i < p.length; i++) {
        if (p[i].type === 'month') m = parseInt(p[i].value, 10) || 0;
        if (p[i].type === 'day') d = parseInt(p[i].value, 10) || 0;
      }
      return (m && d) ? { m: m, d: d } : null;
    } catch (e) {
      return null;   // 老浏览器不支持农历
    }
  }

  var BDAY_CN = ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
  var BDAY_DAY = ['', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];

  function parseBday(b) {
    var s = String(b || '');
    var m = s.match(/^(solar|lunar):(\d{1,2})-(\d{1,2})$/);
    if (!m) return null;
    return { type: m[1], m: parseInt(m[2], 10), d: parseInt(m[3], 10) };
  }

  function bdayLabel(b) {
    var p = parseBday(b);
    if (!p) return '';
    if (p.type === 'solar') return p.m + ' 月 ' + p.d + ' 日';
    return '农历' + (BDAY_CN[p.m] || p.m) + '月' + (BDAY_DAY[p.d] || p.d);
  }

  /* 今天是不是这个生日（农历当天要换算） */
  function isBdayToday(b, today) {
    var p = parseBday(b);
    if (!p) return false;
    if (p.type === 'solar') return (today.getMonth() + 1) === p.m && today.getDate() === p.d;
    var l = lunarMD(today);
    return !!(l && l.m === p.m && l.d === p.d);
  }

  /* 还有几天过生日：往后扫一年，返回 0 = 今天 */
  var _bdayCache = { key: '', map: {} };
  function daysToBday(m) {
    var key = dayKey();
    if (_bdayCache.key !== key) _bdayCache = { key: key, map: {} };
    if (_bdayCache.map[m.id] != null) return _bdayCache.map[m.id];

    var base = new Date(); base.setHours(0, 0, 0, 0);
    var left = 400;
    for (var i = 0; i < left; i++) {
      var dt = new Date(base.getTime() + i * DAY);
      if (isBdayToday(m.bday, dt)) { _bdayCache.map[m.id] = i; return i; }
    }
    _bdayCache.map[m.id] = -1;
    return -1;
  }

  function bdayMembers() {
    var d = new Date();
    return S.members.filter(function (m) { return isBdayToday(m.bday, d); });
  }

  var BDAY_WISH = [
    '生日快乐！今天想吃什么随便点，厨房全听你的。',
    '生日快乐！长寿面已经下锅了，就等你回家。',
    '又长一岁啦，今天这顿你说了算。',
    '生日快乐！愿新的一岁，天天都有好吃的。'
  ];

  function bdayBannerHTML(list) {
    if (!list.length) return '';
    var m = list[0];
    var wish = BDAY_WISH[new Date().getDate() % BDAY_WISH.length];
    return '<section class="bday">' +
      '<div class="bday-emoji">🎂</div>' +
      '<div class="bday-txt">' +
        '<strong>今天是 ' + esc(m.emoji) + ' ' + esc(m.name) + ' 的生日</strong>' +
        '<p>' + esc(wish) + '</p>' +
      '</div>' +
      '<div class="bday-emoji small">🎉</div>' +
    '</section>';
  }


  /* ---------------- 装到桌面（PWA） ---------------- */
  var installPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    installPrompt = e;
    if (S && S.tab === 'us') renderUs();
  });
  window.addEventListener('appinstalled', function () {
    installPrompt = null;
    toast('已装到桌面');
  });

  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
           window.navigator.standalone === true;
  }

  function installNow() {
    if (!installPrompt) {
      toast('这个浏览器请用「分享 → 添加到主屏幕」');
      return;
    }
    installPrompt.prompt();
    installPrompt.userChoice.then(function () { installPrompt = null; });
  }

  function installCardHTML() {
    if (isStandalone()) {
      return '<div class="note">' + MASCOT +
        '<p>你正在用装好的版本运行，全屏、独立图标，和 App 一样。</p></div>';
    }
    var ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
              (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var body = installPrompt
      ? '<button class="primary sm" data-act="install">装到手机桌面</button>'
      : (ios
          ? '<p>iPhone：用 <b>Safari</b> 打开 → 底部「分享」按钮 → <b>添加到主屏幕</b>。</p>'
          : '<p>安卓：浏览器右上角菜单 → <b>添加到主屏幕 / 安装应用</b>。<br>微信里打开的不行，要用 Chrome 或系统浏览器。</p>');
    return '<div class="install-card">' +
      '<div class="ic-top">' + MASCOT + '<strong>装到手机桌面</strong></div>' +
      '<div class="ic-body">' + body + '</div>' +
    '</div>';
  }


  var WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function daylineHTML() {
    var d = new Date();
    return '<div class="dayline">' +
      '<span class="dl-date">' + IC.cal +
        '<b>' + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日</b>' +
        '<em>' + WEEK[d.getDay()] + '</em></span>' +
      '<span class="dl-clock">' +
        '<svg class="dl-mini" viewBox="0 0 24 24">' +
          '<circle cx="12" cy="12" r="9.2" fill="#FFFDF8" stroke="currentColor" stroke-width="1.7"/>' +
          '<line id="clk-h" x1="12" y1="12" x2="12" y2="7.4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
          '<line id="clk-m" x1="12" y1="12" x2="12" y2="5.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>' +
          '<circle cx="12" cy="12" r="1.1" fill="currentColor"/>' +
        '</svg>' +
        '<b id="dl-time">' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + '</b>' +
      '</span>' +
    '</div>';
  }

  function tickClock() {
    var d = new Date();
    var t = $('#dl-time');
    if (t) t.textContent = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    var hh = document.getElementById('clk-h');
    var mm = document.getElementById('clk-m');
    if (hh) hh.style.transform = 'rotate(' + ((d.getHours() % 12) * 30 + d.getMinutes() * 0.5) + 'deg)';
    if (mm) mm.style.transform = 'rotate(' + (d.getMinutes() * 6) + 'deg)';
  }

  /* ---------------- 时令面板 ---------------- */
  function seasonPanelHTML() {
    var m = new Date().getMonth() + 1;
    var sd = seasonData();
    return '<section class="season-card">' +
      '<div class="season-head">' +
        '<strong>' + m + ' 月 · ' + currentSeason() + '令</strong>' +
        '<span>当季的菜和果</span>' +
      '</div>' +
      '<div class="season-row">' + shelfVeg().map(function (v) {
        return '<button class="season-chip" data-act="season-veg" data-veg="' + esc(v) + '">' +
          '<i>' + seasonEmoji(v) + '</i>' + esc(v) + '</button>';
      }).join('') + '</div>' +
      '<div class="season-row season-fruits">' + sd.fruits.map(function (f) {
        return '<button class="season-fruit" data-act="season-fruit" data-fruit="' + esc(f) + '">' +
          '<i>' + seasonEmoji(f) + '</i>' + esc(f) + '</button>';
      }).join('') + '</div>' +
    '</section>';
  }

  /* 点蔬菜：能做什么菜 */
  function openVeg(veg) {
    var list = useVeg(veg);
    var body = list.length
      ? list.slice(0, 40).map(dishRow).join('') +
        (list.length > 40 ? '<p class="fr-more">还有 ' + (list.length - 40) + ' 道</p>' : '')
      : emptyHTML('还没有用到它的菜', '菜谱库里暂时没有，你可以自己加一道');
    $('#layer').innerHTML =
      '<div class="scrim" data-act="close-layer"></div>' +
      '<article class="sheet fr-sheet">' +
        '<div class="fr-head">' +
          '<div class="fr-title"><strong>' + seasonEmoji(veg) + ' ' + esc(veg) + '</strong>' +
            '<span>现在正是时候 · 能做的 ' + list.length + ' 道菜</span></div>' +
          '<button class="icon-btn" data-act="close-layer" aria-label="关闭">' + IC.close + '</button>' +
        '</div>' +
        '<div class="fr-body">' + body + '</div>' +
      '</article>';
    document.body.classList.add('lock');
  }

  /* 点水果：一段简介 */
  function openFruit(fruit) {
    var info = (window.FRUIT_INFO || {})[fruit] || '这个季节吃它正合适。';
    $('#layer').innerHTML =
      '<div class="scrim" data-act="close-layer"></div>' +
      '<article class="sheet fr-sheet">' +
        '<div class="fr-head">' +
          '<div class="fr-title"><strong>' + seasonEmoji(fruit) + ' ' + esc(fruit) + '</strong>' +
            '<span>' + currentSeason() + '令水果</span></div>' +
          '<button class="icon-btn" data-act="close-layer" aria-label="关闭">' + IC.close + '</button>' +
        '</div>' +
        '<div class="fruit-body">' +
          '<div class="fruit-big">' + seasonEmoji(fruit) + '</div>' +
          '<p>' + esc(info) + '</p>' +
        '</div>' +
      '</article>';
    document.body.classList.add('lock');
  }


  /* ---------------- 找菜：冰箱反查 / 菜谱库 / 自己加菜 ---------------- */
  function openFinder() {
    $('#layer').innerHTML =
      '<div class="scrim" data-act="close-layer"></div>' +
      '<article class="sheet fr-sheet">' +
        '<div class="fr-head">' +
          '<div class="fr-title"><strong>找菜</strong>' +
            '<span>知道有什么就看左边，不知道就翻右边</span></div>' +
          '<button class="icon-btn" data-act="close-layer" aria-label="关闭">' + IC.close + '</button>' +
        '</div>' +
        '<div class="fr-body" style="padding-top:16px">' +
          '<button class="fr-row finder-row" data-act="open-fridge">' +
            '<span class="fr-thumb" style="--a:#D8EAF4;--b:#A6CDE3">🧊</span>' +
            '<span class="fr-main"><strong>冰箱里有什么</strong>' +
              '<em>选几样现有食材，反查能做的菜</em></span>' +
            '<span class="fe-arrow">›</span>' +
          '</button>' +
          '<button class="fr-row finder-row" data-act="open-library">' +
            '<span class="fr-thumb" style="--a:#F4EFE3;--b:#E4D7C3">📖</span>' +
            '<span class="fr-main"><strong>菜谱库 · ' + LIB.length + ' 道</strong>' +
              '<em>家常菜大全，每道都有做法视频</em></span>' +
            '<span class="fe-arrow">›</span>' +
          '</button>' +
          '<button class="fr-row finder-row" data-act="open-add">' +
            '<span class="fr-thumb" style="--a:#FBE3DC;--b:#F3C4B8">✍️</span>' +
            '<span class="fr-main"><strong>自己加一道菜</strong>' +
              '<em>填主料和步骤，存进云端全家可见</em></span>' +
            '<span class="fe-arrow">›</span>' +
          '</button>' +
        '</div>' +
      '</article>';
    document.body.classList.add('lock');
  }

  /* ---------------- 手动加菜 ---------------- */
  function openAddDish() {
    formId = 'u' + uid();
    formImg = '';
    $('#layer').innerHTML =
      '<div class="scrim" data-act="close-layer"></div>' +
      '<article class="sheet">' +
        '<div class="fr-head">' +
          '<div class="fr-title"><strong>加一道菜</strong>' +
            '<span>顺便拍照、加进收藏或愿望清单</span></div>' +
          '<button class="icon-btn" data-act="close-layer" aria-label="关闭">' + IC.close + '</button>' +
        '</div>' +
        '<div class="add-form">' +
          '<label class="af-label">菜名</label>' +
          '<input id="nd-title" type="text" placeholder="比如 番茄牛腩煲" maxlength="16">' +
          '<label class="af-label">主料，一行一样，可带用量</label>' +
          '<textarea id="nd-ing" rows="4" placeholder="番茄 3个&#10;牛腩 400克&#10;洋葱 半个"></textarea>' +
          '<label class="af-label">做法，一行一步</label>' +
          '<textarea id="nd-steps" rows="5" placeholder="牛腩切块焯水&#10;番茄炒出沙&#10;加水炖 70 分钟"></textarea>' +
          '<div class="af-row">' +
            '<div><label class="af-label">时长</label>' +
              '<input id="nd-time" type="number" min="5" max="300" value="30"></div>' +
            '<div><label class="af-label">难度</label>' +
              '<select id="nd-level"><option>简单</option><option>普通</option><option>困难</option></select></div>' +
            '<div><label class="af-label">辣度</label>' +
              '<select id="nd-spice"><option value="0">不辣</option><option value="1">微辣</option>' +
              '<option value="2">中辣</option><option value="3">特辣</option></select></div>' +
          '</div>' +
          '<label class="af-label">忌口标记（有人不能吃就勾上）</label>' +
          '<div class="tag-picks" id="nd-tags">' + AVOID_TAGS.map(function (t) {
            return '<button class="tag-pick" data-act="pick-tag" data-t="' + t + '">' + t + '</button>';
          }).join('') + '</div>' +

          '<label class="af-label">给它配张图（可选）</label>' +
          '<div class="af-img" id="af-preview">' +
            '<button class="af-img-btn" data-act="form-img">📷 拍一张 / 从相册选</button>' +
          '</div>' +

          '<label class="af-label">加完之后顺便</label>' +
          '<div class="tag-picks" id="af-flags">' +
            '<button class="tag-pick" data-act="form-flag" data-k="fav">加入我的收藏</button>' +
            '<button class="tag-pick" data-act="form-flag" data-k="wish">放进愿望清单</button>' +
          '</div>' +

          '<div class="sheet-actions" style="margin-top:18px">' +
            '<button class="line" data-act="close-layer">取消</button>' +
            '<button class="primary" data-act="save-dish">保存</button>' +
          '</div>' +
        '</div>' +
      '</article>';
    document.body.classList.add('lock');
  }

  function saveDish() {
    var titleEl = $('#nd-title');
    var title = (titleEl && titleEl.value || '').trim();
    if (!title) { toast('先写个菜名'); if (titleEl) titleEl.focus(); return; }

    var ingLines = ($('#nd-ing') ? $('#nd-ing').value : '').split('\n')
      .map(function (s) { return s.trim(); }).filter(Boolean);
    if (!ingLines.length) { toast('至少写一样主料'); return; }

    var stepLines = ($('#nd-steps') ? $('#nd-steps').value : '').split('\n')
      .map(function (s) { return s.trim(); }).filter(Boolean);

    var ing = ingLines.map(function (line) {
      var m = line.match(/^(.+?)\s+([\d.]+.*)$/);
      return m ? [m[1].trim(), m[2].trim()] : [line, '适量'];
    });

    var time = parseInt($('#nd-time') ? $('#nd-time').value : '30', 10) || 30;
    var level = $('#nd-level') ? $('#nd-level').value : '简单';
    var spice = parseInt($('#nd-spice') ? $('#nd-spice').value : '0', 10) || 0;
    var allergens = $$('#nd-tags .tag-pick.on').map(function (b) { return b.dataset.t; });

    var first = ing[0][0];
    var emoji = '🍲';
    for (var i = 0; i < ing.length; i++) {
      if (LIB_EMOJI[MAIN_MAP[ing[i][0]] || ing[i][0]]) {
        emoji = LIB_EMOJI[MAIN_MAP[ing[i][0]] || ing[i][0]];
        break;
      }
    }

    var newId = formId || ('u' + uid());
    S.custom = S.custom || [];
    S.custom.push({
      id: newId,
      title: title,
      sub: '自己加的 · ' + ing.length + ' 样料',
      emoji: emoji,
      pal: PAL_KEYS[(S.custom.length + title.length) % PAL_KEYS.length],
      tags: ['自制'],
      time: time, level: level, serves: 2, spice: spice,
      allergens: allergens,
      ing: ing,
      steps: stepLines,
      video: '',
      cooked: 0, last: null,
      source: 'user'
    });
    /* 表单里传的图 / 勾的收藏和愿望 */
    if (formImg) {
      S.imgMap = S.imgMap || {};
      S.imgMap[newId] = formImg;
    }
    var flags = $$('#af-flags .tag-pick.on').map(function (b) { return b.dataset.k; });
    var extraTip = '';
    if (flags.indexOf('fav') >= 0) {
      var mm = me();
      if (mm && mm.favs.indexOf(newId) < 0) { mm.favs.push(newId); extraTip += '，已收藏'; }
    }
    if (flags.indexOf('wish') >= 0) {
      S.wishes.push({ id: 'w' + uid(), dish: newId, by: S.me, at: now() });
      extraTip += '，已进愿望清单';
    }
    formImg = '';
    save();
    closeLayer();
    render();
    toast('加好了' + extraTip + '，全家都能看到');
  }

  function deleteCustom(id) {
    S.custom = (S.custom || []).filter(function (c) { return c.id !== id; });
    save();
    closeLayer();
    render();
    toast('删掉了');
  }

  /* ---------------- 菜谱库：一屏浏览全部菜品 ---------------- */
  function libSheetBody(q, f) {
    var list = libDishes(q, f);
    if (!list.length) {
      return emptyHTML('没有符合条件的菜', '换个词试试，或者把筛选改回「全部」');
    }
    var CAP = 60;
    var html = list.slice(0, CAP).map(dishRow).join('');
    if (list.length > CAP) {
      html += '<p class="fr-more">还有 ' + (list.length - CAP) + ' 道，用上面的搜索框或筛选缩小范围</p>';
    }
    return html;
  }

  function renderLibrarySheet() {
    var f = S.libFilter || 'all';
    $('#layer').innerHTML =
      '<div class="scrim" data-act="close-layer"></div>' +
      '<article class="sheet fr-sheet">' +
        '<div class="fr-head">' +
          '<div class="fr-title"><strong>菜谱库</strong>' +
            '<span>共 ' + (LIB.length + S.dishes.length + (S.custom || []).length) + ' 道，自己加的也在里面</span></div>' +
          '<button class="icon-btn" data-act="close-layer" aria-label="关闭">' + IC.close + '</button>' +
        '</div>' +
        '<div class="lib-bar">' +
          '<input id="libq" type="search" placeholder="搜菜名、主料或厨具，比如 土豆" ' +
            'value="' + esc(S.libQuery || '') + '">' +
        '</div>' +
        '<div class="chips lib-chips">' + LIB_FILTERS.map(function (c) {
          return '<button class="chip' + (f === c[0] ? ' on' : '') +
            '" data-act="lib-filter" data-f="' + c[0] + '">' + c[1] + '</button>';
        }).join('') + '</div>' +
        '<div class="fr-body" id="liblist">' + libSheetBody(S.libQuery, f) + '</div>' +
      '</article>';
    document.body.classList.add('lock');
  }

  function refreshLib() {
    var el = $('#liblist');
    if (el) el.innerHTML = libSheetBody(S.libQuery, S.libFilter);
  }

  function openLibrary() {
    S.libFilter = S.libFilter || 'all';
    renderLibrarySheet();
  }

  /* ---------------- 冰箱里有什么 ---------------- */
  function fridgePickHTML() {
    return FRIDGE_GROUPS.map(function (g) {
      return '<div class="fr-group">' +
        '<div class="group-head">' + g.e + ' ' + g.k + ' · ' + g.items.length + '</div>' +
        '<div class="fr-chips">' + g.items.map(function (n) {
          var on = S.fridge.indexOf(n) >= 0;
          return '<button class="fr-chip' + (on ? ' on' : '') + '" data-act="fridge-pick" data-ing="' +
            esc(n) + '">' + esc(n) + '</button>';
        }).join('') + '</div></div>';
    }).join('');
  }

  function fridgeRow(r) {
    var d = r.d, p = pal(d.pal);
    var badge = r.miss.length
      ? '<span class="fr-badge miss">差 ' + r.miss.length + ' 样</span>'
      : '<span class="fr-badge ok">齐了</span>';
    var meta = r.kind === 'curated' ? ('精选 · ' + d.time + ' 分钟') : (d.sub || '菜谱库');
    if (r.miss.length) meta += ' · 还差 ' + r.miss.join('、');
    return '<button class="fr-row" data-act="fridge-open" data-id="' + d.id + '">' +
      imgThumb(d) +
      '<span class="fr-main"><strong>' + esc(d.title) + '</strong><em>' + esc(meta) + '</em></span>' +
      badge +
    '</button>';
  }

  function fridgeResultHTML(res) {
    if (!res.length) {
      return emptyHTML('这几样还凑不出一道菜', '再加一两样吧 —— 有鸡蛋、土豆、番茄这类百搭食材，选择面会大很多');
    }
    var ready = res.filter(function (r) { return r.miss.length === 0; });
    var near = res.filter(function (r) { return r.miss.length > 0; });
    var CAP_READY = 24, CAP_NEAR = 12;
    var html = '';

    if (ready.length) {
      html += '<div class="fr-sec"><span>食材齐了，现在就能做 · ' + ready.length + '</span></div>' +
        ready.slice(0, CAP_READY).map(fridgeRow).join('');
      if (ready.length > CAP_READY) {
        html += '<p class="fr-more">还有 ' + (ready.length - CAP_READY) + ' 道齐了的，再加点食材可以筛得更准</p>';
      }
    }
    if (near.length) {
      html += '<div class="fr-sec"><span>差一两样，顺手买一下 · ' + near.length + '</span></div>' +
        near.slice(0, CAP_NEAR).map(fridgeRow).join('');
      if (near.length > CAP_NEAR) {
        html += '<p class="fr-more">还有 ' + (near.length - CAP_NEAR) + ' 道</p>';
      }
    }
    return html;
  }

  function updateFridgeFoot() {
    var btn = $('.sheet-cta .primary');
    if (btn) {
      btn.disabled = !S.fridge.length;
      btn.textContent = S.fridge.length ? '看看能做什么' : '先选几样';
    }
    var tip = $('.fr-title span');
    if (tip) {
      tip.textContent = S.fridge.length ? ('已选 ' + S.fridge.length + ' 样') : '选中现有食材，看看能做什么';
    }
  }

  function renderFridgeSheet() {
    var pick = S.fridgeMode !== 'result';
    var res = pick ? [] : fridgeMatch(S.fridge);
    var readyN = res.filter(function (r) { return r.miss.length === 0; }).length;

    var head = pick
      ? '<div class="fr-head">' +
          '<div class="fr-title"><strong>冰箱里有什么</strong>' +
            '<span>' + (S.fridge.length ? '已选 ' + S.fridge.length + ' 样' : '选中现有食材，看看能做什么') + '</span>' +
          '</div>' +
          '<button class="icon-btn" data-act="close-layer" aria-label="关闭">' + IC.close + '</button>' +
        '</div>'
      : '<div class="fr-head">' +
          '<button class="icon-btn" data-act="fridge-back" aria-label="返回">‹</button>' +
          '<div class="fr-title"><strong>' +
            (readyN ? '现在就能做 ' + readyN + ' 道' : '还凑不齐，差一点') + '</strong>' +
            '<span>' + esc(S.fridge.join('、')) + '</span></div>' +
          '<button class="icon-btn" data-act="close-layer" aria-label="关闭">' + IC.close + '</button>' +
        '</div>';

    var foot = pick
      ? '<button class="ghost-btn" data-act="fridge-clear">清空</button>' +
        '<button class="primary" data-act="fridge-go"' + (S.fridge.length ? '' : ' disabled') + '>' +
          (S.fridge.length ? '看看能做什么' : '先选几样') + '</button>'
      : '<button class="ghost-btn" data-act="fridge-back">‹ 改食材</button>' +
        '<button class="primary" data-act="fridge-clear">重新选</button>';

    $('#layer').innerHTML =
      '<div class="scrim" data-act="close-layer"></div>' +
      '<article class="sheet fr-sheet">' + head +
        '<div class="fr-body">' + (pick ? fridgePickHTML() : fridgeResultHTML(res)) + '</div>' +
      '</article>' +
      '<div class="sheet-cta">' + foot + '</div>';
    document.body.classList.add('lock');
  }

  function openFridge() {
    S.fridgeMode = 'pick';
    renderFridgeSheet();
  }

  /* ---------------- 详情 ---------------- */
  function closeLayer() {
    stopTimer();
    cooking = null;
    var layer = $('#layer');
    if (layer) layer.innerHTML = '';
    document.body.classList.remove('lock');
  }

  function openDish(id) {
    var d = resolveDish(id);
    if (!d) return;
    var p = pal(d.pal);
    var warn = warnings(d);
    var faved = isFav(id);
    var ordered = S.orders.some(function (o) { return o.dish === id && o.status === 'open'; });
    var wished = S.wishes.some(function (w) { return w.dish === id && w.by === S.me; });

    var steps = d.steps.map(function (st, i) {
      var tx = typeof st === 'string' ? st : st.t;
      var sec = typeof st === 'string' ? 0 : (st.s || 0);
      return '<li><span class="no">' + (i + 1) + '</span>' +
        '<span class="tx">' + esc(tx) +
          (sec ? '<span class="tm">' + IC.clock + clk(sec) + '</span>' : '') +
        '</span></li>';
    }).join('');

    var metas = '';
    if (d.time) metas += '<span>' + d.time + ' 分钟</span>';
    if (d.level && !d.fromLib) metas += '<span>' + esc(d.level) + '</span>';
    if (d.serves) metas += '<span>' + d.serves + ' 人份</span>';
    if (d.spice) metas += '<span>' + spiceWord(d.spice) + '</span>';

    /* 做法：精选菜有分步文字，菜谱库的只有视频 */
    var howto;
    if (d.steps.length) {
      howto = '<div class="sec-head"><h3>做法</h3><span class="muted">' + d.steps.length + ' 步</span></div>' +
              '<ol class="steps">' + steps + '</ol>';
    } else if (d.video) {
      howto = '<div class="sec-head"><h3>做法</h3><span class="muted">视频教程</span></div>' +
        '<div class="video-card">' +
          '<span class="vc-ico">▶</span>' +
          '<div class="vc-txt"><strong>做法是视频教程</strong>' +
            '<p>跟着视频做更直观</p></div>' +
          '<a class="pill solid" href="https://www.bilibili.com/video/' + esc(d.video) +
            '" target="_blank" rel="noopener noreferrer">去看视频</a>' +
        '</div>';
    } else {
      howto = '<div class="sec-head"><h3>做法</h3><span class="muted">暂无</span></div>' +
        '<p class="muted" style="font-size:12px;line-height:1.7">这道菜暂时只有主料清单，还没有视频或文字做法。</p>';
    }

    $('#layer').innerHTML =
      '<div class="scrim" data-act="close-layer"></div>' +
      '<article class="sheet">' +
        '<div class="sheet-hero" style="--a:' + p.a + ';--b:' + p.b + '">' +
          '<button class="close" data-act="close-layer" aria-label="关闭">' + IC.close + '</button>' +
          '<span class="sheet-ticket">' + (d.fromLib ? '菜谱库' : esc(ticketFor(d))) + '</span>' +
          (imgTag(d, 'hero-photo') || ('<span class="bigfood">' + d.emoji + '</span>')) +
        '</div>' +
        '<div class="sheet-body">' +
          '<h2>' + esc(d.title) + '</h2>' +
          '<p class="sub">' + esc(d.sub) + '</p>' +
          '<div class="metas">' + metas + '</div>' +
          '<button class="img-btn" data-act="pick-img" data-dish="' + d.id + '">' +
            (imgOf(d) ? '换张图' : '配一张图') + '</button>' +
          (warn.length
            ? '<div class="warn">' + IC.alert + '<div><strong>忌口提醒</strong><p>' +
              warn.map(esc).join('<br>') + '</p></div></div>'
            : '') +
          '<section>' +
            '<div class="sec-head"><h3>' + (d.fromLib ? '主料' : '采购清单') + '</h3>' +
              '<span class="muted">' + d.ing.length + ' 样</span></div>' +
            '<ul class="ing">' + d.ing.map(function (x) {
              return '<li><span>' + esc(x[0]) + '</span><b>' + esc(x[1]) + '</b></li>';
            }).join('') + '</ul>' +
            '<button class="soft" data-act="ing-all" data-dish="' + d.id + '">把没买的食材加入采购清单</button>' +
          '</section>' +
          '<section style="margin-top:20px">' + howto + '</section>' +
          (d.fromLib
            ? '<p class="lib-credit">来自菜谱库 YunYouJun/cook（MIT），共 ' + LIB.length + ' 道菜</p>'
            : '<div class="foot">' +
                '<div><strong>家人足迹</strong><p>做过 ' + (d.cooked || 0) + ' 次 · 上次 ' + ago(d.last) + '</p></div>' +
                (d.steps.length ? '<button class="ghost" data-act="start-cook" data-dish="' + d.id + '">进入做菜模式 ›</button>' : '') +
              '</div>' +
              (d.source === 'user'
                ? '<button class="danger-link" data-act="del-custom" data-dish="' + d.id + '">删除这道菜</button>'
                : '')) +
        '</div>' +
      '</article>' +
      '<div class="sheet-cta">' +
        '<button class="ghost-btn' + (faved ? ' faved' : '') + '" data-act="fav" data-dish="' + d.id + '">' +
          (faved ? '♥' : '♡') + '</button>' +
        '<button class="ghost-btn' + (wished ? ' wished' : '') + '" data-act="wish" data-dish="' + d.id + '">' +
          (wished ? '已许愿' : '许愿') + '</button>' +
        '<button class="primary" data-act="want" data-dish="' + d.id + '">' +
          (ordered ? '已在待做里' : '我想吃这道') + '</button>' +
      '</div>';

    document.body.classList.add('lock');
  }

  /* 详情页里的计时展示复用 clock()，短名方便插在模板里 */
  function clk(sec) { return clock(sec); }

  /* ---------------- 成员编辑 ---------------- */
  function openMember(id) {
    var m = member(id);
    if (!m) return;
    var isMe = m.id === S.me;
    $('#layer').innerHTML =
      '<div class="scrim" data-act="close-layer"></div>' +
      '<div class="mini-sheet">' +
        '<h3>' + (isMe ? '我的设置' : esc(m.name) + ' 的设置') + '</h3>' +
        '<div class="field"><label>名字</label>' +
          '<input id="m-name" type="text" value="' + esc(m.name) + '" maxlength="8"></div>' +
        '<div class="field"><label>头像</label><div class="picks">' +
          AVATARS.map(function (a) {
            return '<button class="pick' + (a === m.emoji ? ' on' : '') + '" data-act="pick-av" data-av="' + a + '">' + a + '</button>';
          }).join('') +
        '</div></div>' +
        '<div class="field"><label>生日（阳历写 08-19，农历写 农历 10-02）</label>' +
          '<input id="m-bday" type="text" value="' + esc(bdayLabel(m.bday)) + '" placeholder="08-19 或 农历10-02">' +
        '</div>' +
        '<div class="field"><label>忌口（点菜时会提醒）</label><div class="tag-picks">' +
          AVOID_TAGS.map(function (t) {
            var on = m.avoid.indexOf(t) >= 0;
            return '<button class="tag-pick' + (on ? ' on' : '') + '" data-act="pick-avoid" data-t="' + t + '">' + t + '</button>';
          }).join('') +
        '</div></div>' +
        '<div class="sheet-actions">' +
          '<button class="line" data-act="close-layer">取消</button>' +
          '<button class="primary" data-act="save-member" data-member="' + m.id + '">保存</button>' +
        '</div>' +
        (isMe ? '' : '<button class="danger-link" data-act="be-me" data-member="' + m.id + '">切换成 TA 看看</button>') +
      '</div>';
    document.body.classList.add('lock');
  }

  function saveMember(id) {
    var m = member(id);
    if (!m) return;
    var nameEl = $('#m-name');
    var av = $('#layer .pick.on');
    var tags = $$('#layer .tag-pick.on').map(function (b) { return b.dataset.t; });
    if (nameEl && nameEl.value.trim()) m.name = nameEl.value.trim().slice(0, 8);
    var bdEl = $('#m-bday');
    if (bdEl) {
      var raw = bdEl.value.trim();
      var mm = raw.match(/(\d{1,2})\s*[-月.\/]\s*(\d{1,2})/);
      if (mm) {
        var isLunar = /农历|lunar/.test(raw);
        m.bday = (isLunar ? 'lunar:' : 'solar:') + pad2(parseInt(mm[1], 10)) + '-' + pad2(parseInt(mm[2], 10));
      } else if (!raw) {
        m.bday = '';
      }
    }
    if (av) m.emoji = av.dataset.av;
    m.avoid = tags;
    save();
    closeLayer();
    render();
    toast('保存好了');
  }

  /* ---------------- 做菜模式 ---------------- */
  var cooking = null;
  var cookTimerId = null;

  function stopTimer() {
    if (cookTimerId) { clearInterval(cookTimerId); cookTimerId = null; }
  }

  function startCook(id) {
    var d = resolveDish(id);
    if (!d) return;
    if (!d.steps.length) {
      toast('这道菜只有视频做法，进详情点「去看视频」');
      return;
    }
    stopTimer();
    var firstSec = typeof d.steps[0] === 'string' ? 0 : (d.steps[0].s || 0);
    cooking = { id: id, i: 0, left: 0, total: firstSec };
    renderCook();
  }

  function renderCook() {
    var d = resolveDish(cooking.id);
    if (!d) { closeLayer(); return; }
    var st = d.steps[cooking.i];
    var tx = typeof st === 'string' ? st : st.t;
    var sec = typeof st === 'string' ? 0 : (st.s || 0);
    var last = cooking.i === d.steps.length - 1;

    $('#layer').innerHTML =
      '<div class="cook">' +
        '<div class="cook-top">' +
          '<div><strong>' + esc(d.title) + '</strong><br>' +
            '<span>第 ' + (cooking.i + 1) + ' / ' + d.steps.length + ' 步</span></div>' +
          '<button class="icon-btn" data-act="stop-cook" aria-label="退出">' + IC.close + '</button>' +
        '</div>' +
        '<div class="cook-progress"><i style="width:' +
          Math.round((cooking.i + 1) / d.steps.length * 100) + '%"></i></div>' +
        '<div class="cook-body">' +
          '<div class="cook-no">STEP ' + String(cooking.i + 1).padStart(2, '0') + '</div>' +
          '<div class="cook-tx">' + esc(tx) + '</div>' +
          (sec
            ? '<div class="cook-timer">' +
                '<button class="timer-btn" data-act="timer" data-sec="' + sec + '">' +
                  IC.clock + '<span>' + clock(sec) + '</span></button>' +
                '<span class="timer-hint">点一下开始计时</span>' +
              '</div>'
            : '') +
          (last ? ''
            : '<div class="cook-next"><b>下一步</b>' +
              esc(typeof d.steps[cooking.i + 1] === 'string'
                ? d.steps[cooking.i + 1]
                : d.steps[cooking.i + 1].t) + '</div>') +
        '</div>' +
        '<div class="cook-foot">' +
          '<button class="line" data-act="prev-step"' + (cooking.i === 0 ? ' disabled' : '') + '>上一步</button>' +
          (last
            ? '<button class="primary" data-act="finish">做完了 🎉</button>'
            : '<button class="primary" data-act="next-step">下一步</button>') +
        '</div>' +
      '</div>';
    document.body.classList.add('lock');
  }

  function tickTimer(sec) {
    stopTimer();
    cooking.left = sec;
    var btn = $('#layer .timer-btn');
    var hint = $('#layer .timer-hint');
    if (btn) btn.classList.add('running');
    if (hint) hint.textContent = '计时中…';
    cookTimerId = setInterval(function () {
      cooking.left--;
      var b = $('#layer .timer-btn');
      if (!b) { stopTimer(); return; }
      var sp = b.querySelector('span');
      if (sp) sp.textContent = clock(Math.max(cooking.left, 0));
      if (cooking.left <= 0) {
        stopTimer();
        b.classList.remove('running');
        var h = $('#layer .timer-hint');
        if (h) h.textContent = '时间到，去看看锅里';
        toast('计时结束');
      }
    }, 1000);
  }

  function finishCook() {
    var id = cooking.id;
    var d = resolveDish(id);
    markDone(id);
    stopTimer();
    cooking = null;
    closeLayer();
    render();
    toast(d ? ('「' + d.title + '」进了常做的菜，第 ' + d.cooked + ' 次') : '做完了');
  }

  /* ---------------- 事件 ---------------- */
  function handleAct(act, el) {
    var id = el.dataset.dish;
    switch (act) {
      case 'open-finder':
        openFinder();
        break;
      case 'open-add':
        openAddDish();
        break;
      case 'save-dish':
        saveDish();
        break;
      case 'form-flag':
        el.classList.toggle('on');
        break;
      case 'form-img':
        pickLocalImage(formId, function (name) {
          formImg = name;
          var box = $('#af-preview');
          if (box) {
            box.innerHTML = '<img src="' + imgSrc(name) + '" alt="">' +
              '<div class="af-img-act">' +
                '<button class="af-img-btn" data-act="form-img">换一张</button>' +
                '<button class="af-img-clear" data-act="form-img-clear">去掉</button>' +
              '</div>';
          }
          toast('照片传好了，保存时一起存');
        });
        break;
      case 'form-img-clear':
        formImg = '';
        var box2 = $('#af-preview');
        if (box2) box2.innerHTML = '<button class="af-img-btn" data-act="form-img">📷 拍一张 / 从相册选</button>';
        break;
      case 'pick-tag':
        el.classList.toggle('on');
        break;
      case 'del-custom':
        if (confirm('删掉这道菜？全家都看不到它了')) deleteCustom(el.dataset.dish);
        break;
      case 'season-veg':
        openVeg(el.dataset.veg);
        break;
      case 'season-fruit':
        openFruit(el.dataset.fruit);
        break;
      case 'who':
        showWho(false);
        break;
      case 'pick-me':
        setLocalMe(el.dataset.id);
        closeLayer();
        render();
        toast('你好，' + (member(S.me) || {}).name);
        break;
      case 'fav-scope':
        S.favScope = el.dataset.s === 'mine' ? 'mine' : 'all';
        save();
        render();
        break;
      case 'order-more':
        var wrap = el.closest('.order-wrap');
        if (wrap) wrap.classList.toggle('open');
        break;
      case 'order-del':
        if (confirm('删掉这一单？采购清单里的食材也会跟着去掉')) dropOrder(el.dataset.id, false);
        break;
      case 'order-wish':
        dropOrder(el.dataset.id, true);
        break;
      case 'wish':
        toggleWish(el.dataset.dish);
        closeLayer();
        render();
        break;
      case 'pick-img':
        openImgPicker(el.dataset.dish);
        break;
      case 'pick-local':
        pickLocalImage(el.dataset.dish);
        break;
      case 'img-refresh':
        refreshImages(true);
        toast('正在刷新图片列表');
        break;
      case 'set-img':
        S.imgMap = S.imgMap || {};
        S.imgMap[el.dataset.dish] = el.dataset.img;
        save();
        closeLayer();
        render();
        toast('图配好了');
        break;
      case 'set-img-manual':
        var pv = ($('#img-path') ? $('#img-path').value : '').trim();
        if (!pv) { toast('先填文件名或地址'); break; }
        S.imgMap = S.imgMap || {};
        S.imgMap[el.dataset.dish] = pv;
        save();
        closeLayer();
        render();
        toast('图配好了');
        break;
      case 'clear-img':
        if (S.imgMap) delete S.imgMap[el.dataset.dish];
        save();
        closeLayer();
        render();
        toast('图去掉了');
        break;
      case 'open-fridge':
        openFridge();
        break;
      case 'open-library':
        openLibrary();
        break;
      case 'lib-filter':
        S.libFilter = el.dataset.f;
        save();
        $$('.lib-chips .chip').forEach(function (c) {
          c.classList.toggle('on', c.dataset.f === S.libFilter);
        });
        refreshLib();
        break;
      case 'fridge-pick':
        var ing = el.dataset.ing;
        var fi = S.fridge.indexOf(ing);
        if (fi >= 0) S.fridge.splice(fi, 1); else S.fridge.push(ing);
        save();
        el.classList.toggle('on');
        updateFridgeFoot();
        break;
      case 'fridge-go':
        S.fridgeMode = 'result';
        renderFridgeSheet();
        break;
      case 'fridge-back':
        S.fridgeMode = 'pick';
        renderFridgeSheet();
        break;
      case 'fridge-clear':
        S.fridge = [];
        S.fridgeMode = 'pick';
        save();
        renderFridgeSheet();
        break;
      case 'fridge-open':
        closeLayer();
        openDish(el.dataset.id);
        break;
      case 'toggle-search':
        S.searching = !S.searching;
        S.query = '';
        render();
        if (S.searching) { var q = $('#q'); if (q) q.focus(); }
        break;
      case 'filter':
        S.filter = el.dataset.f;
        save();
        $$('.chip').forEach(function (c) { c.classList.toggle('on', c.dataset.f === S.filter); });
        refreshGrid();
        break;
      case 'reroll':
        ensureDaily(true);
        render();
        toast('换了一批');
        break;
      case 'close-layer':
      case 'close-dish':
        closeLayer();
        break;
      case 'fav':
        toggleFav(id);
        openDish(id);
        break;
      case 'want':
        wantDish(id);
        closeLayer();
        break;
      case 'ing-all':
        addIngredients(id);
        break;
      case 'toggle-check':
        var k = el.dataset.key;
        if (S.checked[k]) delete S.checked[k]; else S.checked[k] = true;
        save();
        el.classList.toggle('on');
        renderTabbar();
        var st = cartStats();
        var top = $('#view .progress-top');
        if (top) {
          top.innerHTML = '<strong>已买 ' + st.done + ' / ' + st.total + ' 样</strong>' +
            '<span>' + (st.total ? Math.round(st.done / st.total * 100) + '%' : '0%') + '</span>';
          var bar = $('#view .bar i');
          if (bar) bar.style.width = (st.total ? Math.round(st.done / st.total * 100) : 0) + '%';
        } else {
          render();
        }
        break;
      case 'del-extra':
        S.extra = S.extra.filter(function (x) { return x.id !== el.dataset.id; });
        save();
        render();
        break;
      case 'clear-checked':
        S.checked = {};
        save();
        render();
        toast('勾选都清掉了');
        break;
      case 'add-extra':
        addExtra();
        break;
      case 'add-wish':
        addWish();
        break;
      case 'del-wish':
        S.wishes = S.wishes.filter(function (w) { return w.id !== el.dataset.id; });
        save();
        render();
        break;
      case 'start-cook':
        startCook(id);
        break;
      case 'next-step':
        var d1 = resolveDish(cooking.id);
        stopTimer();
        cooking.i = Math.min(cooking.i + 1, d1.steps.length - 1);
        renderCook();
        break;
      case 'prev-step':
        stopTimer();
        cooking.i = Math.max(cooking.i - 1, 0);
        renderCook();
        break;
      case 'finish':
        finishCook();
        break;
      case 'timer':
        if (cookTimerId) { stopTimer(); el.classList.remove('running'); toast('暂停了'); }
        else tickTimer(parseInt(el.dataset.sec, 10) || 60);
        break;
      case 'stop-cook':
        closeLayer();
        break;
      case 'copy-code':
        copyText(location.origin + location.pathname);
        toast('邀请链接复制好了，发给家人就行');
        break;
      case 'install':
        installNow();
        break;
      case 'sync-now':
        if (cloudSyncOnce) {
          cloudSyncOnce(true);
          toast('正在同步…');
        }
        break;
      /* 隐藏入口：在「我们」页连点左上角标题 5 次才会触发，家人碰不到 */
      case 'brand-tap':
        if (S.tab !== 'us') break;
        var nowT = Date.now();
        brandTaps = (nowT - brandTapAt < 900) ? brandTaps + 1 : 1;
        brandTapAt = nowT;
        if (brandTaps >= 5) {
          brandTaps = 0;
          if (confirm('【维护模式】清空全部数据、回到初始状态？\n\n全家人的数据都会重置，包括云端那份。平时不要点。')) {
            resetAll();
          }
        }
        break;
      case 'save-member':
        saveMember(el.dataset.member);
        break;
      case 'be-me':
        setLocalMe(el.dataset.member);
        closeLayer();
        render();
        toast('这台设备现在用 ' + (member(S.me) ? member(S.me).name : '') + ' 的身份');
        break;
      case 'pick-av':
        $$('#layer .pick').forEach(function (b) { b.classList.remove('on'); });
        el.classList.add('on');
        break;
      case 'pick-avoid':
        el.classList.toggle('on');
        break;
    }
  }

  function copyText(t) {
    try {
      if (navigator.clipboard) { navigator.clipboard.writeText(t); return; }
    } catch (e) { /* 退回下面的方案 */ }
    var ta = document.createElement('textarea');
    ta.value = t;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) { /* 忽略 */ }
    ta.remove();
  }

  /* ---------------- 左滑删除 ----------------
   * 手机上按住一行往左拖，露出「放回愿望 / 删除」；也提供 ⋯ 按钮兜底 */
  var swipeEl = null, swipeX = 0, swipeY = 0, swipeDX = 0, swipeLock = false;

  document.addEventListener('touchstart', function (e) {
    var w = e.target.closest && e.target.closest('.order-wrap');
    if (!w || !e.touches || !e.touches[0]) return;
    swipeEl = w; swipeX = e.touches[0].clientX; swipeY = e.touches[0].clientY;
    swipeDX = 0; swipeLock = false;
  }, { passive: true });

  document.addEventListener('touchmove', function (e) {
    if (!swipeEl || !e.touches || !e.touches[0]) return;
    var x = e.touches[0].clientX, y = e.touches[0].clientY;
    var dx = x - swipeX, dy = y - swipeY;
    if (!swipeLock) {
      if (Math.abs(dy) > Math.abs(dx)) { swipeEl = null; return; }  // 竖着滑，交给页面滚动
      swipeLock = true;
    }
    swipeDX = dx;
    var row = swipeEl.querySelector('.row');
    if (row) {
      row.style.transition = 'none';
      row.style.transform = 'translateX(' + Math.max(-156, Math.min(0, dx)) + 'px)';
    }
  }, { passive: true });

  document.addEventListener('touchend', function () {
    if (!swipeEl) return;
    var w = swipeEl, row = w.querySelector('.row');
    if (row) { row.style.transition = ''; row.style.transform = ''; }
    if (swipeDX < -45) w.classList.add('open');
    else if (swipeDX > 45) w.classList.remove('open');
    swipeEl = null;
  }, { passive: true });

  document.addEventListener('click', function (e) {
    var actEl = e.target.closest('[data-act]');
    if (actEl) { handleAct(actEl.dataset.act, actEl); return; }
    /* 左滑露出来了，点别处先收起，别误触进详情 */
    var openWrap = e.target.closest('.order-wrap.open');
    if (openWrap) { openWrap.classList.remove('open'); return; }
    var dishEl = e.target.closest('[data-dish]');
    if (dishEl) { openDish(dishEl.dataset.dish); return; }
    var memEl = e.target.closest('[data-member]');
    if (memEl) { openMember(memEl.dataset.member); return; }
    var tabEl = e.target.closest('[data-tab]');
    if (tabEl) {
      S.tab = tabEl.dataset.tab;
      S.searching = false;
      S.query = '';
      save();
      render();
      window.scrollTo(0, 0);
    }
  });

  document.addEventListener('input', function (e) {
    if (e.target.id === 'q') {
      S.query = e.target.value;
      refreshGrid();
    }
    if (e.target.id === 'libq') {
      S.libQuery = e.target.value;
      refreshLib();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    if (e.target.id === 'extra-input') { e.preventDefault(); addExtra(); }
    if (e.target.id === 'wish-input') { e.preventDefault(); addWish(); }
  });

  /* ---------------- 启动 ---------------- */
  function render() {
    renderTabbar();
    if (S.tab === 'home') renderHome();
    else if (S.tab === 'want') renderWant();
    else if (S.tab === 'cart') renderCart();
    else renderUs();
  }

  /* 一次性迁移：把占位名（阿哲/妈妈…）换成真名并补上生日。
     云端还是旧数据时会先被采用一次，所以在 adopt 之后也跑一遍。 */
  function migrateFamily() {
    if (S.familyV === 2) return false;
    var defaults = ['阿哲', '妈妈', '爸爸', '小满', '姐姐'];
    var isDefault = S.members.length === 5 && S.members.every(function (m, i) {
      return m.name === defaults[i];
    });
    if (isDefault) {
      var old = S.members;
      S.members = window.SEED.members.map(function (s, i) {
        var o = old[i] || {};
        return {
          id: s.id, name: s.name, color: s.color,
          emoji: o.emoji || s.emoji,
          avoid: o.avoid || s.avoid.slice(),
          favs: o.favs || s.favs.slice(),
          bday: s.bday
        };
      });
    } else {
      S.members.forEach(function (m) {
        if (m.bday) return;
        window.SEED.members.forEach(function (s) {
          if (s.name === m.name) m.bday = s.bday;
        });
      });
    }
    S.familyV = 2;
    save();
    return true;
  }

  S = load();
  if (['home', 'want', 'cart', 'us'].indexOf(S.tab) < 0) S.tab = 'home';
  migrateFamily();
  var savedMe = localMe();
  if (savedMe && member(savedMe)) S.me = savedMe;
  render();
  if (!savedMe) showWho(true);
  setInterval(tickClock, 20000);

  /* 装到桌面：Service Worker 只能在 https（或 localhost）下注册 */
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* 忽略 */ });
    });
  }

  /* 深链：#dish-d2 直达菜品 / #cook-d2 直接开做 / #tab-cart 直达某个 tab */
  (function deepLink() {
    var h = String(location.hash || '').replace(/^#/, '');
    if (!h) return;
    var m = h.match(/^(dish|cook|tab|member)-(.+)$/);
    if (!m) return;
    if (m[1] === 'tab') {
      if (['home', 'want', 'cart', 'us'].indexOf(m[2]) >= 0) { S.tab = m[2]; render(); }
    } else if (m[1] === 'member') {
      if (member(m[2])) { S.tab = 'us'; render(); openMember(m[2]); }
    } else if (resolveDish(m[2])) {
      if (m[1] === 'dish') openDish(m[2]);
      else startCook(m[2]);
    }
  })();

  /* ---------------- 云端共享（填了 cloud.js 的配置才生效） ---------------- */
  if (window.CLOUD && window.CLOUD.on) {
    window.CLOUD.onChange(function () { if (S.tab === 'us') renderUs(); });

    function syncOnce(notify) {
      window.CLOUD.pull().then(function (remote) {
        /* 拉取失败：什么都别做。推上去会拿本机的初始数据覆盖全家的数据 */
        if (remote === undefined) return;
        cloudReady = true;

        if (!remote) { window.CLOUD.now(S); return; }
        var local = S.updatedAt || 0;
        if (remote.updatedAt > local) {
          if (adoptRemote(remote)) {
            migrateFamily();
            render();
            if (notify) toast('已同步家人的改动');
            return;
          }
          /* 云端那条用不了（探针数据 / 旧版本）→ 用本机的覆盖上去 */
          window.CLOUD.now(S);
          return;
        }
        /* 本机比云端新才推；两边一样就什么都不做，避免每 20 秒空推一次 */
        if (local > remote.updatedAt) window.CLOUD.now(S);
      });
    }

    syncOnce(true);
    cloudSyncOnce = syncOnce;
    refreshImages(true);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) syncOnce(false);
    });
    setInterval(function () {
      if (!document.hidden) syncOnce(false);
    }, 20000);
  }

  /* 调试用：控制台 __tt.state() 看数据，测试脚本也用它 */
  window.__tt = {
    state: function () { return S; },
    aisle: aisleOf,
    shop: shoppingData,
    cart: cartStats,
    warnings: warnings,
    visible: visibleDishes,
    resolve: resolveDish,
    mainReq: mainReq,
    fridge: fridgeMatch,
    groups: function () { return FRIDGE_GROUPS; },
    lib: function () { return LIB; },
    catalog: catalog,
    recommend: pickRecommend,
    useVeg: useVeg,
    season: function () { return { key: currentSeason(), data: seasonData(), shelf: shelfVeg() }; },
    hitSeason: hitSeason,
    isSoup: isSoup,
    wish: toggleWish,
    dropOrder: dropOrder,
    favList: favList,
    parseBday: parseBday,
    bdayLabel: bdayLabel,
    lunarMD: lunarMD,
    daysToBday: daysToBday
  };
})();

// Traditional Chinese (Taiwan) wording rules for tools/build-zht.js.
// The Simplified text (zh) is converted with OpenCC "cn → tw" (characters and variants only),
// then these reviewed rules fix what a character converter cannot know.
//
// To change a word in Traditional Chinese: add or edit a line here, run
//   npm i --no-save opencc-js@1 && node tools/build-zht.js
// and commit the regenerated files. Never edit the generated *-zht files by hand.

// BEFORE: applied to the Simplified text before OpenCC (regex or string → replacement).
exports.BEFORE = [
  // 冲 in astrology / Chinese metaphysics (六沖, 沖太歲, opposition) is 沖; only 冲突/冲动/冲劲… become 衝.
  [/冲(?![突动劲击刺])/g, "沖"]
];

// AFTER: applied to the Traditional result, in order. [what OpenCC produced, Taiwan wording, why].
exports.AFTER = [
  // Taiwan quotation marks
  ["“", "「"], ["”", "」"],
  // Wrong character choices by OpenCC
  ["熱而幹", "熱而乾", "dry, not 幹"], ["冷而幹", "冷而乾", "dry, not 幹"],
  ["藏幹", "藏干", "hidden stems (BaZi)"], ["醜", "丑", "earthly branch 丑 / Ox, not 'ugly'"],
  ["被髮", "被發"], ["髮送", "發送"], ["髮生", "發生"], ["髮現", "發現"], ["髮展", "發展"], ["髮揮", "發揮"],
  ["錶格", "表格", "table, not watch"], ["曆錶", "曆表", "ephemeris"],
  ["療愈", "療癒"], ["迴歸", "回歸", "Saturn return / tropical zodiac 回歸黃道"],
  ["聖盃", "聖杯", "tarot suit of Cups"], ["宿佔", "宿占"],
  ["併為", "並為"], ["升併發", "升並發"], ["剋制", "克制", "restraint"], ["揹負", "背負"],
  ["卓爾金歷", "卓爾金曆", "Maya Tzolk'in calendar"], ["雅歷", "雅曆"], ["哈布歷", "哈布曆"], ["神聖歷", "神聖曆"], ["Dreamspell 歷", "Dreamspell 曆", "calendars are 曆"], ["支歷", "支曆", "Panchanga 五支曆"],
  ["臺", "台", "everyday Taiwan spelling"],
  // Taiwan names and terms
  ["公元", "西元"], ["危地馬拉", "瓜地馬拉"], ["瑪雅", "馬雅"],
  ["阿卡納", "阿爾克那", "Major/Minor Arcana, Taiwan spelling"], ["36 張大桌布陣", "36 張的大桌牌陣", "Grand Tableau, not 桌布 (wallpaper)"], ["星幣", "錢幣", "tarot suit of Pentacles"],
  ["賬戶", "帳戶"], ["賬號", "帳號"],
  // Mainland wording → Taiwan wording
  ["個人信息", "個人資料"], ["信息", "資訊"], ["消息", "訊息"],
  ["數據", "資料"], ["示例", "範例"], ["設備", "裝置"], ["鏈接", "連結"], ["搜索", "搜尋"], ["實時", "即時"],
  ["點擊", "點選"], ["保存", "儲存"], ["加載", "載入"], ["設置", "設定"], ["界面", "介面"], ["自定義", "自訂"],
  ["拖動", "拖曳"], ["光標", "游標"], ["視圖", "檢視"], ["添加", "新增"], ["質量", "品質"], ["反饋", "回饋"], ["演示", "示範"], ["通過", "透過", "only used as 'via' in our texts"], ["信號", "訊號"], ["智能", "智慧"], ["小項目", "小專案"],
  ["退出登錄", "登出"], ["登錄", "登入"], ["屏幕", "螢幕"], ["視頻", "影片"], ["導出", "匯出"], ["導入", "匯入"], ["菜單", "選單"], ["電子郵箱", "電子信箱"], ["字符", "字元"], ["日曆文件", "日曆檔案"],
  ["網頁應用", "網頁應用程式"], ["照片的應用", "照片的應用程式"], ["聯繫與支持", "聯絡與支援"], ["所有支持的", "所有支援的"], ["當前", "目前"], ["佈局", "版面"], ["創建", "建立"], ["吠陀歷", "吠陀曆", "calendar"], ["存儲", "儲存"]
];

// Characters that are correct in Traditional text even though OpenCC would change them
// (used by the leftover-Simplified check).
exports.KEEP = "丑干沖台后里系只制面范准征松历发复布凶咸周注借占才克背欲象表志游采于";
// Words where a usually-Simplified character is the right Traditional one.
exports.KEEP_WORDS = ["拮据", "斗宿", "斗數", "北斗", "南斗"];

import { Translations } from '../types';

const zhTWTranslations: Translations = {
  // Toolbar items
  'toolbar.hand': '手形工具 — H',
  'toolbar.selection': '選取 — V',
  'toolbar.mind': '心智圖 — M',
  'toolbar.text': '文字 — T',
  'toolbar.arrow': '箭頭 — A',
  'toolbar.shape': '圖案',
  'toolbar.image': '圖片 — Cmd+U',
  'toolbar.extraTools': '更多工具',

  'toolbar.pen': '畫筆 — P',
  'toolbar.eraser': '橡皮擦 — E',

  'toolbar.arrow.straight': '直線箭頭',
  'toolbar.arrow.elbow': '直角箭頭',
  'toolbar.arrow.curve': '曲線箭頭',

  'toolbar.shape.rectangle': '矩形 — R',
  'toolbar.shape.ellipse': '橢圓形 — O',
  'toolbar.shape.triangle': '三角形',
  'toolbar.shape.terminal': '起點或終點',
  'toolbar.shape.noteCurlyLeft': '左大括號註解',
  'toolbar.shape.noteCurlyRight': '右大括號註解',
  'toolbar.shape.diamond': '菱形',
  'toolbar.shape.parallelogram': '平行四邊形',
  'toolbar.shape.roundRectangle': '圓角矩形',

  // Zoom controls
  'zoom.in': '放大 — Cmd++',
  'zoom.out': '縮小 — Cmd+-',
  'zoom.fit': '符合螢幕大小',
  'zoom.100': '縮放至 100%',

  // Themes
  'theme.default': '預設',
  'theme.colorful': '繽紛',
  'theme.soft': '柔和',
  'theme.retro': '復古',
  'theme.dark': '深色',
  'theme.starry': '星空',

  // Colors
  'color.none': '佈景主題色彩',
  'color.unknown': '其他顏色',
  'color.default': '黑色',
  'color.white': '白色',
  'color.gray': '灰色',
  'color.deepBlue': '深藍色',
  'color.red': '紅色',
  'color.green': '綠色',
  'color.yellow': '黃色',
  'color.purple': '紫色',
  'color.orange': '橘色',
  'color.pastelPink': '淡粉紅色',
  'color.cyan': '青色',
  'color.brown': '棕色',
  'color.forestGreen': '森林綠',
  'color.lightGray': '淺灰色',

  // General
  'general.undo': '復原',
  'general.redo': '重做',
  'general.menu': '主選單',
  'general.moreOptions': '更多選項',
  'general.duplicate': '建立複本',
  'general.delete': '刪除',
  'general.copyToClipboard': '複製到剪貼簿',
  'general.copyToClipboard.svg': 'SVG',
  'general.copyToClipboard.png': 'PNG',
  'general.copyToClipboard.transparent': '透明背景',
  'toast.copyToClipboard.svg': '已將選取的項目以 SVG 格式複製到剪貼簿',
  'toast.copyToClipboard.png': '已將選取的項目以 PNG 格式複製到剪貼簿',
  'toast.copyToClipboard.mode.transparent': '（透明背景）',

  // Language
  'language.switcher': '語言',
  'language.chinese': '中文',
  'language.traditionalChinese': '繁體中文',
  'language.english': 'English',
  'language.russian': 'Русский',
  'language.arabic': 'عربي',
  'language.vietnamese': 'Tiếng Việt',

  // Menu items
  'menu.open': '開啟檔案',
  'menu.saveFile': '儲存至目前的檔案',
  'menu.saveAsFile': '另存新檔',
  'menu.exportImage': '匯出圖片',
  'menu.exportImage.svg': 'SVG',
  'menu.exportImage.png': 'PNG',
  'menu.exportImage.jpg': 'JPG',
  'menu.cleanBoard': '清空白板',
  'menu.github': 'GitHub',

  // Dialog translations
  'dialog.mermaid.title': '將 Mermaid 轉成 Drawnix 圖表',
  'dialog.mermaid.description': '目前支援',
  'dialog.mermaid.flowchart': '流程圖',
  'dialog.mermaid.sequence': '循序圖',
  'dialog.mermaid.class': '類別圖',
  'dialog.mermaid.otherTypes': '。其他類型的圖表會以圖片顯示。',
  'dialog.mermaid.syntax': 'Mermaid 語法',
  'dialog.mermaid.placeholder': '在這裡輸入 Mermaid 圖表語法…',
  'dialog.mermaid.preview': '預覽',
  'dialog.mermaid.insert': '插入',
  'dialog.markdown.description': '自動將 Markdown 文字轉成心智圖。',
  'dialog.markdown.syntax': 'Markdown 語法',
  'dialog.markdown.placeholder': '在這裡輸入 Markdown 文字…',
  'dialog.markdown.preview': '預覽',
  'dialog.markdown.insert': '插入',
  'dialog.error.loadMermaid': '無法載入 Mermaid 函式庫',

  // Extra tools menu items
  'extraTools.mermaidToDrawnix': '將 Mermaid 轉成圖表',
  'extraTools.markdownToDrawnix': '將 Markdown 轉成心智圖',

  // Clean confirm dialog
  'cleanConfirm.title': '清空白板',
  'cleanConfirm.description': '這會清除白板上的所有內容。確定要繼續嗎？',
  'cleanConfirm.cancel': '取消',
  'cleanConfirm.ok': '確定',

  // Link popup items
  'popupLink.delLink': '移除連結',

  // Tool popup items
  'popupToolbar.fillColor': '填滿色彩',
  'popupToolbar.fontSize': '字型大小',
  'popupToolbar.fontColor': '字型色彩',
  'popupToolbar.link': '插入連結',
  'popupToolbar.stroke': '線條',
  'popupToolbar.opacity': '不透明度',

  // Text placeholders
  'textPlaceholders.link': '連結',
  'textPlaceholders.text': '文字',

  // Line tool
  'line.source': '起點',
  'line.target': '終點',
  'line.arrow': '箭頭',
  'line.none': '無',

  // Stroke style
  'stroke.solid': '實線',
  'stroke.dashed': '虛線',
  'stroke.dotted': '點線',

  // Markdown example
  'markdown.example': `# 開始囉！

  - 讓我看看這個錯誤是誰寫的 🕵️‍♂️ 🔍
    - 😯 💣
      - 原來是我自己 👈 🎯 💘

  - 居然跑不動，怎麼回事？🚫 ⚙️ ❓
    - 現在又能跑了，怎麼回事？🎢 ✨
      - 🤯 ⚡ ➡️ 🎉

  - 程式能跑 🐞 🚀
    - 就別去動它 🛑 ✋
      - 👾 💥 🏹 🎯

  ## 是男孩還是女孩？👶 ❓ 🤷

  ### 哈囉，世界！👋 🌍 ✨ 💻

  #### 哇，是程式設計師！🤯 ⌨️ 💡 👩‍💻`,

  // Draw elements text
  'draw.lineText': '文字',
  'draw.geometryText': '文字',

  // Mind map elements text
  'mind.centralText': '中心主題',
  'mind.abstractNodeText': '摘要',

  'tutorial.title': 'Drawnix',
  'tutorial.description': '在同一塊白板上製作心智圖、繪製流程圖，也能自由塗鴉',
  'tutorial.dataDescription': '所有資料都儲存在這台裝置的瀏覽器中',
  'tutorial.appToolbar': '匯出圖片、切換語言',
  'tutorial.creationToolbar': '選擇工具，開始創作',
  'tutorial.themeDescription': '切換淺色或深色主題',
};

export default zhTWTranslations;

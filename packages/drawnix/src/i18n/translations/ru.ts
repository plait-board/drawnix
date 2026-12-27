import { Translations } from '../types';

const ruTranslations: Translations = {
  // Shape library
  'shapeLibrary.title': 'Библиотека фигур',
  'shapeLibrary.close': 'Закрыть',
  'shapeLibrary.search': 'Поиск фигур',
  'shapeLibrary.category': 'Категория фигур',
  'shapeLibrary.all': 'Все фигуры',
  'shapeLibrary.technology': 'Техника',
  'shapeLibrary.places': 'Места',
  'shapeLibrary.work': 'Работа',
  'shapeLibrary.custom': 'Мои фигуры',
  'shapeLibrary.laptop': 'Ноутбук',
  'shapeLibrary.server': 'Серверная стойка',
  'shapeLibrary.camera': 'Фотоаппарат',
  'shapeLibrary.robot': 'Робот',
  'shapeLibrary.house': 'Дом',
  'shapeLibrary.hospital': 'Больница',
  'shapeLibrary.store': 'Магазин',
  'shapeLibrary.park': 'Парк',
  'shapeLibrary.calendar': 'Календарь',
  'shapeLibrary.briefcase': 'Портфель',
  'shapeLibrary.chart': 'Столбчатая диаграмма',
  'shapeLibrary.target': 'Мишень',
  'shapeLibrary.empty': 'Фигуры не найдены',
  'shapeLibrary.add': 'Добавить выбранное',
  'shapeLibrary.import': 'Импорт JSON',
  'shapeLibrary.export': 'Экспорт моих фигур',
  'shapeLibrary.name': 'Название фигуры',
  'shapeLibrary.save': 'Сохранить',
  'shapeLibrary.selectionHelp':
    'Выберите от 1 до 24 фигур без текста и поворота. Подходят прямоугольники, эллипсы, треугольники и ромбы.',
  'shapeLibrary.invalidName':
    'Начните с буквы или цифры. Максимум 48 символов. Допустимы буквы, цифры, пробелы, дефисы и знаки подчёркивания.',
  'shapeLibrary.invalidFile':
    'Неверный файл. Выберите JSON-файл библиотеки размером до 128 KiB. В нём должно быть от 1 до 48 фигур.',
  'shapeLibrary.storageError':
    'Не удалось открыть или сохранить локальную библиотеку. Лимиты для всей библиотеки — 48 фигур и 128 KiB.',

  // Toolbar items
  'toolbar.hand': 'Рука — H',
  'toolbar.selection': 'Выделение — V',
  'toolbar.mind': 'Mind-карта — M',
  'toolbar.text': 'Текст — T',
  'toolbar.arrow': 'Стрелка — A',
  'toolbar.shape': 'Фигуры',
  'toolbar.image': 'Изображение — Cmd+U',
  'toolbar.extraTools': 'Дополнительно',

  'toolbar.pen': 'Карандаш — P',
  'toolbar.eraser': 'Ластик — E',

  'toolbar.arrow.straight': 'Прямая стрелка',
  'toolbar.arrow.elbow': 'Ломаная стрелка',
  'toolbar.arrow.curve': 'Кривая стрелка',

  'toolbar.shape.rectangle': 'Прямоугольник — R',
  'toolbar.shape.ellipse': 'Эллипс — O',
  'toolbar.shape.triangle': 'Треугольник',
  'toolbar.shape.terminal': 'Останов',
  'toolbar.shape.noteCurlyLeft': 'Фигурная заметка — слева',
  'toolbar.shape.noteCurlyRight': 'Фигурная заметка — справа',
  'toolbar.shape.diamond': 'Ромб',
  'toolbar.shape.parallelogram': 'Параллелограмм',
  'toolbar.shape.roundRectangle': 'Скруглённый прямоугольник',

  // Zoom controls
  'zoom.in': 'Увеличить — Cmd++',
  'zoom.out': 'Уменьшить — Cmd+-',
  'zoom.fit': 'По размеру экрана',
  'zoom.100': 'Сбросить к 100%',

  // Themes
  'theme.default': 'Стандартная',
  'theme.colorful': 'Красочная',
  'theme.soft': 'Мягкая',
  'theme.retro': 'Старинная',
  'theme.dark': 'Тёмная',
  'theme.starry': 'Звёздная',

  // Colors
  'color.none': 'Автоматически',
  'color.unknown': 'Другой цвет',
  'color.default': 'Чёрный',
  'color.white': 'Белый',
  'color.gray': 'Серый',
  'color.deepBlue': 'Голубой',
  'color.red': 'Красный',
  'color.green': 'Зелёный',
  'color.yellow': 'Жёлтый',
  'color.purple': 'Фиолетовый',
  'color.orange': 'Оранжевый',
  'color.pastelPink': 'Розовый',
  'color.cyan': 'Лиловый',
  'color.brown': 'Коричневый',
  'color.forestGreen': 'Сосновный',
  'color.lightGray': 'Светло-серый',

  // General
  'general.undo': 'Отменить',
  'general.redo': 'Вернуть',
  'general.menu': 'Меню приложения',
  'general.moreOptions': 'Дополнительно',
  'general.duplicate': 'Дублировать',
  'general.delete': 'Удалить',

  'general.copyToClipboard': 'Копировать в буфер обмена',
  'general.copyToClipboard.svg': 'SVG',
  'general.copyToClipboard.png': 'PNG',
  'general.copyToClipboard.transparent': 'Прозрачный фон',
  'toast.copyToClipboard.svg': 'Выбранные элементы скопированы в буфер обмена как SVG',
  'toast.copyToClipboard.png': 'Выбранные элементы скопированы в буфер обмена как PNG',
  'toast.copyToClipboard.mode.transparent': '(Прозрачный фон)',
  // Language
  'language.switcher': 'Language',
  'language.chinese': '中文',
  'language.english': 'English',
  'language.russian': 'Русский',
  'language.arabic': 'عربي',
  'language.vietnamese': 'Tiếng Việt',

  // Menu items
  'menu.open': 'Открыть',
  'menu.saveFile': 'Сохранить в текущий файл',
  'menu.saveAsFile': 'Сохранить как',
  'menu.exportImage': 'Экспортировать',
  'menu.exportImage.svg': 'SVG',
  'menu.exportImage.png': 'PNG',
  'menu.exportImage.jpg': 'JPG',
  'menu.cleanBoard': 'Очистить доску',
  'menu.github': 'GitHub',

  // Dialog translations
  'dialog.mermaid.title': 'Mermaid в Drawnix',
  'dialog.mermaid.description': 'Поддерживаются',
  'dialog.mermaid.flowchart': 'блок-схемы',
  'dialog.mermaid.sequence': 'диаграммы последовательностей',
  'dialog.mermaid.class': 'диаграммы классов',
  'dialog.mermaid.otherTypes': ' и другие диаграммы (преобразуются в изображения).',
  'dialog.mermaid.syntax': 'Синтаксис Mermaid',
  'dialog.mermaid.placeholder': 'Введите сюда описание вашей Mermaid-диаграммы…',
  'dialog.mermaid.preview': 'Предпросмотр',
  'dialog.mermaid.insert': 'Вставить',
  'dialog.markdown.description':
    'Поддерживается автоматическое преобразование синтаксиса Markdown в mind-карты.',
  'dialog.markdown.syntax': 'Синтаксис Markdown',
  'dialog.markdown.placeholder': 'Введите сюда описание вашего текста Markdown…',
  'dialog.markdown.preview': 'Предпросмотр',
  'dialog.markdown.insert': 'Вставить',
  'dialog.error.loadMermaid': 'Не удалось загрузить библотеку Mermaid',

  // Extra tools menu items
  'extraTools.mermaidToDrawnix': 'Mermaid в Drawnix',
  'extraTools.markdownToDrawnix': 'Markdown в Drawnix',

  // Clean confirm dialog
  'cleanConfirm.title': 'Очистить доску',
  'cleanConfirm.description': 'Это удалит всё содержимое доски. Вы хотите продолжить?',
  'cleanConfirm.cancel': 'Отмена',
  'cleanConfirm.ok': 'ОК',

  // Link popup items
  'popupLink.delLink': 'Удалить ссылку',

  // Tool popup items
  'popupToolbar.fillColor': 'Цвет заливки',
  'popupToolbar.fontSize': 'Размер шрифта',
  'popupToolbar.fontColor': 'Цвет текста',
  'popupToolbar.link': 'Вставить ссылку',
  'popupToolbar.stroke': 'Контур',
  'popupToolbar.opacity': 'Прозрачность',

  // Text placeholders
  'textPlaceholders.link': 'Ссылка',
  'textPlaceholders.text': 'Текст',

  // Line tool
  'line.source': 'Начало',
  'line.target': 'Конец',
  'line.arrow': 'Стрелка',
  'line.none': 'Нет',

  // Stroke style
  'stroke.solid': 'Сплошной',
  'stroke.dashed': 'Штриховой',
  'stroke.dotted': 'Пунктирный',

  //markdown example
  'markdown.example': `# I have started

  - Let me see who made this bug 🕵️ ♂️ 🔍
    - 😯 💣
      - Turns out it was me 👈 🎯 💘

  - Unexpectedly, it cannot run; why is that 🚫 ⚙️ ❓
    - Unexpectedly, it can run now; why is that? 🎢 ✨
      - 🤯 ⚡ ➡️ 🎉

  - What can run 🐞 🚀
    - then do not touch it 🛑 ✋
      - 👾 💥 🏹 🎯

  ## Boy or girl 👶 ❓ 🤷 ♂️ ♀️

  ### Hello world 👋 🌍 ✨ 💻

  #### Wow, a programmer 🤯 ⌨️ 💡 👩 💻`,

  // Draw elements text
  'draw.lineText': 'Текст',
  'draw.geometryText': 'Текст',

  // Mind map elements text
  'mind.centralText': 'Центральная тема',
  'mind.abstractNodeText': 'Резюме',

  'tutorial.title': 'Drawnix',
  'tutorial.description':
    'Универсальная доска: майнд-карты, блок-схемы, свободное рисование и многое другое',
  'tutorial.dataDescription': 'Все данные хранятся локально в вашем браузере',
  'tutorial.appToolbar': 'Экспорт, настройки языка, ...',
  'tutorial.creationToolbar': 'Выберите инструмент, чтобы начать творить',
  'tutorial.themeDescription': 'Переключение между светлой и тёмной темами',
};

export default ruTranslations;

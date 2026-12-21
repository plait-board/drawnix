import { Translations } from '../types';

const ptBRTranslations: Translations = {
  // Toolbar items
  'toolbar.hand': 'Mão — H',
  'toolbar.selection': 'Seleção — V',
  'toolbar.mind': 'Mapa Mental — M',
  'toolbar.text': 'Texto — T',
  'toolbar.arrow': 'Seta — A',
  'toolbar.shape': 'Forma',
  'toolbar.image': 'Imagem — Cmd+U',
  'toolbar.extraTools': 'Ferramentas Extras',

  'toolbar.pen': 'Caneta — P',
  'toolbar.eraser': 'Borracha — E',

  'toolbar.arrow.straight': 'Seta Reta',
  'toolbar.arrow.elbow': 'Seta em Cotovelo',
  'toolbar.arrow.curve': 'Seta Curva',

  'toolbar.shape.rectangle': 'Retângulo — R',
  'toolbar.shape.ellipse': 'Elipse — O',
  'toolbar.shape.triangle': 'Triângulo',
  'toolbar.shape.terminal': 'Terminal',
  'toolbar.shape.noteCurlyLeft': 'Nota Curva — Esquerda',
  'toolbar.shape.noteCurlyRight': 'Nota Curva — Direita',
  'toolbar.shape.diamond': 'Losango',
  'toolbar.shape.parallelogram': 'Paralelogramo',
  'toolbar.shape.roundRectangle': 'Retângulo Arredondado',

  // Zoom controls
  'zoom.in': 'Aumentar Zoom — Cmd++',
  'zoom.out': 'Diminuir Zoom — Cmd+-',
  'zoom.fit': 'Ajustar à Tela',
  'zoom.100': 'Zoom em 100%',

  // Themes
  'theme.default': 'Padrão',
  'theme.colorful': 'Colorido',
  'theme.soft': 'Suave',
  'theme.retro': 'Retrô',
  'theme.dark': 'Escuro',
  'theme.starry': 'Estrelado',

  // Colors
  'color.none': 'Cor do Tópico',
  'color.unknown': 'Outra Cor',
  'color.default': 'Preto Básico',
  'color.white': 'Branco',
  'color.gray': 'Cinza',
  'color.deepBlue': 'Azul Profundo',
  'color.red': 'Vermelho',
  'color.green': 'Verde',
  'color.yellow': 'Amarelo',
  'color.purple': 'Roxo',
  'color.orange': 'Laranja',
  'color.pastelPink': 'Rosa Pastel',
  'color.cyan': 'Ciano',
  'color.brown': 'Marrom',
  'color.forestGreen': 'Verde Floresta',
  'color.lightGray': 'Cinza Claro',

  // General
  'general.undo': 'Desfazer',
  'general.redo': 'Refazer',
  'general.menu': 'Menu do Aplicativo',
  'general.moreOptions': 'Mais Opções',
  'general.duplicate': 'Duplicar',
  'general.delete': 'Excluir',
  'general.copyToClipboard': 'Copiar para a Área de Transferência',
  'general.copyToClipboard.svg': 'SVG',
  'general.copyToClipboard.png': 'PNG',
  'general.copyToClipboard.transparent': 'Transparente',
  'toast.copyToClipboard.svg': 'Itens selecionados copiados como SVG para a área de transferência',
  'toast.copyToClipboard.png': 'Itens selecionados copiados como PNG para a área de transferência',
  'toast.copyToClipboard.mode.transparent': '(Fundo transparente)',
  // Language
  'language.switcher': 'Idioma',
  'language.chinese': '中文',
  'language.english': 'English',
  'language.russian': 'Русский',
  'language.arabic': 'عربي',
  'language.vietnamese': 'Tiếng Việt',
  'language.portuguese': 'Português (Brasil)',
  // Menu items
  'menu.open': 'Abrir',
  'menu.saveFile': 'Salvar no arquivo atual',
  'menu.saveAsFile': 'Salvar Como',
  'menu.exportImage': 'Exportar Imagem',
  'menu.exportImage.svg': 'SVG',
  'menu.exportImage.png': 'PNG',
  'menu.exportImage.jpg': 'JPG',
  'menu.cleanBoard': 'Limpar Quadro',
  'menu.github': 'GitHub',

  // Dialog translations
  'dialog.mermaid.title': 'Mermaid para Drawnix',
  'dialog.mermaid.description': 'Atualmente suporta',
  'dialog.mermaid.flowchart': 'fluxogramas',
  'dialog.mermaid.sequence': 'diagramas de sequência',
  'dialog.mermaid.class': 'diagramas de classe',
  'dialog.mermaid.otherTypes': ' e outros tipos de diagrama (renderizados como imagens).',
  'dialog.mermaid.syntax': 'Sintaxe Mermaid',
  'dialog.mermaid.placeholder': 'Escreva aqui a definição do seu gráfico Mermaid…',
  'dialog.mermaid.preview': 'Pré-visualização',
  'dialog.mermaid.insert': 'Inserir',
  'dialog.markdown.description': 'Suporta a conversão automática de Markdown para mapa mental.',
  'dialog.markdown.syntax': 'Sintaxe Markdown',
  'dialog.markdown.placeholder': 'Escreva aqui a definição do seu texto em Markdown...',
  'dialog.markdown.preview': 'Pré-visualização',
  'dialog.markdown.insert': 'Inserir',
  'dialog.error.loadMermaid': 'Falha ao carregar a biblioteca Mermaid',

  // Extra tools menu items
  'extraTools.mermaidToDrawnix': 'Mermaid para Drawnix',
  'extraTools.markdownToDrawnix': 'Markdown para Drawnix',

  // Clean confirm dialog
  'cleanConfirm.title': 'Limpar Quadro',
  'cleanConfirm.description': 'Isso vai limpar o quadro inteiro. Deseja continuar?',
  'cleanConfirm.cancel': 'Cancelar',
  'cleanConfirm.ok': 'OK',

  // Link popup items
  'popupLink.delLink': 'Excluir Link',

  // Tool popup items
  'popupToolbar.fillColor': 'Cor de Preenchimento',
  'popupToolbar.fontSize': 'Tamanho da Fonte',
  'popupToolbar.fontColor': 'Cor da Fonte',
  'popupToolbar.link': 'Inserir Link',
  'popupToolbar.stroke': 'Traço',
  'popupToolbar.opacity': 'Opacidade',

  // Text placeholders
  'textPlaceholders.link': 'Link',
  'textPlaceholders.text': 'Texto',

  // Line tool
  'line.source': 'Início',
  'line.target': 'Fim',
  'line.arrow': 'Seta',
  'line.none': 'Nenhuma',

  // Stroke style
  'stroke.solid': 'Sólido',
  'stroke.dashed': 'Tracejado',
  'stroke.dotted': 'Pontilhado',

  //markdown example
  'markdown.example': `# Comecei

  - Deixa eu ver quem fez esse bug 🕵️ ♂️ 🔍
    - 😯 💣
      - Fui eu 👈 🎯 💘

  - Não roda; por quê 🚫 ⚙️ ❓
    - Agora roda; por quê? 🎢 ✨
      - 🤯 ⚡ ➡️ 🎉

  - Se está rodando 🐞 🚀
    - então não mexe 🛑 ✋
      - 👾 💥 🏹 🎯

  ## Menino ou menina 👶 ❓ 🤷 ♂️ ♀️

  ### Olá, mundo 👋 🌍 ✨ 💻

  #### Uau, um programador 🤯 ⌨️ 💡 👩 💻`,

  // Draw elements text
  'draw.lineText': 'Texto',
  'draw.geometryText': 'Texto',

  // Mind map elements text
  'mind.centralText': 'Tópico Central',
  'mind.abstractNodeText': 'Resumo',

  'tutorial.title': 'Drawnix',
  'tutorial.description':
    'Quadro branco tudo-em-um, com mapas mentais, fluxogramas, desenho livre e mais',
  'tutorial.dataDescription': 'Todos os dados ficam salvos localmente no seu navegador',
  'tutorial.appToolbar': 'Exportar, configurações de idioma, ...',
  'tutorial.creationToolbar': 'Selecione uma ferramenta para começar a criar',
  'tutorial.themeDescription': 'Alterne entre os temas claro e escuro',
};

export default ptBRTranslations;

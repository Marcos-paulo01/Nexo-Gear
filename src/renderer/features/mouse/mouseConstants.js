(function () {
  const Nexo = (window.Nexo = window.Nexo || {});

  const BUTTON_LABELS = [
    { number: 1, tag: '1', name: 'Botão Esquerdo', sub: 'Clique principal', iso: { x: 24, y: 22, zoom: 2.05 }, front: { x: 45, y: 58, zoom: 2.1 } },
    { number: 2, tag: '2', name: 'Botão Direito', sub: 'Clique secundário', iso: { x: 47, y: 12, zoom: 2.05 }, front: { x: 19, y: 49, zoom: 2.1 } },
    { number: 3, tag: '3', name: 'Scroll (Meio)', sub: 'Clique da rodinha', iso: { x: 32, y: 14, zoom: 2.35 }, front: { x: 31, y: 54, zoom: 2.4 } },
    { number: 7, tag: '4', name: 'Lateral Avançar', sub: 'Lateral da frente', iso: { x: 26, y: 42, zoom: 2.35 }, front: { x: 63, y: 58, zoom: 2.4 } },
    { number: 8, tag: '5', name: 'Lateral Voltar', sub: 'Lateral de trás', iso: { x: 40, y: 53, zoom: 2.35 }, front: { x: 74, y: 52, zoom: 2.4 } },
    { number: 5, tag: '6', name: 'Superior DPI+', sub: 'Botão superior 1', iso: { x: 50, y: 23, zoom: 2.45 }, front: { x: 45, y: 41, zoom: 2.5 } },
    { number: 6, tag: '7', name: 'Superior DPI-', sub: 'Botão superior 2', iso: { x: 58, y: 28, zoom: 2.45 }, front: { x: 51, y: 36, zoom: 2.5 } },
    { number: 18, tag: '↑', name: 'Scroll Cima', sub: 'Rolar para cima', iso: { x: 28, y: 9, zoom: 2.35 }, front: { x: 27, y: 44, zoom: 2.4 } },
    { number: 17, tag: '↓', name: 'Scroll Baixo', sub: 'Rolar para baixo', iso: { x: 37, y: 19, zoom: 2.35 }, front: { x: 36, y: 63, zoom: 2.4 } },
    { number: 4, tag: 'D', name: 'Botão DPI (Base)', sub: 'Ciclo de DPI', iso: null, front: null },
  ];

  const ACTION_OPTIONS = [
    { code: 0x02, label: 'Clique Esquerdo', cat: 'mouse' },
    { code: 0x03, label: 'Clique Direito', cat: 'mouse' },
    { code: 0x04, label: 'Clique do Meio', cat: 'mouse' },
    { code: 0x06, label: 'Avançar (Forward)', cat: 'mouse' },
    { code: 0x05, label: 'Voltar (Backward)', cat: 'mouse' },
    { code: 0x07, label: 'Duplo Clique', cat: 'mouse' },
    { code: 0x08, label: 'Disparo Rápido', cat: 'mouse' },
    { code: 0x09, label: 'Scroll Cima', cat: 'mouse' },
    { code: 0x0a, label: 'Scroll Baixo', cat: 'mouse' },
    { code: 0x01, label: 'Desativado', cat: 'mouse' },

    { code: 0x0d, label: 'Trocar DPI (Ciclo)', cat: 'dpi' },
    { code: 0x0e, label: 'Aumentar DPI (DPI+)', cat: 'dpi' },
    { code: 0x0f, label: 'Diminuir DPI (DPI-)', cat: 'dpi' },
    { code: 0x10, label: 'Mira Precisa (Sniper)', cat: 'dpi' },
    { code: 0x34, label: 'Trocar Perfil', cat: 'dpi' },
    { code: 0x40, label: 'Trocar Polling Rate', cat: 'dpi' },

    { code: 0x18, label: 'Play / Pause', cat: 'media' },
    { code: 0x17, label: 'Próxima Faixa', cat: 'media' },
    { code: 0x16, label: 'Faixa Anterior', cat: 'media' },
    { code: 0x1a, label: 'Mudo (Mute)', cat: 'media' },
    { code: 0x1b, label: 'Volume +', cat: 'media' },
    { code: 0x1c, label: 'Volume -', cat: 'media' },

    { code: 0x11, label: 'Atalho de Teclado', cat: 'keyboard' },
  ];

  const DOM_CODE_TO_HID = (() => {
    const map = {};
    for (let i = 0; i < 26; i++) map['Key' + String.fromCharCode(65 + i)] = 0x04 + i;
    for (let i = 1; i <= 9; i++) map['Digit' + i] = 0x1e + (i - 1);
    map.Digit0 = 0x27;
    for (let i = 1; i <= 12; i++) map['F' + i] = 0x3a + (i - 1);
    Object.assign(map, {
      Enter: 0x28, Escape: 0x29, Backspace: 0x2a, Tab: 0x2b, Space: 0x2c,
      Minus: 0x2d, Equal: 0x2e, BracketLeft: 0x2f, BracketRight: 0x30,
      Backslash: 0x31, Semicolon: 0x33, Quote: 0x34, Backquote: 0x35,
      Comma: 0x36, Period: 0x37, Slash: 0x38, CapsLock: 0x39,
      PrintScreen: 0x46, ScrollLock: 0x47, Pause: 0x48, Insert: 0x49,
      Home: 0x4a, PageUp: 0x4b, Delete: 0x4c, End: 0x4d, PageDown: 0x4e,
      ArrowRight: 0x4f, ArrowLeft: 0x50, ArrowDown: 0x51, ArrowUp: 0x52,
    });
    return map;
  })();

  Nexo.mouseConstants = { BUTTON_LABELS, ACTION_OPTIONS, DOM_CODE_TO_HID };
})();

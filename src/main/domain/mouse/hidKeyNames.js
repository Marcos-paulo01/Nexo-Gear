const KEY_NAMES = {
  0x00: 'Nenhum',
};

for (let i = 0; i < 26; i++) {
  KEY_NAMES[0x04 + i] = String.fromCharCode(65 + i);
}

for (let i = 0; i < 10; i++) {
  KEY_NAMES[0x1e + i] = String((i + 1) % 10);
}

Object.assign(KEY_NAMES, {
  0x28: 'Enter',
  0x29: 'Esc',
  0x2a: 'Backspace',
  0x2b: 'Tab',
  0x2c: 'Espaço',
  0x2d: '-',
  0x2e: '=',
  0x2f: '[',
  0x30: ']',
  0x31: '\\',
  0x33: ';',
  0x34: "'",
  0x35: '`',
  0x36: ',',
  0x37: '.',
  0x38: '/',
  0x39: 'Caps Lock',
});

for (let i = 0; i < 12; i++) {
  KEY_NAMES[0x3a + i] = `F${i + 1}`;
}

Object.assign(KEY_NAMES, {
  0x46: 'Print Screen',
  0x47: 'Scroll Lock',
  0x48: 'Pause',
  0x49: 'Insert',
  0x4a: 'Home',
  0x4b: 'Page Up',
  0x4c: 'Delete',
  0x4d: 'End',
  0x4e: 'Page Down',
  0x4f: 'Seta Direita',
  0x50: 'Seta Esquerda',
  0x51: 'Seta Baixo',
  0x52: 'Seta Cima',
  0x53: 'Num Lock',
  0x54: 'Num /',
  0x55: 'Num *',
  0x56: 'Num -',
  0x57: 'Num +',
  0x58: 'Num Enter',
  0x59: 'Num 1',
  0x5a: 'Num 2',
  0x5b: 'Num 3',
  0x5c: 'Num 4',
  0x5d: 'Num 5',
  0x5e: 'Num 6',
  0x5f: 'Num 7',
  0x60: 'Num 8',
  0x61: 'Num 9',
  0x62: 'Num 0',
  0x63: 'Num .',
  0xe0: 'Ctrl Esq',
  0xe1: 'Shift Esq',
  0xe2: 'Alt Esq',
  0xe3: 'Win Esq',
  0xe4: 'Ctrl Dir',
  0xe5: 'Shift Dir',
  0xe6: 'Alt Dir',
  0xe7: 'Win Dir',
});

const DOM_CODE_TO_HID = {};
for (let i = 0; i < 26; i++) {
  DOM_CODE_TO_HID['Key' + String.fromCharCode(65 + i)] = 0x04 + i;
}
for (let i = 1; i <= 9; i++) {
  DOM_CODE_TO_HID['Digit' + i] = 0x1e + (i - 1);
}
DOM_CODE_TO_HID['Digit0'] = 0x27;
for (let i = 1; i <= 12; i++) {
  DOM_CODE_TO_HID['F' + i] = 0x3a + (i - 1);
}
Object.assign(DOM_CODE_TO_HID, {
  Enter: 0x28,
  Escape: 0x29,
  Backspace: 0x2a,
  Tab: 0x2b,
  Space: 0x2c,
  Minus: 0x2d,
  Equal: 0x2e,
  BracketLeft: 0x2f,
  BracketRight: 0x30,
  Backslash: 0x31,
  Semicolon: 0x33,
  Quote: 0x34,
  Backquote: 0x35,
  Comma: 0x36,
  Period: 0x37,
  Slash: 0x38,
  CapsLock: 0x39,
  PrintScreen: 0x46,
  ScrollLock: 0x47,
  Pause: 0x48,
  Insert: 0x49,
  Home: 0x4a,
  PageUp: 0x4b,
  Delete: 0x4c,
  End: 0x4d,
  PageDown: 0x4e,
  ArrowRight: 0x4f,
  ArrowLeft: 0x50,
  ArrowDown: 0x51,
  ArrowUp: 0x52,
  NumLock: 0x53,
  NumpadDivide: 0x54,
  NumpadMultiply: 0x55,
  NumpadSubtract: 0x56,
  NumpadAdd: 0x57,
  NumpadEnter: 0x58,
  Numpad1: 0x59,
  Numpad2: 0x5a,
  Numpad3: 0x5b,
  Numpad4: 0x5c,
  Numpad5: 0x5d,
  Numpad6: 0x5e,
  Numpad7: 0x5f,
  Numpad8: 0x60,
  Numpad9: 0x61,
  Numpad0: 0x62,
  NumpadDecimal: 0x63,
  ControlLeft: 0xe0,
  ShiftLeft: 0xe1,
  AltLeft: 0xe2,
  MetaLeft: 0xe3,
  ControlRight: 0xe4,
  ShiftRight: 0xe5,
  AltRight: 0xe6,
  MetaRight: 0xe7,
});

function keyName(code) {
  return KEY_NAMES[code] || `0x${Number(code).toString(16).padStart(2, '0')}`;
}

module.exports = {
  KEY_NAMES,
  DOM_CODE_TO_HID,
  keyName,
};

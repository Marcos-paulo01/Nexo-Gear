(function (root) {
  function resolvePadModeGuide(mode) {
    if (mode === 'hid-config') {
      return {
        mode: 'hid-config',
        online: true,
        writable: true,
        showBanner: false,
        tone: 'ok',
        title: 'HID Config · Memória liberada',
        message: 'Controle pronto para leitura e gravação na memória interna.',
        footerClean: 'Sincronizado com o controle',
        footerDirty: 'Alterações não salvas',
        commitTooltip: 'Gravar perfil na memória interna do 8BitDo Ultimate',
      };
    }

    if (mode === 'xinput') {
      return {
        mode: 'xinput',
        online: true,
        writable: false,
        showBanner: true,
        tone: 'info',
        title: 'Modo 2.4G XInput (Testador ao vivo)',
        message: 'O testador funciona normalmente aqui. Para gravar na memória do 8BitDo, mude a chavinha traseira para modo D (HID) e aguarde reconectar.',
        footerClean: 'Modo XInput (somente teste)',
        footerDirty: 'Modo XInput · mude para D para gravar',
        commitTooltip: 'Mude a chavinha traseira do 8BitDo para modo D (HID) para liberar a gravação',
      };
    }

    const isIdle = mode === 'idle';
    return {
      mode: isIdle ? 'idle' : 'disconnected',
      online: false,
      writable: false,
      showBanner: true,
      tone: 'warn',
      title: isIdle ? 'Receptor 2.4G em standby' : 'Controle desconectado',
      message: 'Ligue o 8BitDo em modo D (HID) para editar e gravar na memória, ou em modo X (2.4G) para usar o testador ao vivo.',
      footerClean: 'Controle desconectado',
      footerDirty: 'Controle offline',
      commitTooltip: 'Conecte o 8BitDo em modo D (HID) para gravar na memória',
    };
  }

  const api = { resolvePadModeGuide };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root && typeof root === 'object') {
    const Nexo = (root.Nexo = root.Nexo || {});
    Nexo.padModeGuide = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

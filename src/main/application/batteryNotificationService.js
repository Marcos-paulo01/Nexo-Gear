const { Notification } = require('electron');
const { createTrayIcon } = require('../presentation/trayIconRenderer');

class BatteryNotificationService {
  constructor({ getSettings }) {
    this.getSettings = getSettings;
    this.notifiedLow = false;
    this.notifiedFull = false;
  }

  notify(title, body, percent, charging) {
    if (!Notification.isSupported()) return;
    try {
      new Notification({
        title,
        body,
        icon: createTrayIcon(true, percent, charging),
      }).show();
    } catch {}
  }

  handleBatteryEvent(ev) {
    const settings = this.getSettings();
    if (!settings || !settings.batteryNotifEnabled || !ev) return;

    const threshold = settings.batteryLowThreshold || 20;
    if (ev.charging) {
      this.notifiedLow = false;
      const isFull = ev.percent >= 100 || ev.stateName === 'full';
      if (!isFull || this.notifiedFull) return;

      this.notifiedFull = true;
      this.notify('Attack Shark X6 — Carga Completa', 'A bateria do mouse atingiu 100%!', ev.percent, true);
      return;
    }

    this.notifiedFull = false;
    if (ev.percent <= threshold && !this.notifiedLow) {
      this.notifiedLow = true;
      this.notify(
        'Attack Shark X6 — Bateria Baixa',
        `A bateria do mouse está em ${ev.percent}%. Coloque na base ou conecte o cabo USB-C.`,
        ev.percent,
        false
      );
      return;
    }

    if (ev.percent > threshold + 5) {
      this.notifiedLow = false;
    }
  }
}

module.exports = BatteryNotificationService;

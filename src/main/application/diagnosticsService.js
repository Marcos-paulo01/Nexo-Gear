const os = require('os');
const mouseProto = require('../domain/mouse/mouseProtocol');
const padProto = require('../domain/gamepad/eightBitDoProtocol');

const KNOWN_VENDORS = new Set([mouseProto.VENDOR_ID, padProto.VID_8BITDO]);

function formatHexId(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—';
  return `0x${value.toString(16).toUpperCase().padStart(4, '0')}`;
}

function defaultListHidDevices() {
  const HID = require('node-hid');
  return HID.devices();
}

function formatDiagnosticsReport(snapshot) {
  const lines = [
    `=== Nexo Gear v${snapshot.app.version} — Relatório de Diagnóstico HID ===`,
    `Gerado em: ${snapshot.generatedAt}`,
    `Ambiente: ${snapshot.app.platform} ${snapshot.app.release} (${snapshot.app.arch}) · Electron ${snapshot.app.electron} · Node ${snapshot.app.node}`,
    '',
    '[Attack Shark X6]',
    `  Status: ${snapshot.mouse.connected ? 'Conectado' : 'Desconectado'}`,
    `  Conexão: ${snapshot.mouse.connectionType}`,
    `  VID/PID: ${snapshot.mouse.vendorIdHex} / ${snapshot.mouse.productIdHex}`,
    `  Bateria: ${snapshot.mouse.batteryLabel}`,
    '',
    '[8BitDo Ultimate]',
    `  Status: ${snapshot.gamepad.connected ? 'Online' : 'Offline'} (modo: ${snapshot.gamepad.mode})`,
    `  Produto: ${snapshot.gamepad.product}`,
    `  VID/PID: ${snapshot.gamepad.vendorIdHex} / ${snapshot.gamepad.productIdHex}`,
    '',
    `[Interfaces HID relevantes (${snapshot.hidInterfaces.length} de ${snapshot.totalHidCount} dispositivos HID no sistema)]`,
  ];

  if (snapshot.hidError) {
    lines.push(`  Erro ao enumerar HID: ${snapshot.hidError}`);
  } else if (!snapshot.hidInterfaces.length) {
    lines.push('  Nenhuma interface HID dos periféricos suportados detectada.');
  } else {
    for (const iface of snapshot.hidInterfaces) {
      lines.push(
        `  - ${iface.product} | VID ${iface.vendorIdHex} PID ${iface.productIdHex} | iface=${iface.interface} usagePage=${iface.usagePageHex}`
      );
    }
  }

  return lines.join('\n');
}

class DiagnosticsService {
  constructor({ mouseService, gamepadAdapter, appVersion, listHidDevices = defaultListHidDevices }) {
    this.mouseService = mouseService;
    this.gamepadAdapter = gamepadAdapter;
    this.appVersion = String(appVersion || '0.0.0');
    this.listHidDevices = listHidDevices;
  }

  getHidDiagnostics() {
    const mouseStatus = this.mouseService?.getStatus?.() || { connected: false, device: null, battery: null };
    const padStatus = this.gamepadAdapter?.scan?.() || { connected: false, mode: 'disconnected', product: null, productId: null };

    let totalHidCount = 0;
    let hidInterfaces = [];
    let hidError = null;

    try {
      const all = this.listHidDevices() || [];
      totalHidCount = all.length;
      hidInterfaces = all
        .filter(d => KNOWN_VENDORS.has(d.vendorId))
        .map(d => ({
          product: d.product || (d.vendorId === mouseProto.VENDOR_ID ? 'Attack Shark X6' : '8BitDo Ultimate'),
          vendorId: d.vendorId,
          productId: d.productId,
          vendorIdHex: formatHexId(d.vendorId),
          productIdHex: formatHexId(d.productId),
          interface: typeof d.interface === 'number' ? d.interface : '—',
          usagePageHex: formatHexId(d.usagePage),
        }));
    } catch (err) {
      hidError = err && err.message ? err.message : 'Falha ao enumerar dispositivos HID.';
    }

    const batt = mouseStatus.battery;
    const batteryLabel = batt && typeof batt.percent === 'number'
      ? `${batt.percent}%${batt.charging ? ' (Carregando)' : ''}`
      : '—';

    const snapshot = {
      generatedAt: new Date().toISOString(),
      app: {
        version: this.appVersion,
        electron: process.versions.electron || '—',
        node: process.versions.node || '—',
        platform: os.platform(),
        release: os.release(),
        arch: os.arch(),
      },
      mouse: {
        connected: Boolean(mouseStatus.connected),
        product: mouseStatus.device?.product || 'Attack Shark X6',
        connectionType: mouseStatus.device?.connectionType || '—',
        vendorIdHex: formatHexId(mouseStatus.device?.vendorId),
        productIdHex: formatHexId(mouseStatus.device?.productId),
        batteryLabel,
      },
      gamepad: {
        connected: Boolean(padStatus.connected),
        mode: padStatus.mode || 'disconnected',
        product: padStatus.product || '8BitDo Ultimate',
        vendorIdHex: padStatus.productId ? formatHexId(padProto.VID_8BITDO) : '—',
        productIdHex: formatHexId(padStatus.productId),
      },
      totalHidCount,
      hidInterfaces,
      hidError,
    };

    snapshot.reportText = formatDiagnosticsReport(snapshot);
    return snapshot;
  }
}

module.exports = {
  formatHexId,
  formatDiagnosticsReport,
  DiagnosticsService,
};

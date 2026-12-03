const EventEmitter = require('events');
const HID = require('node-hid');
const p8 = require('../../domain/gamepad/eightBitDoProtocol');

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

class EightBitDoManager extends EventEmitter {
  constructor() {
    super();
    this.status = {
      connected: false,
      mode: 'disconnected',
      product: null,
      productId: null,
      path: null,
    };
    this._pollTimer = null;
    this._queue = Promise.resolve();
  }

  scan() {
    const devs = HID.devices().filter(d => d.vendorId === p8.VID_8BITDO);
    const hidCfg = devs.find(d => p8.CONFIGURABLE_PIDS.includes(d.productId));
    const xbox = devs.find(d => d.productId === 0x3106 || d.productId === 0x310b);
    const idle = devs.find(d => d.productId === 0x3109);

    let next;
    if (hidCfg) {
      next = {
        connected: true,
        mode: 'hid-config',
        product: hidCfg.product || '8BitDo Ultimate 2.4G',
        productId: hidCfg.productId,
        path: hidCfg.path,
      };
    } else if (xbox) {
      next = {
        connected: true,
        mode: 'xinput',
        product: xbox.product || '8BitDo Ultimate 2.4G (XInput)',
        productId: xbox.productId,
        path: xbox.path,
      };
    } else if (idle) {
      next = {
        connected: false,
        mode: 'idle',
        product: 'Receptor 8BitDo (Controle desligado)',
        productId: idle.productId,
        path: idle.path,
      };
    } else {
      next = {
        connected: false,
        mode: 'disconnected',
        product: null,
        productId: null,
        path: null,
      };
    }

    const changed = next.mode !== this.status.mode || next.productId !== this.status.productId;
    this.status = next;
    if (changed) {
      this.emit('status', this.status);
    }
    return this.status;
  }

  startWatcher() {
    this.scan();

    this._pollTimer = setInterval(() => this.scan(), 4500);
  }

  stopWatcher() {
    if (this._pollTimer) {
      clearInterval(this._pollTimer);
      this._pollTimer = null;
    }
  }

  _enqueue(fn) {
    const next = this._queue.then(fn, fn);
    this._queue = next.catch(() => {});
    return next;
  }

  readConfig() {
    return this._enqueue(async () => {
      this.scan();
      if (this.status.mode !== 'hid-config' || !this.status.path) {
        return {
          mode: this.status.mode,
          writable: false,
          config: p8.createDefaultConfig(),
        };
      }

      const dev = new HID.HID(this.status.path);
      try {

        dev.write(Array.from(p8.buildSimpleCommand(p8.CMD_REPORT_STATE, 0)));
        await sleep(80);
        try { dev.readTimeout(250); } catch {}

        const out = Buffer.alloc(p8.CONFIG_SIZE, 0);
        let offset = 0;

        while (offset < p8.CONFIG_SIZE) {
          const remaining = p8.CONFIG_SIZE - offset;
          const chunkLen = Math.min(p8.MAX_CHUNK_SIZE, remaining);
          const req = p8.buildReadChunkPacket(offset, chunkLen);
          let gotChunk = false;

          for (let attempt = 0; attempt < 10 && !gotChunk; attempt++) {
            dev.write(Array.from(req));
            const resp = dev.readTimeout(300);
            if (resp && resp.length >= 18 && resp[0] === p8.STATUS_SUCCESS && resp[1] === p8.TRANSFER_TYPE) {
              const rBuf = Buffer.from(resp);
              const rCmd = rBuf.readUInt16LE(2);
              const rLen = rBuf.readUInt16LE(6);
              if (rCmd === p8.CMD_READ_RESPONSE && rLen > 0) {
                const copyLen = Math.min(rLen, p8.CONFIG_SIZE - offset);
                rBuf.copy(out, offset, 18, 18 + copyLen);
                offset += copyLen;
                gotChunk = true;
              }
            }
          }
          if (!gotChunk) {
            throw new Error(`Timeout ao ler memória do 8BitDo no offset ${offset}`);
          }
        }

        return {
          mode: this.status.mode,
          writable: true,
          config: p8.parseConfigBuffer(out),
        };
      } finally {
        try { dev.close(); } catch {}
      }
    });
  }

  writeConfig(cfg) {
    return this._enqueue(async () => {
      this.scan();
      if (this.status.mode !== 'hid-config' || !this.status.path) {
        throw new Error('Para gravar na memória interna do 8BitDo, mude a chavinha traseira do controle para modo D (HID) e reconecte.');
      }

      const fullBuf = p8.buildConfigBuffer(cfg);
      const dev = new HID.HID(this.status.path);
      try {
        dev.write(Array.from(p8.buildSimpleCommand(p8.CMD_REPORT_STATE, 0)));
        await sleep(80);
        try { dev.readTimeout(250); } catch {}

        let offset = 0;
        while (offset < p8.CONFIG_SIZE) {
          const remaining = p8.CONFIG_SIZE - offset;
          const chunkLen = Math.min(p8.MAX_CHUNK_SIZE, remaining);
          const req = p8.buildWriteChunkPacket(offset, fullBuf.subarray(offset, offset + chunkLen));
          let acked = false;

          for (let attempt = 0; attempt < 10 && !acked; attempt++) {
            dev.write(Array.from(req));
            const resp = dev.readTimeout(300);
            if (resp && resp.length >= 8 && resp[0] === p8.STATUS_SUCCESS && resp[1] === p8.TRANSFER_TYPE) {
              const rBuf = Buffer.from(resp);
              if (rBuf.readUInt16LE(2) === p8.CMD_WRITE) {
                offset += chunkLen;
                acked = true;
              }
            }
          }
          if (!acked) {
            throw new Error(`Falha ao gravar memória do 8BitDo no offset ${offset}`);
          }
        }

        dev.write(Array.from(p8.buildSimpleCommand(p8.CMD_SAVE, p8.SUB_SAVE)));
        await sleep(120);
        try { dev.readTimeout(400); } catch {}
        return true;
      } finally {
        try { dev.close(); } catch {}
      }
    });
  }
}

module.exports = EightBitDoManager;

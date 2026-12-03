const https = require('https');
const os = require('os');

function parseSemverParts(raw) {
  const cleaned = String(raw || '').trim().replace(/^v/i, '').split('-')[0];
  const parts = cleaned.split('.').map(n => Number.parseInt(n, 10));
  if (parts.length < 1 || parts.some(n => Number.isNaN(n) || n < 0)) return null;
  return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
}

function compareSemver(current, latest) {
  const cur = parseSemverParts(current);
  const lat = parseSemverParts(latest);
  if (!cur || !lat) return 0;
  for (let i = 0; i < 3; i++) {
    if (lat[i] > cur[i]) return 1;
    if (lat[i] < cur[i]) return -1;
  }
  return 0;
}

function defaultHttpGet(url, headers, timeoutMs) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers, timeout: timeoutMs }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => resolve({ statusCode: res.statusCode || 0, body }));
    });
    req.on('timeout', () => {
      req.destroy(new Error('Tempo limite excedido ao consultar o GitHub.'));
    });
    req.on('error', reject);
  });
}

function parseReleasePayload(currentVersion, statusCode, body, repoUrl) {
  if (statusCode === 404) {
    return {
      status: 'no-releases',
      currentVersion,
      releaseUrl: `${repoUrl}/releases`,
    };
  }
  if (statusCode === 403) {
    return {
      status: 'error',
      currentVersion,
      error: 'Limite de consultas da API do GitHub atingido. Tente novamente mais tarde.',
    };
  }
  if (statusCode < 200 || statusCode >= 300) {
    return {
      status: 'error',
      currentVersion,
      error: `Resposta inesperada do GitHub (HTTP ${statusCode}).`,
    };
  }

  let data;
  try {
    data = JSON.parse(body || '{}');
  } catch {
    return {
      status: 'error',
      currentVersion,
      error: 'Resposta inválida recebida do GitHub.',
    };
  }

  const rawTag = String(data.tag_name || data.name || '').trim();
  const latestVersion = rawTag.replace(/^v/i, '');
  if (!latestVersion) {
    return {
      status: 'no-releases',
      currentVersion,
      releaseUrl: `${repoUrl}/releases`,
    };
  }

  const cmp = compareSemver(currentVersion, latestVersion);
  const releaseUrl = typeof data.html_url === 'string' && data.html_url.startsWith('https://')
    ? data.html_url
    : `${repoUrl}/releases`;

  return {
    status: cmp > 0 ? 'update-available' : 'up-to-date',
    currentVersion,
    latestVersion,
    releaseUrl,
    releaseNotes: typeof data.body === 'string' ? data.body.trim().slice(0, 500) : '',
    publishedAt: data.published_at || null,
  };
}

class UpdateService {
  constructor({
    currentVersion,
    repoOwner = 'Marcos-paulo01',
    repoName = 'Nexo-Gear',
    httpGet = defaultHttpGet,
    timeoutMs = 6000,
  }) {
    this.currentVersion = String(currentVersion || '0.0.0');
    this.repoOwner = repoOwner;
    this.repoName = repoName;
    this.repoUrl = `https://github.com/${repoOwner}/${repoName}`;
    this.apiUrl = `https://api.github.com/repos/${repoOwner}/${repoName}/releases/latest`;
    this.httpGet = httpGet;
    this.timeoutMs = timeoutMs;
    this.lastResult = null;
  }

  getAboutInfo() {
    return {
      name: 'Nexo Gear',
      version: this.currentVersion,
      electron: process.versions.electron || '—',
      node: process.versions.node || '—',
      platform: os.platform(),
      release: os.release(),
      arch: os.arch(),
      repoUrl: this.repoUrl,
      lastUpdateCheck: this.lastResult,
    };
  }

  async checkForUpdates() {
    const headers = {
      'User-Agent': `Nexo-Gear/${this.currentVersion}`,
      Accept: 'application/vnd.github+json',
    };
    try {
      const { statusCode, body } = await this.httpGet(this.apiUrl, headers, this.timeoutMs);
      const result = parseReleasePayload(this.currentVersion, statusCode, body, this.repoUrl);
      this.lastResult = { ...result, checkedAt: new Date().toISOString() };
      return this.lastResult;
    } catch (err) {
      const result = {
        status: 'error',
        currentVersion: this.currentVersion,
        error: err && err.message ? err.message : 'Sem conexão com o GitHub.',
        checkedAt: new Date().toISOString(),
      };
      this.lastResult = result;
      return result;
    }
  }
}

module.exports = {
  compareSemver,
  parseReleasePayload,
  UpdateService,
};

'use strict';

const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { performance } = require('node:perf_hooks');

const root = path.resolve(__dirname, '..');
const core = {
  qimen: ['check-qimen-page.js'],
  bazi: ['check-bazi-page.js', 'check-bazi-glossary.js', 'check-bazi-shensha.cjs', 'check-useful-arbitration.js'],
  liuyao: ['check-liuyao-page.js','check-solar-pillars.js'],
  ziwei: ['check-ziwei-page.js'],
  daily: ['check-daily-page.js'],
  tip: ['check-p0-compliance.cjs', 'check-p2.cjs', 'check-qrcode.cjs', 'check-worker.cjs'],
  shared: ['check-baselines.js', 'check-birth-time.js', 'check-deepseek-client.js', 'check-module-nav.cjs','check-dist-sync.js'],
};
const [moduleName, ...flags] = process.argv.slice(2);

function usage() {
  console.log(`Usage: node tests/run.js <${[...Object.keys(core), 'smoke'].join('|')}> [--browser]`);
  console.log('Browser checks start a local fixture server and use Microsoft Edge (PW_CHANNEL=msedge) with Playwright (PLAYWRIGHT_PATH if needed).');
}

if (moduleName === '--help' && !flags.length) {
  usage();
} else if ((!Object.hasOwn(core, moduleName) && moduleName !== 'smoke') ||
  flags.length > 1 || flags.some(flag => flag !== '--browser')) {
  usage();
  process.exitCode = 2;
} else {
  const modules = moduleName === 'smoke' ? Object.keys(core) : [moduleName];
  const scripts = new Set(modules.flatMap(name => core[name]));
  if (flags.length) scripts.add('check-11b-edge.cjs');

  for (const script of scripts) {
    const start = performance.now();
    const result = spawnSync(process.execPath, [path.join(__dirname, script)], {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 8 * 1024 * 1024,
    });
    const seconds = ((performance.now() - start) / 1000).toFixed(2);
    const skip = result.status === 0 && /^SKIP(?:\s|:).*/mi.exec(result.stdout || '');
    const passed = result.status === 0 && !result.error && !skip;
    console.log(`${passed ? 'PASS' : skip ? 'SKIP' : 'FAIL'} ${script} (${seconds}s)`);
    if (passed) continue;

    process.exitCode = 1;
    const summary = result.error?.message || (skip && skip[0]) ||
      (result.stderr || result.stdout || `Process exited: ${result.signal ?? result.status}`).trim();
    console.log(summary.split(/\r?\n/).slice(0, 12).join('\n').slice(0, 1800));
  }
}

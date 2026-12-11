'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {root,dist,manifest,buildManifest} = require('../scripts/build-dist.cjs');
const engineBlobs = {
  'bazi-engine.js': 'e5719b043b7d6b211f850d9f24bb5a216642ed43',
  'qimen.js': '7c451882f34a55471be4bcc956713c64ac2cd1c5',
  'ziwei-engine.js': '92231ec55c4d9aa4a81d93dabaf5336a97a33ca1',
  'liuyao-engine.js': '4484b4213fe970c045c4de46ad3981f59f07d28f',
  'daily-engine.js': '7451d5b2c800197c539bdbffc3af68d079d3fdf4',
};
const frozen = ['worker/schema.sql','worker/migrations','worker/wrangler.toml','CNAME','robots.txt',
  'sitemap.xml','site-analytics.js','site-notice.js','vendor/qrcode-generator.js'];
assert.equal(execFileSync('git',['status','--short','--',...frozen],{cwd:root,encoding:'utf8'}),'');
assert.equal(execFileSync('git',['diff','--name-only','2401191','--',...frozen],{cwd:root,encoding:'utf8'}),'');
for (const boot of ['shared-boot.bundle.js','liuyao-boot.bundle.js']) {
  const files=manifest[boot];
  assert(files.indexOf('site-notice.js')>=0 && files.indexOf('site-notice.js')<files.indexOf('deepseek-client.js'));
}
assert.deepEqual(manifest['site-service.bundle.js'],['vendor/qrcode-generator.js','site-service.js']);
const builds = buildManifest();
const engines = ['bazi-engine.js','qimen.js','ziwei-engine.js','liuyao-engine.js','daily-engine.js'];
assert.equal(Object.keys(builds).length,9);
assert.deepEqual(fs.readdirSync(dist).sort(),Object.keys(builds).sort());
for (const [file,generated] of Object.entries(builds)) {
  assert.deepEqual(fs.readFileSync(path.join(dist,file)),Buffer.from(generated),file+' is out of sync');
  for (const match of generated.matchAll(/url\(["']?(\.\.\/\.\.\/fonts\/[^"')]+)/g)) assert(fs.existsSync(path.resolve(dist,match[1])),match[1]);
  assert(!/url\(["']?fonts\//.test(generated), file+' has an unrevised font path');
}
for (const file of engines) {
  const bytes=fs.readFileSync(path.join(root,file));
  // The existing daily-engine checkout uses CRLF, while its Git blob uses LF.
  const gitBytes=file==='daily-engine.js'?Buffer.from(bytes.toString('utf8').replace(/\r\n/g,'\n')):bytes;
  assert.equal(crypto.createHash('sha1').update('blob '+gitBytes.length+'\0').update(gitBytes).digest('hex'),engineBlobs[file],file);
  for (const [bundle,sources] of Object.entries(manifest)) {
    assert(!sources.includes(file),file+' in '+bundle);
    assert(!builds[bundle].includes(bytes.toString('utf8').replace(/\r\n/g,'\n').trimEnd()),file+' copied into '+bundle);
  }
}
const pages={index:'qimen',bazi:'bazi',liuyao:'liuyao-post',ziwei:'ziwei',daily:'daily'};
const versions=Object.fromEntries(Object.keys(manifest).map(name=>[name,'20261212.11b']));
assert.deepEqual(Object.keys(versions).sort(),Object.keys(manifest).sort());
const href=name=>'assets/dist/'+name+'?v='+versions[name];
for (const [page,style] of Object.entries(pages)) {
  const html=fs.readFileSync(path.join(root,page+'.html'),'utf8');
  const links=[...html.matchAll(/<link rel="(preload|stylesheet)"[^>]*href="([^"]+)"/g)];
  const scripts=[...html.matchAll(/<script src="([^"]+)"([^>]*)>/g)];
  const css=style+'.bundle.css',boot=page==='liuyao'?'liuyao-boot.bundle.js':'shared-boot.bundle.js';
  assert.deepEqual(links.filter(item=>item[1]==='preload').map(item=>item[2]),[href(css)],page);
  assert.deepEqual(links.filter(item=>item[1]==='stylesheet').map(item=>item[2]),
    page==='liuyao'?['premium-base.css?v=20261209.1',href(css)]:[href(css)],page);
  assert.equal(scripts.filter(item=>item[1]===href(boot)).length,1,page);
  const ui=scripts.filter(item=>item[1]===href('shared-ui.bundle.js'));
  assert.equal(ui.length,page==='daily'?0:1,page);
  if (ui.length) assert.equal(/\bdefer\b/.test(ui[0][2]),page!=='ziwei',page);
  assert.equal(scripts.filter(item=>item[1]===href("site-service.bundle.js") && /\bdefer\b/.test(item[2])).length,1,page);
  const sources=[...manifest["site-service.bundle.js"],...manifest[css],...manifest[boot],...(ui.length?manifest['shared-ui.bundle.js']:[])];
  for (const item of [...links,...scripts]) {
    const name=item[0].startsWith('<link')?item[2]:item[1];
    assert(!(sources.includes(name.split('?')[0])&&!(page==='liuyao'&&name.startsWith('premium-base.css?'))),page+' duplicates '+name);
  }
  const offset=value=>scripts.findIndex(item=>item[1].startsWith(value));
  assert(offset('site-analytics.js?v=20261110.2')>=0 && offset('site-analytics.js?v=20261110.2')<offset(href(boot)),page);
  if (page==='index') assert(offset('qimen.js')>=0&&offset('qimen.js')<offset('solar-pillars.js'));
  if (page==='liuyao') assert(offset('qimen.js')>=0&&offset('qimen.js')<offset(href(boot))&&offset(href(boot))<offset('liuyao-engine.js'));
  if (page==='ziwei') assert(offset(href(boot))<offset('vendor/iztro/')&&offset('vendor/iztro/')<offset('ziwei-engine.js')&&offset(href('shared-ui.bundle.js'))<offset('ziwei-premium.js'));
  if (page==='daily') assert(offset(href(boot))<offset('bazi-engine.js')&&offset('bazi-engine.js')<offset('daily-engine.js'));
}

const forbidden=/API_KEY_STORAGE|\bapiKey\b|API Key|api\.deepseek\.com|\bonRetry\b|maxTokens\s*:\s*16384|财运投资|得失风险|健康疾病|预测线索|不收集个人信息|serviceWorker\s*\.\s*register/;
for (const file of [...fs.readdirSync(root).filter(name=>/\.(html|[cm]?js|css)$/.test(name) && !name.startsWith('check-')), ...Object.keys(builds).map(name=>'assets/dist/'+name)]) {
  assert.doesNotMatch(fs.readFileSync(path.join(root,file),'utf8'),forbidden,file);
}
console.log('PASS nine deterministic bundles, five page contracts, frozen assets and production compliance scan');

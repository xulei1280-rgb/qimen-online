'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync('deepseek-client.js', 'utf8');
const token = 'a'.repeat(64);
function load(storage = new Map()) {
  const events = new Map();
  const context = { TextEncoder, AbortController, events, addEventListener: (name, listener) => events.set(name, listener), localStorage: { getItem: k => storage.get(k) || null, setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k) } };
  vm.createContext(context); vm.runInContext(source, context); return context;
}
const response = (body, ok = true, status = ok ? 200 : 429) => ({ ok, status, async json() { return body; } });
const question = [{ role: 'user', content: '请说明盘面。' }];
async function run() {
  const storage = new Map([['qimen_deepseek_api_key', 'old-secret-never-send'], ['qimen_api_base', 'http://localhost:8787/']]);
  const root = load(storage), client = root.DeepSeekClient, calls = [], analytics = [];
  root.SiteAnalytics = { track(event) { analytics.push(event); } };
  assert.equal(storage.has('qimen_deepseek_api_key'), false);
  assert.equal(root.QIMEN_API_BASE, 'http://localhost:8787');
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return response(url.endsWith('/credential') ? { credential: token } : { choices: [{ message: { content: ' answer ' } }] });
  };
  const results = await Promise.all([1, 2].map(() => client.requestFinal({ messages: [{ role: 'user', content: 'test' }], maxTokens: 16384, fetchImpl })));
  assert.ok(results.every(r => r.answer === 'answer' && r.retried === false));
  assert.equal(calls.filter(c => c.url.endsWith('/credential')).length, 1, 'parallel first requests share credential issuance');
  const chats = calls.filter(c => c.url.endsWith('/chat'));
  assert.equal(chats.length, 2); assert.equal(chats[0].init.headers.Authorization, 'Bearer ' + token);
  assert.deepEqual(JSON.parse(chats[0].init.body), { messages: [{ role: 'user', content: 'test' }], max_tokens: 4096 });
  assert.ok(!JSON.stringify(calls).includes('old-secret-never-send')); assert.ok(!JSON.stringify(calls).includes('model'));
  assert.equal(storage.get('qimen_credential'), token);
  assert.deepEqual(analytics, ['AI 解读调用', 'AI 解读调用']);
  let attempts = 0;
  await assert.rejects(client.requestFinal({ messages: question, fetchImpl: async () => { attempts++; return response({ choices: [{ finish_reason: 'length', message: { content: '' } }] }); } }), /重试会消耗额度/);
  assert.equal(attempts, 1, 'no automatic retry');
  for (const code of ['quota_credential', 'quota_ip', 'quota_site']) {
    attempts = 0;
    await assert.rejects(client.requestFinal({ messages: question, fetchImpl: async () => { attempts++; return response({ error: { code, message: '今日全站额度已用完', retry_at: 123 } }, false); } }), e => e.code === code && e.retryAt === 123 && e.message === '今天的免费 AI 次数用完了，排盘还能继续用。AI 解读有一点成本；若喜欢本站，可以点「请作者喝杯奶茶」。不支持也完全没问题。');
    assert.equal(attempts, 1);
  }
  await assert.rejects(client.requestFinal({ messages: question, fetchImpl: async () => response({ error: { code: 'quota_lifetime', message: '本设备凭证的 100 次免费 AI 已用完' } }, false) }), e => e.code === 'quota_lifetime' && e.message === '本设备凭证的 100 次免费 AI 已用完' && !e.retryAt);
  await assert.rejects(client.requestFinal({ messages: question, fetchImpl: async () => response({ choices: [{ finish_reason: 'content_filter', message: { content: '' } }] }) }), /内容过滤/);
  assert.equal(load().QIMEN_API_BASE, 'https://api.qimenbazi.cn');
  for (const page of ['index.html', 'bazi.html', 'liuyao.html', 'ziwei.html', 'daily.html']) {
    const html = fs.readFileSync(page, 'utf8');
    assert.ok(html.includes('assets/dist/site-service.bundle.js?v=20261212.11b'), page + ' shared feedback/support');
    assert.doesNotMatch(html, /API_KEY_STORAGE|apiKey|API Key|api\.deepseek\.com/);
  }
  for (const path of ['deepseek-client.js', 'site-service.js', 'ziwei-page.js']) assert.doesNotMatch(fs.readFileSync(path, 'utf8'), /API_KEY_STORAGE|apiKey|API Key|api\.deepseek\.com/);
  await checkBudget();
  await checkCredentials();
  await checkPublicText();
  console.log('deepseek client checks ok: Worker-only requests, legacy secret removal, shared credential, limits, no automatic retries');
}
async function checkBudget() {
  const root = load(), client = root.DeepSeekClient, calls = [], events = [];
  root.SiteAnalytics = { track: event => events.push(event) };
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return response(url.endsWith('/credential') ? { credential: token } : { choices: [{ message: { content: '测试回答' } }] });
  };
  const ask = (messages, options) => client.requestFinal({ messages, fetchImpl, ...options });
  const msg = (role, content) => ({ role, content });
  const history = Array.from({ length: 20 }, (_, i) => [msg('user', '历史问 ' + i), msg('assistant', '答'.repeat(1300))]).flat();
  const directory = msg('user', '以下是按重要层级整理的冻结证据目录（JSON）');
  const safety = msg('system', '原始问事与安全约束');
  const ack = msg('assistant', '收到本地冻结证据');
  const latest = msg('user', '本次问题');
  for (const messages of [[msg('user', '中'.repeat(24000))], [msg('user', 'a'.repeat(24001))],
    [msg('user', '🌱'.repeat(12001))], [safety, ...history, latest]]) {
    await assert.rejects(ask(messages, { budgetMode: 'strict' }), e => e.code === 'input_too_long' && /减少勾选/.test(e.message));
  }
  await assert.rejects(ask([msg('user', '中'.repeat(24000))], { includeDiary: true }), /减少勾选/);
  await assert.rejects(ask([safety, msg('user', '中'.repeat(24000))]), /缩短问题/);
  assert.deepEqual(calls, [], 'oversize requests never issue a credential or post chat');
  assert.deepEqual(events, []);
  const messages = [safety, directory, ack, ...history, latest];
  await ask(messages);
  const sent = JSON.parse(calls.at(-1).init.body);
  assert.deepEqual(sent.messages.slice(0, 3), [safety, directory, ack]);
  assert.deepEqual(sent.messages.at(-1), latest);
  const retained = sent.messages.slice(3, -1);
  assert.deepEqual(retained, history.slice(history.length - retained.length), 'retains a suffix of complete pairs');
  assert.ok(retained.length > 0 && retained.length < history.length);
  assert.ok(sent.messages.length <= 40 && sent.messages.reduce((total, message) => total + message.content.length, 0) <= 24000);
  assert.ok(Buffer.byteLength(calls.at(-1).init.body) <= 65536);
  assert.equal(messages.length, 44, 'saved conversation is not shortened');
  const short = Array.from({ length: 20 }, (_, i) => [msg('user', '问' + i), msg('assistant', '答')]).flat();
  await ask([safety, ...short, latest]);
  assert.equal(JSON.parse(calls.at(-1).init.body).messages.length, 40);
  await ask([msg('user', 'a'.repeat(24000))], { budgetMode: 'strict' });
  const overhead = Buffer.byteLength(JSON.stringify({ messages: [msg('user', '')], max_tokens: 4096 }));
  const exactlyBytes = '中'.repeat(Math.floor((65536 - overhead) / 3)) + 'x'.repeat((65536 - overhead) % 3);
  await ask([msg('user', exactlyBytes)], { budgetMode: 'strict' });
  assert.equal(Buffer.byteLength(calls.at(-1).init.body), 65536);
  const count = calls.length;
  await assert.rejects(ask([msg('user', exactlyBytes + 'x')]), /过长/);
  assert.equal(calls.length, count);
}

async function checkCredentials() {
  const storage = new Map(), root = load(storage), client = root.DeepSeekClient;
  const other = 'b'.repeat(64), third = 'c'.repeat(64), calls = [];
  const fetchImpl = async (url, init) => { calls.push({ url, init }); return response({ paid_remaining: 135 }); };
  assert.equal(client.getStoredCredential(), '');
  assert.equal(await client.getQuota({ fetchImpl }), null);
  assert.equal(calls.length, 0);
  assert.equal(await client.verifyCredential(other.toUpperCase().match(/.{8}/g).join(' - '), { fetchImpl }).then(q => q.paid_remaining), 135);
  assert.equal(calls[0].url, 'https://api.qimenbazi.cn/api/quota');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer ' + other);
  assert.equal(storage.has('qimen_credential'), false);
  await assert.rejects(client.verifyCredential('bad', { fetchImpl }), e => e.code === 'invalid_credential');
  assert.equal(calls.length, 1);
  client.applyCredential(other);
  for (const [status, code] of [[401, 'invalid_credential'], [404, 'not_found'], [429, 'rate_limit']]) {
    await assert.rejects(client.getQuota({ fetchImpl: async () => response({}, false, status) }), e => e.status === status && e.code === code);
    assert.equal(client.getStoredCredential(), other);
  }
  await assert.rejects(client.getQuota({ fetchImpl: async () => { throw new Error('private'); } }), e => e.code === 'network_unavailable');
  const setter = root.localStorage.setItem;
  root.localStorage.setItem = () => {};
  assert.throws(() => client.applyCredential(third), e => e.code === 'credential_storage');
  assert.equal(client.getStoredCredential(), other);
  root.localStorage.setItem = setter;
  storage.set('qimen_credential', third);
  root.events.get('storage')({ key: 'qimen_credential', newValue: third });
  assert.equal(client.getStoredCredential(), third);
  await client.getQuota({ fetchImpl });
  assert.equal(calls.at(-1).init.headers.Authorization, 'Bearer ' + third);
  storage.set('qimen_credential', token);
  assert.throws(() => client.applyCredential(other, { expectedCredential: third }), e => e.code === 'credential_changed');
  assert.equal(storage.get('qimen_credential'), token, 'an unread storage event must not overwrite a newer credential');


  const empty = load(), waitingClient = empty.DeepSeekClient;
  let release, signal, sent = 0;
  const pending = waitingClient.requestFinal({ messages: question, fetchImpl: (url, init) => {
    if (!url.endsWith('/credential')) { sent++; throw new Error('unexpected chat'); }
    signal = init.signal;
    return new Promise(resolve => { release = resolve; });
  } });
  waitingClient.applyCredential(other);
  assert.equal(signal.aborted, true);
  release(response({ credential: token }));
  await assert.rejects(pending, e => e.code === 'credential_changed');
  assert.equal(waitingClient.getStoredCredential(), other);
  assert.equal(sent, 0);
}

async function checkPublicText() {
  const client = load().DeepSeekClient;
  assert.equal(client.MODEL, 'deepseek-flash');
  for (const model of ['DeepSeek-V4.1-Flash-1017', 'deepseek-v4-flash-vision-exp', 'DeepSeek V4 Pro', 'DeepSeek_R1_Distill_Qwen_32B', 'DeepSeekV4.1-Flash-1017', 'DeepSeek-V3.2.Speciale', 'deepseek-reasoner']) {
    assert.equal(client.publicText('由 ' + model + ' 处理'), '由 DeepSeek 处理');
    assert.equal(client.extractAnswer({ choices: [{ message: { content: model } }] }), 'DeepSeek');
  }
  assert.throws(() => client.extractAnswer({ refunded: true, choices: [{ finish_reason: 'length', message: { content: '' } }] }), /本次未计入次数/);
  assert.throws(() => client.extractAnswer({ refunded: false }), /退还次数已用完/);
  assert.throws(() => client.extractAnswer({ refunded: true, choices: [{ finish_reason: 'content_filter' }] }), /内容过滤/);
  await assert.rejects(client.verifyCredential(token, { fetchImpl: async () => response({ error: { message: 'DeepSeek-v4.1-flash-1017 错误' } }, false, 503) }), /DeepSeek 错误/);
}

run().catch(error => { console.error(error); process.exitCode = 1; });

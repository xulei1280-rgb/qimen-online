(function (root, factory) {
  var client = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = client;
  if (root) root.DeepSeekClient = client;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  var MODEL = 'deepseek-flash', CREDENTIAL_KEY = 'qimen_credential';
  var base = root.QIMEN_API_BASE || 'https://api.qimenbazi.cn';
  var credential = '', generation = 0, pendingCredential;
  try {
    root.localStorage.removeItem('qimen_deepseek_api_key');
    base = root.localStorage.getItem('qimen_api_base') || base;
    credential = normalizeCredential(root.localStorage.getItem(CREDENTIAL_KEY));
  } catch (error) { /* A new credential can still work for this page session. */ }
  root.QIMEN_API_BASE = base.replace(/\/+$/, '');

  function publicText(value) {
    return String(value ?? '').replace(/\bdeepseek(?:(?:[\s_-]*[rv]\d+(?:\.\d+)*|[\s_-]+\d+(?:\.\d+)+|[\s_-]+(?:flash|pro|chat|reasoner|coder|math))(?:[\s_.-]+(?:flash|pro|vision|exp|preview|distill|qwen|llama|speciale|lite|chat|reasoner|coder|math|\d[\w.]*))*)\b/gi, 'DeepSeek');
  }

  function clientError(code, message) {
    var error = new Error(message);
    error.code = code;
    return error;
  }

  function normalizeCredential(value) {
    var token = typeof value === 'string' ? value.replace(/[\s-]/g, '').toLowerCase() : '';
    return /^[a-f0-9]{64}$/.test(token) ? token : '';
  }

  function getStoredCredential() { return credential; }

  function notifyCredential(reason) {
    if (typeof root.CustomEvent === 'function') root.dispatchEvent(new root.CustomEvent('qimen:credential', { detail: { reason: reason } }));
  }

  function credentialChanged() {
    return clientError('credential_changed', '访问凭证已切换，请重新操作。');
  }

  function switchCredential(token, reason) {
    credential = token;
    generation++;
    var issue = pendingCredential;
    pendingCredential = undefined;
    if (issue) issue.controller.abort();
    notifyCredential(reason);
  }

  function applyCredential(rawToken, options) {
    var token = normalizeCredential(rawToken);
    if (!token) throw clientError('invalid_credential', '请检查凭证码格式。');
    try {
      var storage = root.localStorage;
      if (options?.expectedCredential !== undefined && normalizeCredential(storage.getItem(CREDENTIAL_KEY)) !== options.expectedCredential) {
        throw credentialChanged();
      }
      storage.setItem(CREDENTIAL_KEY, token);
      if (storage.getItem(CREDENTIAL_KEY) !== token) throw new Error();
    } catch (error) {
      if (error.code === 'credential_changed') throw error;
      throw clientError('credential_storage', '无法确认凭证已保存。本页没有切换凭证，请检查浏览器存储。');
    }
    if (token !== credential) switchCredential(token, 'restored');
    return token;
  }

  if (root.addEventListener) root.addEventListener('storage', function (event) {
    if (event.key !== CREDENTIAL_KEY && event.key !== null) return;
    var token;
    try {
      if (event.storageArea && event.storageArea !== root.localStorage) return;
      token = normalizeCredential(root.localStorage.getItem(CREDENTIAL_KEY));
    } catch (error) { return; }
    if (token !== credential) switchCredential(token, 'storage');
  });

  function extractAnswer(body) {
    var choice = body && body.choices && body.choices[0];
    var answer = choice && choice.message && typeof choice.message.content === 'string' ? choice.message.content.trim() : '';
    if (answer) return publicText(answer);
    var reason = choice && choice.finish_reason;
    if (reason === 'content_filter') throw new Error('AI 因内容过滤没有返回回答，请调整问题后重试。');
    if (body?.refunded === true) throw new Error('AI 未生成可用回答，本次未计入次数。退还额度每天最多 3 次，请稍后再试。');
    if (body?.refunded === false) throw new Error('AI 未生成可用回答，今日自动退还次数已用完。再次请求会消耗额度。');
    if (reason === 'length') throw new Error('AI 输出额度已用尽，请缩短问题后重试。重试会消耗额度。');
    if (reason === 'insufficient_system_resource') throw new Error('AI 当前资源不足，请稍后重试。重试会消耗额度。');
    if (reason === 'tool_calls') throw new Error('AI 返回了当前页面不支持的工具调用。');
    if (choice && choice.message && choice.message.reasoning_content) throw new Error('AI 只返回了思考过程，没有生成最终回答。重试会消耗额度。');
    throw new Error('AI 未返回最终回答，请重试。重试会消耗额度。');
  }

  async function send(path, options, fetchImpl) {
    var response;
    try { response = await fetchImpl(root.QIMEN_API_BASE + path, options); }
    catch (error) {
      if (options.signal?.aborted) throw clientError('request_cancelled', '请求已取消。');
      throw clientError('network_unavailable', '无法连接本站服务，请检查网络后重试。');
    }
    var body = await response.json().catch(function () { return {}; });
    if (!response.ok) {
      var message = publicText(body.error?.message || '本站服务暂时不可用，请稍后再试。');
      var code = body.error?.code || ({ 401: 'invalid_credential', 404: 'not_found', 429: 'rate_limit' })[response.status];
      if (['quota_credential', 'quota_ip', 'quota_site'].includes(code)) {
        message = '今天的免费 AI 次数用完了，排盘还能继续用。AI 解读有一点成本；若喜欢本站，可以点「请作者喝杯奶茶」。不支持也完全没问题。';
      }
      var error = clientError(code, message);
      error.status = response.status;
      error.retryAt = body.error?.retry_at;
      throw error;
    }
    return body;
  }

  async function getCredential(fetchImpl) {
    if (credential) return credential;
    if (!pendingCredential) {
      var issue = { controller: new AbortController(), generation: generation };
      pendingCredential = issue;
      issue.promise = send('/api/credential', { method: 'POST', signal: issue.controller.signal }, fetchImpl).then(function (body) {
        if (issue.generation !== generation) throw credentialChanged();
        var token = body.credential;
        if (!/^[a-f0-9]{64}$/.test(token || '')) throw new Error('访问凭证领取失败，请刷新重试。');
        var alreadyStored;
        try { alreadyStored = normalizeCredential(root.localStorage.getItem(CREDENTIAL_KEY)); } catch (error) {}
        if (alreadyStored) {
          switchCredential(alreadyStored, 'storage');
          throw credentialChanged();
        }
        credential = token;
        try { root.localStorage.setItem(CREDENTIAL_KEY, token); } catch (error) {}
        notifyCredential('issued');
        return token;
      }).finally(function () { if (pendingCredential === issue) pendingCredential = undefined; });
    }
    return pendingCredential.promise;
  }

  async function request(path, options) {
    options = options || {};
    var fetchImpl = options.fetchImpl || root.fetch;
    if (!fetchImpl) throw new Error('当前浏览器不支持网络请求。');
    var headers = { 'Content-Type': 'application/json' };
    if (options.auth !== false) {
      var currentGeneration = generation;
      var token = options.token === undefined ? await getCredential(fetchImpl) : normalizeCredential(options.token);
      if (options.token === undefined && currentGeneration !== generation) throw credentialChanged();
      if (!token) throw clientError('invalid_credential', '请检查凭证码格式。');
      headers.Authorization = 'Bearer ' + token;
    }
    if (options.signal?.aborted) throw clientError('request_cancelled', '请求已取消。');
    if (path === '/api/chat' && root.SiteAnalytics) root.SiteAnalytics.track('AI 解读调用');
    return send(path, { method: options.method || 'GET', headers,
      ...(options.signal ? { signal: options.signal } : {}),
      ...(options.body ? { body: JSON.stringify(options.body) } : {}) }, fetchImpl);
  }

  function verifyCredential(rawToken, options) {
    return request('/api/quota', { fetchImpl: options?.fetchImpl, signal: options?.signal, token: normalizeCredential(rawToken) });
  }

  async function getQuota(options) {
    var token = getStoredCredential();
    return token ? verifyCredential(token, options) : null;
  }

  function prepareChat(options) {
    var input = options.messages;
    if (!Array.isArray(input) || input.at(-1)?.role !== 'user' || input.some(function (message) {
      return !['system', 'user', 'assistant'].includes(message?.role) || typeof message.content !== 'string' || !message.content.trim();
    })) throw clientError('invalid_messages', '解读内容不完整，请重新检查问题。');
    var messages = input.map(function (message) { return { role: message.role, content: message.content }; });
    var body = { messages: messages, max_tokens: Math.max(1, Math.min(Math.trunc(Number(options.maxTokens)) || 4096, 4096)) };
    var encoder = new TextEncoder();
    function fits() {
      return messages.length <= 40 && messages.reduce(function (total, message) { return total + message.content.length; }, 0) <= 24000 &&
        encoder.encode(JSON.stringify(body)).length <= 65536;
    }
    if (fits()) return body;
    if (options.budgetMode === 'strict' || (options.budgetMode == null && options.includeDiary)) throw clientError('input_too_long', '本次内容过长，请减少勾选的日记条目后再发送。');

    var prefix = Number.isSafeInteger(options.coreMessageCount) ? Math.max(0, options.coreMessageCount) : 0;
    // The unchanged Ziwei page sends its frozen directory and acknowledgement as a separate prefix.
    var directory = messages.findIndex(function (message) {
      return message.role === 'user' && message.content.startsWith('以下是按重要层级整理的冻结证据目录（JSON）');
    });
    if (directory !== -1) prefix = Math.max(prefix, directory + (messages[directory + 1]?.role === 'assistant' ? 2 : 1));
    for (var i = prefix; i + 1 < messages.length - 1;) {
      if (messages[i].role !== 'user' || messages[i + 1].role !== 'assistant') { i++; continue; }
      messages.splice(i, 2);
      if (fits()) return body;
    }
    throw clientError('input_too_long', '盘面资料或当前问题过长，请缩短问题后再试。');
  }

  async function requestFinal(options) {
    options = options || {};
    var payload = prepareChat(options);
    if (typeof window !== 'undefined') {
      if (!window.SiteNotice) throw new Error('使用与数据说明未加载，请刷新后重试。');
      if (!window.SiteNotice.confirmAI(options)) throw new Error('已取消发送至 DeepSeek。');
    }
    var body = await request('/api/chat', { method: 'POST', fetchImpl: options.fetchImpl, body: payload });
    return { answer: extractAnswer(body), retried: false, response: body };
  }

  return Object.freeze({ MODEL: MODEL, publicText: publicText, extractAnswer: extractAnswer, requestFinal: requestFinal, request: request,
    normalizeCredential: normalizeCredential, getStoredCredential: getStoredCredential, getQuota: getQuota,
    verifyCredential: verifyCredential, applyCredential: applyCredential });
});

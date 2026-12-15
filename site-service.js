(function () {
  'use strict';
  function mount() {
    if (document.getElementById('service-drawer')) return;
    var style = document.createElement('style');
    style.textContent = '.site-service{position:fixed;right:16px;bottom:20px;z-index:100;display:flex;flex-direction:column;align-items:flex-end;gap:8px;width:max-content;max-width:min(260px,calc(100vw - 24px));padding:0;border:none;background:transparent;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;font:13px/1.5 "PingFang SC","Noto Sans SC","Microsoft YaHei",system-ui,sans-serif;}.service-dialog button{cursor:pointer;padding:8px 12px}.service-dialog{box-sizing:border-box;margin:auto;width:min(440px,calc(100vw - 24px));max-height:85vh;overflow:auto;border:1px solid #888;border-radius:10px;padding:20px;background:Canvas;color:CanvasText;font:14px/1.7 system-ui,sans-serif}.service-dialog::backdrop{background:#0008}.service-dialog label{display:block;margin:10px 0}.service-dialog input,.service-dialog textarea,.service-dialog select{box-sizing:border-box;width:100%;font:inherit;padding:6px}.service-dialog textarea{min-height:130px}.service-dialog a{overflow-wrap:anywhere}.service-dialog [role=status]{min-height:1.7em}.service-actions{display:flex;gap:8px;justify-content:flex-end}#support-success-dialog,#support-dialog,#feedback-dialog{border:1px solid rgba(110,84,44,.26);border-radius:16px;padding:22px 22px 18px;background:#fffdf8;color:#2b261f;font:14px/1.7 "PingFang SC","Noto Sans SC","Microsoft YaHei",system-ui,sans-serif;box-shadow:0 1px 0 rgba(255,255,255,.75) inset,0 22px 48px -34px rgba(64,44,14,.38),0 2px 6px -3px rgba(64,44,14,.08)}#support-success-dialog::backdrop,#support-dialog::backdrop,#feedback-dialog::backdrop{background:rgba(27,24,20,.46)}#support-success-dialog h2,#feedback-dialog h2{margin:0 0 8px;font-family:"Noto Serif SC","Songti SC","STSong",serif;font-size:22px;font-weight:600;letter-spacing:.12em;color:#1b1814}#support-dialog>p{margin:0 0 12px;color:#7a6f62;font-size:13px;line-height:1.75}#feedback-dialog .feedback-lead{margin:0 0 14px;color:#7a6f62;font-size:13px;line-height:1.7}#feedback-dialog label{margin:12px 0;color:#2b261f;font-size:13px}#feedback-dialog .feedback-hint{display:block;margin:4px 0 6px;color:#a2978a;font-size:12px;line-height:1.6;font-weight:400}#feedback-dialog input,#feedback-dialog textarea,#feedback-dialog select{margin-top:6px;padding:10px 12px;border:1px solid rgba(110,84,44,.26);border-radius:12px;background:#fffcf7;color:#2b261f}#feedback-dialog textarea{min-height:140px;resize:vertical}#feedback-dialog input:focus-visible,#feedback-dialog textarea:focus-visible,#feedback-dialog select:focus-visible{outline:2px solid #b08a46;outline-offset:2px}#support-success-dialog .service-actions,#support-dialog .service-actions,#feedback-dialog .service-actions{margin-top:18px;gap:12px}#support-success-dialog .service-actions button,#support-dialog .service-actions button,#feedback-dialog .service-actions button{min-height:44px;padding:0 18px;border-radius:14px;font:500 14px/1 "PingFang SC","Noto Sans SC","Microsoft YaHei",system-ui,sans-serif;letter-spacing:.06em;transition:transform .25s cubic-bezier(.22,1,.36,1),box-shadow .25s cubic-bezier(.22,1,.36,1),background .25s cubic-bezier(.22,1,.36,1),border-color .25s cubic-bezier(.22,1,.36,1),color .25s cubic-bezier(.22,1,.36,1)}#support-success-close,#support-dialog #support-close,#feedback-dialog #feedback-close{border:1px solid rgba(110,84,44,.18);background:#fffcf7;color:#7a6f62;box-shadow:none;font-weight:500}#support-dialog #support-close:hover,#feedback-dialog #feedback-close:hover,#support-success-close:hover{border-color:rgba(176,138,70,.4);background:#fff7e8;color:#2b261f;transform:translateY(-1px)}#support-dialog #support-pay,#feedback-dialog #feedback-submit{border:1px solid rgba(220,192,138,.4);background:linear-gradient(180deg,#f5e6c4 0%,#e0c48e 55%,#d2b277 100%);color:#1b1814;font-weight:600;box-shadow:0 1px 0 rgba(255,255,255,.55) inset,0 8px 18px -14px rgba(110,84,44,.35)}#support-dialog #support-pay:hover:not(:disabled),#feedback-dialog #feedback-submit:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 1px 0 rgba(255,255,255,.6) inset,0 12px 22px -14px rgba(110,84,44,.42)}#support-dialog #support-pay:disabled,#feedback-dialog #feedback-submit:disabled{opacity:.45;cursor:not-allowed;box-shadow:none;transform:none}#support-open{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 18px 0 14px;border:1px solid rgba(220,192,138,.5);border-radius:999px;background:linear-gradient(180deg,#f1dcab,#d2b277);color:#1b1814;font:600 13px/1 "PingFang SC","Noto Sans SC","Microsoft YaHei",system-ui,sans-serif;letter-spacing:.06em;cursor:pointer;box-shadow:0 1px 0 rgba(255,255,255,.55) inset,0 10px 22px -14px rgba(110,84,44,.45);transition:transform .2s cubic-bezier(.22,1,.36,1),box-shadow .2s cubic-bezier(.22,1,.36,1);}#support-open .support-open-icon{width:22px;height:22px;border-radius:50%;background:rgba(255,253,248,.55);display:grid;place-items:center;flex:0 0 auto;}#support-open .support-open-icon svg{width:14px;height:14px;display:block;}#support-open:hover{transform:translateY(-1px);box-shadow:0 1px 0 rgba(255,255,255,.6) inset,0 14px 24px -14px rgba(110,84,44,.5);}#support-open:active{transform:translateY(0);}#feedback-open{min-height:auto;min-width:auto;width:auto;padding:4px 8px;border:none;border-radius:0;background:transparent;color:#8a6a2f;font:500 12px/1.4 "PingFang SC","Noto Sans SC","Microsoft YaHei",system-ui,sans-serif;letter-spacing:.08em;text-decoration:underline;text-underline-offset:3px;text-decoration-color:rgba(176,138,70,.45);box-shadow:none;cursor:pointer;transition:color .2s cubic-bezier(.22,1,.36,1),text-decoration-color .2s cubic-bezier(.22,1,.36,1);}#feedback-open:hover{color:#b08a46;text-decoration-color:rgba(176,138,70,.8);transform:none;background:transparent;border:none;box-shadow:none;}#feedback-open:active{transform:none;}#service-status{color:#7a6f62;font-size:12px;line-height:1.5;max-width:220px;text-align:right}@media (prefers-reduced-motion:reduce){#support-open,#feedback-open{transition:none}#support-open:hover,#support-open:active,#feedback-open:hover,#feedback-open:active{transform:none}#support-success-dialog .service-actions button,#support-dialog .service-actions button,#feedback-dialog .service-actions button{transition:none}#support-dialog #support-close:hover,#feedback-dialog #feedback-close:hover,#support-success-close:hover,#support-dialog #support-pay:hover:not(:disabled),#feedback-dialog #feedback-submit:hover:not(:disabled){transform:none}}';
    document.head.appendChild(style);
    style.textContent += '.service-dialog [hidden]{display:none}.support-qr{text-align:center}.support-qr svg{display:block;width:256px;max-width:100%;height:auto;margin:12px auto;background:#fff}';
    var root = document.createElement('div');
    root.innerHTML = '<div class="site-service" id="service-drawer"><button type="button" id="support-open"><span class="support-open-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4.5 9.5h12.5a1.5 1.5 0 0 1 1.5 1.5v1.2c0 2.9-2.1 5.3-5 5.8V20H9v-1.999a6.5 6.5 0 0 1-4.5-6.2V9.5Z" stroke="#1b1814" stroke-width="1.6" stroke-linejoin="round"/><path d="M18.5 10.5h1.2A2.3 2.3 0 0 1 22 12.8v0A2.3 2.3 0 0 1 19.7 15H18.2" stroke="#1b1814" stroke-width="1.6" stroke-linecap="round"/><path d="M9 4.5c.4 1 .4 1.8 0 2.6M12 4c.5 1.1.5 2 0 3M15 4.5c.4 1 .4 1.8 0 2.6" stroke="#8a6a2f" stroke-width="1.4" stroke-linecap="round"/></svg></span>请作者喝杯奶茶</button><button type="button" id="feedback-open">说说想法</button><span id="service-status" role="status"></span></div>' +
      '<dialog class="service-dialog" id="feedback-dialog" aria-labelledby="feedback-title"><form id="feedback-form"><div class="service-dialog-head"><h2 id="feedback-title" tabindex="-1">有想法跟我说</h2><button type="button" class="service-dialog-x" id="feedback-close-x" aria-label="关闭弹窗">×</button></div>' +
      '<p class="feedback-lead">排盘和 AI 都靠大家试用才知道哪里别扭，说一句就很有帮助。</p>' +
      '<label>想说什么<select name="type"><option value="功能建议">想加功能</option><option value="排盘有误">排盘好像不对</option><option value="AI 解读问题">AI 说得不对劲</option><option value="其他">其他</option></select></label>' +
      '<label>内容<textarea name="content" required maxlength="1000" placeholder="哪一步不顺手、希望加什么，随便写两句就行"></textarea></label>' +
      '<label>联系方式（选填）<span class="feedback-hint">如果采纳了你的意见，改好后我会尽量通知你。</span><input name="contact" maxlength="200" placeholder="邮箱或微信号，可不填"></label>' +
      '<p role="status" id="feedback-status"></p><div class="service-actions"><button type="button" id="feedback-close">关闭</button><button type="submit" id="feedback-submit">发给作者</button></div></form></dialog>' +
      '<dialog class="service-dialog" id="support-dialog" aria-labelledby="support-title"><div class="service-dialog-head"><h2 id="support-title" tabindex="-1" autofocus>请作者喝杯奶茶</h2><button type="button" class="service-dialog-x" id="support-close-x" aria-label="关闭弹窗">×</button></div>' +
      '<p>排盘可以一直免费用。AI 解读有模型费用，所以每天有少量免费次数；用完仍可看盘，只是暂时不能再问 AI。</p><p>愿意的话可自愿支持——支持后这台设备获得 AI 次数包，不设每日上限。打不打赏都不影响内容。</p>' +
      '<section id="support-quota-card" role="status" aria-live="polite"></section>' +
      '<p>次数跟随当前浏览器保存的凭证。换设备或清理浏览器前，可以先复制凭证码妥善保存。</p>' +
      '<details id="support-recovery"><summary>凭证码与跨设备恢复</summary>' +
      '<div class="support-code-row"><p id="support-code-preview"></p><button type="button" id="support-copy-code">复制凭证码</button></div>' +
      '<label for="support-restore-code">在另一台设备恢复</label><div class="support-code-row"><input id="support-restore-code" type="password" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false">' +
      '<button type="button" id="support-restore">验证并恢复</button></div><p id="support-restore-status" role="status"></p></details>' +
      '<p id="support-default"><span class="support-amount-label">支持金额</span><strong id="support-amount-display">6</strong> <span class="support-amount-unit">元</span></p><button type="button" id="support-custom">自定义</button><label id="support-custom-field" hidden>支持金额（元）<input id="support-amount" type="number" min="6" max="999999999" step="1" value="6" inputmode="numeric" placeholder="最低 6 元"></label><p>随缘量力，多一点支持，能有更多的 AI 次数。</p>' +
      '<div class="support-qr" id="support-qr" hidden role="img" aria-label="付款二维码"></div><p id="support-scan" hidden>用手机微信或支付宝扫码即可；付款后本页会自动确认。</p>' +
      '<p id="support-link"></p><p role="status" id="support-status"></p><div class="service-actions"><button type="button" id="support-close">关闭</button><button type="button" id="support-pay">打开付款页</button></div></dialog>' +
      '<dialog class="service-dialog" id="support-success-dialog" aria-labelledby="support-success-title"><div class="service-dialog-head"><h2 id="support-success-title" tabindex="-1">感谢支持，心意已收到。</h2><button type="button" class="service-dialog-x" id="support-success-close-x" aria-label="关闭弹窗">×</button></div><p id="support-success-detail"></p><p>请妥善保存凭证码。持有此码的设备可共用次数与有效期。</p><p id="support-success-copy-status" role="status"></p><div class="service-actions"><button type="button" id="support-success-copy">复制专属凭证码</button><button type="button" id="support-success-close">关闭</button></div></dialog>';
    style.textContent += '#support-title:focus{outline:none}#support-dialog #support-default{text-align:center;margin:20px 0 12px;color:#8a6a2f;line-height:1.25;overflow-wrap:anywhere}#support-default .support-amount-label{display:block;font-size:13px;color:#7a6f62;margin-bottom:8px}#support-amount-display{font:600 40px/1.25 "Noto Serif SC","Songti SC",serif}#support-default .support-amount-unit{font-size:20px}#support-dialog #support-custom{display:block;margin:0 auto 14px;min-height:44px;padding:8px 20px;border:1px solid rgba(110,84,44,.4);border-radius:10px;background:#fff7e8;color:#8a6a2f;font:inherit;font-weight:600}#support-amount{font-size:16px}#support-amount::placeholder{color:#a2978a}.service-dialog [hidden]{display:none}.site-service.service-mobile{touch-action:pan-y;transition:transform .25s ease}.site-service.service-mobile.service-collapsed{transform:translateX(calc(100% + 16px - var(--service-reveal,0px)));transition:none;clip-path:inset(0)}.service-mobile.service-collapsed #support-open{align-self:flex-start;transform:none}.service-mobile.service-collapsed #feedback-open,.service-mobile.service-collapsed #service-status{visibility:hidden}.site-service.service-mobile.service-hidden{visibility:hidden;pointer-events:none}@media(prefers-reduced-motion:reduce){.site-service.service-mobile{transition:none}}';
    style.textContent += '.site-service.service-mobile{bottom:var(--service-bottom,88px)}.site-service.service-obstructed{visibility:hidden;pointer-events:none}';
    style.textContent += `
      #support-dialog > p { margin: 0 0 8px; }
      #support-dialog #support-default { margin: 8px 0 6px; }
      #support-dialog #support-custom { margin-bottom: 6px; }
      #support-dialog .service-actions { margin-top: 8px; }
      #support-dialog [role="status"]:empty, #support-link:empty { margin: 0; min-height: 0; }
      #support-quota-card {
        background: #fff7e8; border: 1px solid rgba(110,84,44,.18); border-radius: 10px;
        padding: 8px 12px; margin: 8px 0; color: #65462b;
      }
      #support-recovery { margin: 8px 0; border-top: 1px solid rgba(110,84,44,.18); padding-top: 4px; }
      #support-recovery summary { cursor: pointer; min-height: 32px; }
      #support-recovery label { margin: 4px 0; }
      #support-recovery .support-code-row { display: flex; gap: 8px; align-items: center; justify-content: space-between; }
      #support-code-preview { margin: 0; min-width: 0; overflow-wrap: anywhere; }
      #support-copy-code, #support-restore, #support-restore-code, #support-success-dialog #support-success-copy {
        min-height: 44px; border: 1px solid rgba(110,84,44,.26); border-radius: 12px;
        background: #fffcf7; color: #65462b;
      }
      #support-copy-code, #support-restore { flex: 0 0 auto; padding: 0 12px; font: inherit; white-space: nowrap; }
      #support-copy-code:disabled, #support-restore:disabled { opacity: .55; cursor: default; }
      #support-restore-code { flex: 1; min-width: 0; padding: 6px 10px; font-size: 16px; }
      #support-success-dialog #support-success-copy { background: #f5e6c4; border-color: rgba(110,84,44,.4); color: #2b261f; }
      #support-copy-code:hover:not(:disabled), #support-restore:hover:not(:disabled), #support-restore-code:hover, #support-success-dialog #support-success-copy:hover {
        border-color: rgba(110,84,44,.4); background: #fff7e8;
      }
      #support-copy-code:focus-visible, #support-restore:focus-visible, #support-restore-code:focus, #support-success-dialog #support-success-copy:focus-visible {
        border-color: #b08a46; outline: 2px solid #b08a46; outline-offset: 2px;
      }
      #support-restore-status { margin: 4px 0; color: #65462b; }
      #support-success-copy-status { margin: 6px 0; color: #65462b; }
      .service-dialog-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin: 0 0 8px; }
      #support-dialog .service-dialog-head h2, #feedback-dialog .service-dialog-head h2, #support-success-dialog .service-dialog-head h2 { margin: 0; flex: 1; min-width: 0; }
      #feedback-title:focus, #support-success-title:focus { outline: none; }
      #support-dialog h2 { font-family: "Noto Serif SC", "Songti SC", "STSong", serif; font-size: 20px; line-height: 1.35; font-weight: 600; letter-spacing: .08em; color: #1b1814; }
      #support-success-dialog .service-dialog-x, #support-dialog .service-dialog-x, #feedback-dialog .service-dialog-x {
        flex: 0 0 auto; width: 36px; height: 36px; min-height: 36px; margin: -4px -6px 0 0; padding: 0;
        border: 1px solid transparent; border-radius: 10px; background: transparent; color: #7a6f62;
        font: 400 22px/1 system-ui, sans-serif; display: inline-flex; align-items: center; justify-content: center;
        cursor: pointer; transition: background-color .2s ease, border-color .2s ease, color .2s ease;
      }
      #support-success-dialog .service-dialog-x:hover, #support-dialog .service-dialog-x:hover, #feedback-dialog .service-dialog-x:hover {
        background: #fff7e8; border-color: rgba(176,138,70,.35); color: #1b1814;
      }
      #support-success-dialog .service-dialog-x:focus-visible, #support-dialog .service-dialog-x:focus-visible, #feedback-dialog .service-dialog-x:focus-visible {
        outline: 2px solid #b08a46; outline-offset: 2px;
      }
      @media (max-width: 760px) {
        #support-success-dialog .service-dialog-x, #support-dialog .service-dialog-x, #feedback-dialog .service-dialog-x { width: 40px; height: 40px; min-height: 40px; }
      }
      @media (prefers-reduced-motion: reduce) {
        #support-success-dialog .service-dialog-x, #support-dialog .service-dialog-x, #feedback-dialog .service-dialog-x { transition: none; }
      }
      @media screen {
        footer.site-notice { padding-bottom: 136px; }
      }
    `;
    document.body.appendChild(root);
    var $ = function (id) { return document.getElementById(id); };
    var legacyPendingKey = 'qimen_pending_order', pendingPrefix = legacyPendingKey + ':';
    var active, payment, restoration;
    var page = location.pathname.split('/').pop() || 'index.html';
    var anchorsByPage = {
      'index.html': ['#year', '#qmSetupTitle', '#qmPlateTitle'],
      'bazi.html': ['#resultArea .result-heading', '#historyPanel .history-toolbar', '#birthYear', '#birthTimeDisplay', '#homeTabs'],
      'liuyao.html': ['#questionSummary .question-summary-head', '#historyHome .history-tools', '#castTimePicker', '#castTime', '#lySteps'],
      'ziwei.html': ['#chart-title', '#entrySummaryText', '#birthYear', '#solarDate', '#lunarYear', '#input-title'],
      'daily.html': ['.daily-active-dt', '#activeDate', '#birthYear', '#profileBirthTime', '#profileTitle', '#profileIdentity']
    };
    function desktop() { return !/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) && window.innerWidth >= 768; }
    var drawer = $('service-drawer'), supportOpen = $('support-open'), expanded = false, progress = 0, touchStart;
    function setExpanded(value) {
      expanded = value;
      drawer.classList.toggle('service-collapsed', !desktop() && !expanded);
      drawer.classList.toggle('service-hidden', !desktop() && !expanded && progress <= 0);
      supportOpen.setAttribute('aria-expanded', String(desktop() || expanded));
    }
    function isObstructed() {
      if (!document.querySelector) return false;
      var selectors = [
        page === 'index.html' ? '.qm-sheet:not([hidden])' : '',
        page === 'bazi.html' ? '.bz-dict:not([hidden])' : '',
        page === 'ziwei.html' ? '.zw-dict:not([hidden])' : '',
        page === 'ziwei.html' && !desktop() ? '.zw.zw-sheet-open .detail-card' : '',
        '#siteGuideTour',
        '#yearWheelOverlay:not([hidden])'
      ];
      return selectors.some(function (sel) { return sel && document.querySelector(sel)?.getClientRects().length; });
    }
    function updateFloat(initial) {
      drawer.classList.toggle('service-mobile', !desktop());
      drawer.classList.toggle('service-obstructed', isObstructed());
      if (desktop()) { setExpanded(false); return; }
      var selectors = anchorsByPage[page] || [];
      var anchor;
      for (var selector of selectors) {
        anchor = Array.from(document.querySelectorAll(selector)).find(function (node) { return node.getClientRects().length; });
        if (anchor) break;
      }
      var start = anchor ? anchor.getBoundingClientRect().bottom + window.scrollY : window.innerHeight;
      var extent = document.documentElement?.scrollHeight;
      var maxScroll = extent === undefined ? Infinity : Math.max(0, extent - window.innerHeight);
      var span = Math.min(window.innerHeight * .5, maxScroll);
      start = Math.min(start, maxScroll - span);
      progress = !span ? 1 : initial === true && window.scrollY <= 0 ? 0 : Math.max(0, Math.min(1, (window.scrollY - start) / span));
      var dock = $('lyDock'), dockHeight = dock?.getClientRects?.().length ? dock.getBoundingClientRect().height : 0;
      drawer.style.setProperty('--service-bottom', Math.max(88, Math.ceil(dockHeight + 12)) + 'px');
      drawer.style.setProperty('--service-reveal', (37 * progress) + 'px');
      if (!progress) expanded = false;
      setExpanded(expanded);
    }
    drawer.addEventListener('touchstart', function (event) {
      touchStart = event.touches.length === 1 ? event.touches[0] : null;
    }, { passive: true });
    drawer.addEventListener('touchend', function (event) {
      if (!desktop() && expanded && touchStart && event.changedTouches.length) {
        var dx = event.changedTouches[0].clientX - touchStart.clientX;
        var dy = event.changedTouches[0].clientY - touchStart.clientY;
        if (dx > 40 && dx > Math.abs(dy)) { setExpanded(false); supportOpen.focus(); }
      }
      touchStart = null;
    }, { passive: true });
    drawer.addEventListener('touchcancel', function () { touchStart = null; }, { passive: true });
    drawer.addEventListener('keydown', function (event) {
      if (!desktop() && event.key === 'Escape') { setExpanded(false); supportOpen.focus(); }
    });
    window.addEventListener('scroll', updateFloat, { passive: true });
    window.addEventListener('resize', updateFloat);
    updateFloat(true);
    if (window.requestAnimationFrame) {
      var scheduled = false;
      function refreshPosition() {
        if (scheduled) return;
        scheduled = true;
        window.requestAnimationFrame(function () { scheduled = false; updateFloat(); });
      }
      if (window.MutationObserver) new window.MutationObserver(function (records) {
        if (records.some(function (change) { return !root.contains(change.target); })) refreshPosition();
      }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class', 'open'] });
      if (window.ResizeObserver) {
        var resizeObserver = new window.ResizeObserver(refreshPosition);
        resizeObserver.observe(document.body);
        if ($('lyDock')) resizeObserver.observe($('lyDock'));
      }
    }
    function showPayment(order) {
      var link = document.createElement('a');
      link.href = order.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
      link.textContent = desktop() ? '在新窗口打开' : '打开付款页';
      $('support-link').replaceChildren(link, document.createTextNode('。完成付款后返回本页，将自动确认。'));
      $('support-qr').hidden = $('support-scan').hidden = !desktop();
      if (desktop()) {
        var code = qrcode(0, 'M');
        code.addData(order.url); code.make();
        $('support-qr').innerHTML = code.createSvgTag({ scalable: true });
      }
    }
    function savedOrder(key) {
      try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (error) { return null; }
    }
    async function pendingKey(token) {
      if (!token) return '';
      var digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
      return pendingPrefix + Array.from(new Uint8Array(digest), function (byte) { return byte.toString(16).padStart(2, '0'); }).join('');
    }
    function savePending(owner, order) {
      var previous = owner.pending;
      owner.pending = order;
      if (!owner.key) return false;
      try {
        if (order) {
          var encoded = JSON.stringify(order);
          localStorage.setItem(owner.key, encoded);
          return localStorage.getItem(owner.key) === encoded;
        }
        if (savedOrder(owner.key)?.ref === previous?.ref) localStorage.removeItem(owner.key);
        if (owner.legacy?.ref === previous?.ref && savedOrder(legacyPendingKey)?.ref === previous?.ref) localStorage.removeItem(legacyPendingKey);
        if (owner.legacy?.ref === previous?.ref) owner.legacy = null;
        return true;
      } catch (error) { return false; }
    }
    function stopPoll(owner) {
      clearTimeout(owner.timer);
      var controller = owner.poll;
      owner.poll = null;
      if (controller) controller.abort();
    }
    function bindCredential(token, migrateLegacy) {
      if (active?.token === token) return active;
      if (active) {
        stopPoll(active);
        active.quota?.abort();
        if ($('support-success-dialog').open) $('support-success-dialog').close();
      }
      var owner = { token: token, key: '', pending: null, legacy: migrateLegacy && token ? savedOrder(legacyPendingKey) : null };
      active = owner;
      owner.ready = pendingKey(token).then(function (key) {
        if (active !== owner) return;
        owner.key = key;
        owner.pending = key ? savedOrder(key) : null;
        if (!owner.pending && owner.legacy) {
          if (savePending(owner, owner.legacy)) {
            try {
              if (savedOrder(legacyPendingKey)?.ref === owner.legacy.ref) localStorage.removeItem(legacyPendingKey);
              owner.legacy = null;
            } catch (error) {}
          }
        }
        if (owner.pending) void poll(owner);
      }).catch(function () {
        if (active === owner) {
          owner.pending = owner.legacy;
          if (owner.pending) void poll(owner);
        }
      });
      return owner;
    }
    function status(message) {
      var text = DeepSeekClient.publicText(message);
      $('service-status').textContent = text;
      $('support-status').textContent = text;
    }
    function expiryText(value) {
      return Number.isFinite(value) && value > 0
        ? new Date(value + 8 * 3600000).toISOString().slice(0, 16).replace('T', ' ') + '（北京时间）' : '';
    }
    function quotaMessage(error) {
      if (error.status === 401 || error.code === 'invalid_credential') return '当前凭证暂不可用。可核对或恢复凭证码。';
      if (error.status === 404 || error.code === 'not_found') return '当前服务暂未提供余额查询。';
      if (error.status === 429 || error.code === 'rate_limit') return '查询较频繁，稍后可再查看。';
      return '暂时查不到余额，网络恢复后可重新打开查看。';
    }
    function updateCodePreview(owner) {
      $('support-code-preview').textContent = owner.token
        ? owner.token.slice(0, 8) + ' ···· ' + owner.token.slice(-8)
        : '首次使用 AI 或发起支持时会生成凭证码。';
      $('support-copy-code').disabled = !owner.token;
    }
    async function refreshQuota(owner = active) {
      owner.quota?.abort();
      updateCodePreview(owner);
      var card = $('support-quota-card');
      if (!owner.token) {
        card.textContent = '使用 AI 时可领取免费次数。已有凭证码也可以在下方恢复。';
        return;
      }
      var controller = new AbortController();
      owner.quota = controller;
      card.textContent = '正在查看剩余次数…';
      try {
        var quota = await DeepSeekClient.getQuota({ signal: controller.signal });
        if (active !== owner || owner.quota !== controller || controller.signal.aborted) return;
        if (!quota || !Number.isFinite(quota.paid_remaining)) throw new Error();
        if (quota.has_paid) {
          var expiry = expiryText(quota.expires_at);
          card.textContent = '次数包剩余 ' + quota.paid_remaining + ' 次，不设每日上限' + (expiry ? '，有效至 ' + expiry : '。');
        } else {
          card.textContent = '今日可用免费次数 ' + quota.free_today_remaining + ' 次，免费池共剩 ' + quota.free_lifetime_remaining + ' 次。' +
            (quota.free_pool_limited ? ' 当前访问的共享免费额度已用完。' : '');
        }
      } catch (error) {
        if (active === owner && owner.quota === controller && !controller.signal.aborted) card.textContent = quotaMessage(error);
      }
    }
    async function poll(owner = active) {
      if (!owner || active !== owner || owner.poll || !owner.pending) return;
      clearTimeout(owner.timer);
      var current = owner.pending;
      var age = Date.now() - current.started;
      if (age >= 7 * 86400000) { savePending(owner, null); return; }
      if (age >= 600000) {
        if (!current.timedOut) {
          status('确认暂未完成，自动查询已停止；若已付款，后端每日对账会补发权益。');
          savePending(owner, { ...current, timedOut: true });
        }
        return;
      }
      var controller = new AbortController();
      owner.poll = controller;
      try {
        var result = await DeepSeekClient.request('/api/order-status?ref=' + encodeURIComponent(current.ref), { token: owner.token, signal: controller.signal });
        if (active !== owner || owner.pending !== current || owner.poll !== controller) return;
        var persisted = owner.key ? savedOrder(owner.key) : null;
        if (owner.key && persisted?.ref !== current.ref && (persisted || owner.legacy?.ref !== current.ref)) {
          owner.pending = persisted;
          if ($('support-dialog').open) showCurrentPayment(owner);
          if (persisted) owner.timer = setTimeout(function () { return poll(owner); }, 0);
          return;
        }
        if (result.status === 'paid') {
          if (window.SiteAnalytics) window.SiteAnalytics.track('打赏到账');
          status('感谢支持，心意已收到。');
          var expiry = expiryText(result.expires_at);
          $('support-success-detail').textContent = typeof result.remaining === 'number' ? 'AI 次数包剩余 ' + result.remaining + ' 次' + (expiry ? '，有效至 ' + expiry : '') : '';
          $('support-success-copy-status').textContent = '';
          if ($('support-dialog').open) $('support-dialog').close();
          savePending(owner, null);
          $('support-success-dialog').showModal();
          $('support-success-title')?.focus?.();
          if (owner.quota) owner.quota.abort();
        } else if (result.status === 'refunded') {
          status('该订单已退款，对应权益已撤回。');
          savePending(owner, null);
          if ($('support-dialog').open) void refreshQuota(owner);
        } else owner.timer = setTimeout(function () { return poll(owner); }, 5000);
      } catch (error) {
        if (active === owner && owner.pending === current && owner.poll === controller) status(error.message);
      } finally {
        if (owner.poll === controller) owner.poll = null;
      }
    }
    async function copyCredential(statusId) {
      var token = active.token, message = $(statusId);
      if (!token) { message.textContent = '当前没有可复制的凭证码。'; return; }
      try {
        try { await navigator.clipboard.writeText(token); }
        catch (error) {
          if (active.token !== token) return;
          var textarea = document.createElement('textarea');
          textarea.value = token;
          textarea.readOnly = true;
          textarea.style.position = 'fixed';
          textarea.style.opacity = '0';
          var dialog = statusId === 'support-success-copy-status' ? $('support-success-dialog') : $('support-dialog');
          var focused = document.activeElement;
          dialog.appendChild(textarea);
          try { textarea.select(); if (!document.execCommand('copy')) throw new Error(); }
          finally { textarea.remove(); focused?.focus?.(); }
        }
        if (active.token === token) message.textContent = '凭证码已复制，请妥善保管。';
      } catch (error) { if (active.token === token) message.textContent = '复制未成功，请检查浏览器剪贴板权限。'; }
    }
    function cancelRestore() {
      if (!restoration) return;
      restoration.abort();
      restoration = null;
      $('support-restore').disabled = false;
    }
    async function restoreCredential() {
      var message = $('support-restore-status'), input = $('support-restore-code');
      if (payment) { message.textContent = '请等当前付款操作完成后再恢复凭证。'; return; }
      var token = DeepSeekClient.normalizeCredential(input.value), owner = active;
      if (!token) { message.textContent = '请检查凭证码格式。'; return; }
      cancelRestore();
      if (token === owner.token) {
        message.textContent = '已在使用此凭证，正在刷新余额。';
        input.value = '';
        void refreshQuota(owner);
        return;
      }
      var controller = new AbortController();
      restoration = controller;
      $('support-restore').disabled = true;
      message.textContent = '正在验证凭证…';
      function current() { return active === owner && restoration === controller && !payment && !controller.signal.aborted; }
      try {
        var verified = await DeepSeekClient.verifyCredential(token, { signal: controller.signal });
        if (!current()) return;
        if (!verified || !Number.isFinite(verified.paid_remaining)) throw new Error();
        await owner.ready;
        var previous = null;
        if (owner.token) {
          try { previous = await DeepSeekClient.getQuota({ signal: controller.signal }); } catch (error) {}
        }
        if (!current()) return;
        if (owner.token && (owner.pending || owner.legacy || !Number.isFinite(previous?.paid_remaining) || previous.paid_remaining > 0)) {
          if (!window.confirm('当前凭证有付费次数、未结订单或余额暂不可确认。请先复制保存旧码。已备份并确认切换吗？')) {
            message.textContent = '已保留当前凭证，可先复制旧码。';
            return;
          }
        }
        if (!current() || DeepSeekClient.getStoredCredential() !== owner.token) return;
        DeepSeekClient.applyCredential(token, { expectedCredential: owner.token });
        input.value = '';
        message.textContent = '已恢复凭证，正在刷新余额。';
      } catch (error) {
        if (!current()) return;
        if (error.status === 401 || error.code === 'invalid_credential') message.textContent = '待恢复的凭证码无效，当前凭证未切换。';
        else message.textContent = ['credential_storage', 'credential_changed'].includes(error.code) ? error.message : quotaMessage(error);
      } finally {
        if (restoration === controller) {
          restoration = null;
          $('support-restore').disabled = false;
        }
      }
    }
    function showCurrentPayment(owner) {
      $('support-link').replaceChildren();
      $('support-qr').replaceChildren();
      $('support-qr').hidden = $('support-scan').hidden = true;
      var order = owner.pending;
      if (order?.url && order.amount === '6' && Date.now() - order.started < 600000) showPayment(order);
    }
    bindCredential(DeepSeekClient.getStoredCredential(), true);
    window.addEventListener('qimen:credential', function (event) {
      var reason = event.detail?.reason;
      if (reason !== 'issued') {
        cancelRestore();
        if (payment) payment.controller.abort();
      }
      var owner = bindCredential(DeepSeekClient.getStoredCredential(), false);
      updateCodePreview(owner);
      if ($('support-dialog').open) {
        if (reason !== 'issued') {
          showCurrentPayment(owner);
          status('');
          void owner.ready.then(function () {
            if (active === owner && $('support-dialog').open) showCurrentPayment(owner);
          });
        }
        void refreshQuota(owner);
      }
    });
    window.addEventListener('storage', function (event) {
      var owner = active;
      if (event.storageArea && event.storageArea !== window.localStorage) return;
      if (!owner.key || (event.key !== owner.key && event.key !== null)) return;
      var saved = savedOrder(owner.key);
      if (saved?.ref === owner.pending?.ref && saved?.started === owner.pending?.started) return;
      stopPoll(owner);
      owner.pending = saved;
      if ($('support-dialog').open) showCurrentPayment(owner);
      void poll(owner);
    });
    $('support-copy-code').onclick = function () { return copyCredential('support-restore-status'); };
    $('support-success-copy').onclick = function () { return copyCredential('support-success-copy-status'); };
    $('support-restore').onclick = restoreCredential;
    $('support-dialog').addEventListener('close', function () {
      cancelRestore();
      active.quota?.abort();
      $('support-restore-code').value = '';
    });
    $('feedback-open').onclick = function () { $('feedback-status').textContent = ''; $('feedback-dialog').showModal(); $('feedback-title')?.focus?.(); };
    $('feedback-close').onclick = function () { $('feedback-dialog').close(); };
    $('feedback-close-x').onclick = function () { $('feedback-dialog').close(); };
    $('feedback-form').onsubmit = async function (event) {
      event.preventDefault();
      var form = event.currentTarget, content = form.elements.content.value.trim();
      if (!content) { $('feedback-status').textContent = '请填写反馈内容。'; form.elements.content.focus(); return; }
      $('feedback-submit').disabled = true;
      try {
        var page = location.pathname.split('/').pop() || 'index.html';
        await DeepSeekClient.request('/api/feedback', { method: 'POST', auth: false, body: {
          type: form.elements.type.value, content: content, contact: form.elements.contact.value.trim(), page: page
        } });
        if (window.SiteAnalytics) window.SiteAnalytics.track('反馈提交');
        form.reset(); $('feedback-status').textContent = '反馈已提交。';
      } catch (error) { $('feedback-status').textContent = DeepSeekClient.publicText(error.message); }
      finally { $('feedback-submit').disabled = false; }
    };
    var customAmount = false;
    function confirmAmount() {
      var amount = customAmount ? $('support-amount').value.trim() : '6';
      if (!/^\d{1,9}$/.test(amount) || Number(amount) < 6) {
        status('支持金额最低 6 元，请填写正整数'); return;
      }
      amount = String(Number(amount));
      $('support-amount').value = amount;
      $('support-amount-display').textContent = amount;
      return amount;
    }
    $('support-custom').onclick = function () {
      customAmount = true;
      $('support-custom-field').hidden = false;
      $('support-amount').focus();
    };
    $('support-amount').onblur = confirmAmount;
    $('support-amount').onchange = confirmAmount;
    $('support-open').onclick = function () {
      if (!desktop() && !expanded) { if (progress > 0) setExpanded(true); return; }
      customAmount = false;
      $('support-default').hidden = false;
      $('support-custom-field').hidden = true;
      $('support-amount').value = '6';
      $('support-amount-display').textContent = '6';
      $('support-custom').textContent = '自定义';
      if (window.SiteAnalytics) window.SiteAnalytics.track('点击打赏');
      $('support-dialog').showModal();
      $('support-pay').textContent = desktop() ? '生成付款二维码' : '打开付款页';
      $('support-recovery').open = false;
      $('support-restore-status').textContent = '';
      var owner = active, shownOrder = owner.pending;
      showCurrentPayment(owner);
      void refreshQuota(owner);
      void owner.ready.then(function () {
        if (active !== owner || !$('support-dialog').open) return;
        if (owner.pending !== shownOrder) showCurrentPayment(owner);
        void poll(owner);
      });
    };
    $('support-success-close').onclick = function () { $('support-success-dialog').close(); };
    $('support-success-close-x').onclick = function () { $('support-success-dialog').close(); };
    $('support-close').onclick = function () { $('support-dialog').close(); };
    $('support-close-x').onclick = function () { $('support-dialog').close(); };
    $('support-pay').onclick = async function () {
      if (payment) return;
      var amount = confirmAmount();
      if (!amount) return;
      cancelRestore();
      var work = { controller: new AbortController() };
      payment = work;
      $('support-restore').disabled = $('support-pay').disabled = true;
      var mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      var paymentWindow = mobile ? window.open('about:blank', '_blank') : null;
      var handedOff = false;
      if (paymentWindow) paymentWindow.opener = null;
      if (desktop()) {
        $('support-qr').replaceChildren(); $('support-link').replaceChildren();
        status('正在打开支持页…');
      }
      try {
        var owner = active;
        await owner.ready;
        if (work.controller.signal.aborted || active !== owner) return;
        var pending = owner.pending;
        var order = pending?.amount === amount && Date.now() - pending.started < 600000 ? pending : null;
        if (!order) {
          try {
            order = await DeepSeekClient.request('/api/order', { method: 'POST', body: { amount: amount },
              ...(owner.token ? { token: owner.token } : {}), signal: work.controller.signal });
          } catch (error) {
            if (!work.controller.signal.aborted && window.SiteAnalytics) window.SiteAnalytics.track('打赏建单失败');
            throw error;
          }
          if (work.controller.signal.aborted || (owner.token && active !== owner)) return;
          owner = active; // First order may have just issued a credential.
          await owner.ready;
          if (active !== owner || work.controller.signal.aborted) return;
          if (window.SiteAnalytics) window.SiteAnalytics.track('打赏建单成功');
          stopPoll(owner);
          var previous = owner.pending;
          if (!savePending(owner, { ref: order.ref, url: order.url, amount: amount, started: Date.now() })) {
            owner.pending = previous;
            void poll(owner);
            throw new Error('本机暂时无法保存待查订单，请检查浏览器存储后再付款。');
          }
        }
        showPayment(order);
        status('等待付款，正在自动确认…');
        if (mobile) {
          if (paymentWindow) { paymentWindow.location.href = order.url; handedOff = true; }
          else location.assign(order.url);
        }
        void poll(owner);
      } catch (error) {
        if (!work.controller.signal.aborted) status(error.message);
      } finally {
        if (paymentWindow && !handedOff) paymentWindow.close();
        if (payment === work) {
          payment = null;
          $('support-restore').disabled = $('support-pay').disabled = false;
        }
      }
    };
    document.addEventListener('visibilitychange', function () { if (!document.hidden) void poll(); });
    window.addEventListener('focus', function () { void poll(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();

'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const root = path.resolve(__dirname, '..');
const out = process.env.QIMEN_SCREENSHOT_DIR;
const legacy = process.env.QIMEN_LEGACY_DIR && path.resolve(process.env.QIMEN_LEGACY_DIR);
const tokenA = 'a'.repeat(64), tokenB = 'b'.repeat(64);
const findings = [], issues = [], requests = [], chats = [];
const pages = ['index', 'bazi', 'liuyao', 'ziwei', 'daily'];
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.woff2':'font/woff2'};
let base, service, quota404 = false, upstream = 0, paid = false;
let workerTime=Date.UTC(2026,11,12,1,43);
const json = (res, value, status = 200) => res.writeHead(status, {'Content-Type':'application/json'}).end(JSON.stringify(value));
const server = http.createServer(async (req,res) => {
  try {
    const url = new URL(req.url, base);
    if (url.pathname.startsWith('/api/')) {
      requests.push(url.pathname);
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const body = Buffer.concat(chunks);
      if (url.pathname === '/api/chat') { workerTime+=10000; chats.push({bytes:body.length,...JSON.parse(body)}); }
      if (quota404 && url.pathname === '/api/quota') return json(res,{error:{code:'not_found'}},404);
      if (url.pathname === '/api/order') return json(res,{ref:'sample-edge-order',url:base+'/pay-fixture',pay_url:base+'/pay-fixture'});
      if (url.pathname === '/api/order-status') return json(res,paid?{status:'paid',remaining:9,expires_at:Date.UTC(2027,0,1,1,43)}:{status:'pending'});
      const headers = new Headers(req.headers);
      headers.set('Origin',base);
      headers.set('CF-Connecting-IP','192.0.2.10');
      const answer = await service.handle(new Request(url,{method:req.method,headers,body:body.length?body:undefined}),{ALLOWED_ORIGIN:base,DEEPSEEK_API_KEY:'local-fixture'});
      return res.writeHead(answer.status,Object.fromEntries(answer.headers)).end(Buffer.from(await answer.arrayBuffer()));
    }
    if (url.pathname === '/pay-fixture' || url.pathname === '/favicon.ico') return res.writeHead(200).end('');
    const [,mode,file] = url.pathname.match(/^\/(new|old)\/(.+)$/)||[];
    const dir = mode==='old'?legacy:root;
    const target = file && dir && path.join(dir,file);
    if (!target || !target.startsWith(dir+path.sep) || !fs.existsSync(target)) return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream','Cache-Control':'no-store'}).end(fs.readFileSync(target));
  } catch (error) { issues.push(error.message); res.writeHead(500).end(); }
});
async function screenshot(p, name) {
  if(out) await p.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
}
async function run() {
  assert(legacy,'Set QIMEN_LEGACY_DIR to a git archive of 2401191');
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  base='http://127.0.0.1:'+server.address().port;
  const {createService,hash}=await import('../worker/src/index.js');
  const {memoryD1}=await import('../worker/test/d1.js');
  const db=memoryD1();
  const expires=Date.UTC(2027,0,1,1,43), paidAt=expires-30*86400000;
  for(const token of [tokenA,tokenB]){
    db.raw.prepare('INSERT INTO credentials(hash,created_at,expires_at) VALUES(?,?,?)').run(hash(token),paidAt,expires);
    db.raw.prepare('INSERT INTO order_refs VALUES(?,?,?)').run(hash(token),hash(token),paidAt);
    db.raw.prepare("INSERT INTO orders VALUES(?,?,?,?,?,'paid',?,?,0,?)").run(hash(token),hash(token),hash(token),600,paidAt,paidAt,token===tokenA?25:9,expires);
  }
  service=createService({db,now:()=>workerTime,fetchImpl:async (url,options)=>{
    const payload=JSON.parse(options.body);
    assert.equal(payload.model,'deepseek-flash');
    assert.deepEqual(payload.thinking,{type:'disabled'});
    upstream++;
    const text=payload.messages.at(-1).content;
    const marker='冻结盘面与证据（JSON）：\n';
    const catalog=text.includes(marker)?JSON.parse(text.split(marker)[1]).evidenceCatalog:null;
    const isSymbolic=payload.messages.some(m=>m.role==='system'&&m.content.includes('只返回 JSON'));
    const content=isSymbolic?'{"evidenceIds":["L01"]}':catalog?catalog.find(e=>e.id==='L01').text+' [L01]':'合成答复 DeepSeek-V4.1-Flash';
    return Response.json({choices:[{message:{content},finish_reason:'stop'}]});
  }});
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL||'msedge',headless:true});
  async function context(width) {
    const ctx=await browser.newContext({viewport:{width,height:width===390?844:900},timezoneId:'Asia/Shanghai',reducedMotion:'reduce'});
    await ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin:base});
    await ctx.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.fulfill({status:200,body:''}));
    await ctx.addInitScript(()=>localStorage.setItem('qimen_api_base',location.origin));
    return ctx;
  }
  function observe(p) {
    p.setDefaultTimeout(6500);
    p.on('pageerror',e=>issues.push(p.url()+': '+e.message));
    p.on('console',e=>{if(e.type()==='error'&&!(quota404&&e.text().includes('404')))issues.push(p.url()+': '+e.text());});
    return p;
  }
  async function dismissTourIfOpen(p) {
    const skip = p.locator('#siteGuideTour .sgt-skip');
    if (await skip.isVisible().catch(() => false)) {
      await skip.click();
      await p.locator('#siteGuideTour').waitFor({ state: 'detached' });
    }
  }
  async function cast(p,file) {
    if(file==='index'){await dismissTourIfOpen(p);await p.locator('#qimenCast').click();assert(await p.evaluate(()=>Boolean(plateData)));}
    if(file==='bazi'){await p.locator('#useBeijingTime').check();await p.locator('#btnBuild').click();await p.locator('#resultArea').waitFor();}
    if(file==='liuyao')await p.evaluate(()=>{document.getElementById('question').value='是否适合调整计划？';finishCast('manual',[6,9,6,9,6,9],collectMeta())});
    if(file==='ziwei'){await p.locator('#zwBeijingOption input').check();await p.locator('#zwBuildBirth').click();await p.locator('#chartPanel').waitFor();}
    if(file==='daily'){
      if(!await p.locator('#profileName').isVisible())await p.locator('#profileCreateToggle').click();
      await p.locator('#profileName').fill('本地验收');
      await p.locator('#birthYear').fill('1990');
      for(const [id,value] of [['birthMonth','6'],['birthDay','15'],['birthHour','12'],['birthMinute','0']])await p.locator('#'+id).selectOption(value);
      await p.locator('#dailyBeijing').check();
      await p.locator('#profileCreateForm').evaluate(form=>form.requestSubmit());
      await p.waitForFunction(()=>activeProfile && activeDay?.profileId===activeProfile.id && !document.querySelector('#profileCreateForm button[type=submit]').disabled);
    }
  }
  async function openSupport(p) {
    const drawer=p.locator('#service-drawer');
    await p.evaluate(async()=>{await document.fonts.ready;window.scrollTo(0,document.documentElement.scrollHeight)});
    await p.waitForFunction(()=>getComputedStyle(document.getElementById('service-drawer')).visibility==='visible');
    const button=drawer.locator('#support-open');
    if(await button.getAttribute('aria-expanded')!=='true') {
      const box=await button.boundingBox();
      await p.mouse.click(Math.min(box.x+box.width/2,await p.evaluate(()=>innerWidth-2)),box.y+box.height/2);
    }
    await button.click();
    await p.locator('#support-dialog[open]').waitFor();
  }
  async function task(ctx, name, fn) {
    const p=observe(await ctx.newPage());
    p.on('dialog',d=>d.accept());
    try { findings.push([name,await fn(p)]); }
    catch(error) { issues.push(name+': '+error.message); }
    finally { await p.close(); }
  }
  const goto=(p,mode,file)=>p.goto(base+'/'+mode+'/'+file);
  try {
    for(const width of [1440,390]) {
      const ctx=await context(width);
      for(const file of pages) await task(ctx,file+'-'+width,async p=>{
        await p.goto(base+'/new/'+file+'.html');
        if (file === 'index') {
          await p.locator('#siteGuideTour').waitFor({ state: 'visible' });
          await p.locator('#siteGuideTour .sgt-skip').click();
          await p.locator('#siteGuideTour').waitFor({ state: 'detached' });
        }
        assert.equal(await p.locator('footer.site-notice').count(),1);
        assert.equal(await p.locator('#service-drawer').count(),1);
        assert.equal(await p.locator('.module-nav').count(),1);
        assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
        const footer=await p.locator('footer.site-notice').evaluate(e=>({bottom:e.getBoundingClientRect().bottom+scrollY,document:document.documentElement.scrollHeight}));
        assert(footer.document-footer.bottom>=-1&&footer.document-footer.bottom<200);
        await screenshot(p,file+'-'+width+'-first');
        if(width===390&&(file==='daily'||file==='ziwei')){
          await openSupport(p);
          await p.locator('#support-close').click();
          await p.evaluate(()=>window.scrollTo(0,0));
        }
        await p.evaluate(()=>{window.eventLog=[];const real=SiteAnalytics.track;SiteAnalytics.track=(...a)=>{window.eventLog.push(a[0]);return real(...a)}});
        await cast(p,file);
        assert.deepEqual(await p.evaluate(()=>eventLog.filter(n=>n==='排盘完成')),['排盘完成']);
        await screenshot(p,file+'-'+width+'-cast');
        if(file==='index'&&width===390){
          await p.locator('#p1').first().click();
          await p.locator('.qm-sheet:not([hidden])').waitFor();
          await p.waitForFunction(()=>getComputedStyle(document.getElementById('service-drawer')).visibility==='hidden');
          await screenshot(p,'qimen-390-palace');
          await p.locator('.qm-sheet-close').click();
        }
        const before=requests.length;
        await openSupport(p);
        assert.equal(requests.length,before,'opening without a credential does not issue one');
        assert.equal(await p.locator('#support-recovery').evaluate(e=>e.open),false);
        if(file==='liuyao'&&width===390){
          await p.locator('#support-close').click();
          const gap=await p.evaluate(()=>document.getElementById('lyDock').getBoundingClientRect().top-document.getElementById('service-drawer').getBoundingClientRect().bottom);
          assert(gap>=12,'六爻底栏与茶杯间距='+gap);
          await screenshot(p,'liuyao-390-dock');
          return {gap};
        }
        return 'pass';
      });
      const firstPaint={index:['.top','#qmSetup','#year'],bazi:['.top','#entryPanel','#birthYear'],liuyao:['.top','#question','#castTimePicker'],ziwei:['.top','#zwBuildBirth'],daily:['.top','#profileCreator']};
      for(const file of pages) await task(ctx,file+'-prejs-'+width,async p=>{
        const block=/\.js(?:\?|$)/;
        await p.route(block,r=>r.fulfill({status:200,contentType:'text/javascript',body:''}));
        await p.goto(base+'/new/'+file+'.html');
        assert.equal(await p.evaluate(()=>typeof DeepSeekClient),'undefined');
        assert(await p.locator('h1').isVisible());
        await p.evaluate(()=>document.fonts.ready);
        const box=()=>p.locator(firstPaint[file].join(',')).evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return [r.y,r.height]}));
        const before=await box();
        assert(before.length>=2);
        if(file==='index'||file==='bazi'){
          const input=file==='index'?'#year':'#birthYear';
          assert.match(await p.locator(input).inputValue(),/^\d{4}$/);
        }
        if(file==='liuyao')assert.equal(await p.locator('.coin-zi[aria-hidden=true] i').count(),12);
        await screenshot(p,file+'-'+width+'-prejs');
        await p.unroute(block);
        await p.reload();
        await p.evaluate(()=>document.fonts.ready);
        const after=await box();
        assert.equal(before.length,after.length);
        assert.deepEqual(after,before,'first-paint geometry at '+file+' '+width);
        return {before,after};
      });
      await ctx.close();
    }

    const ctx=await context(390);
    await task(ctx,'old bazi & unknown across pages',async p=>{
      await goto(p,'old','bazi.html');
      const old=await p.evaluate(()=>{
        const plain=BaziEngine.createBaziProfile({gender:'男', input:{year:1990,month:6,day:30,hour:12,minute:0},useTrueSolar:false});
        delete plain.time.standard;delete plain.time.daylightSaving;
        const unknown=structuredClone(plain);unknown.time.timeUnknown=true;unknown.time.location=null;
        const r={id:'stage11-old-bazi',name:'合成旧盘',bazi:plain,aiHistory:[{q:'旧问',a:'旧答',t:'12:00'}]};
        localStorage.setItem('bazi_records',JSON.stringify([r,{...r,id:'stage11-unknown',bazi:unknown}]));
        return{raw:localStorage.getItem('bazi_records'),pillars:plain.pillars};
      });
      await goto(p,'new','bazi.html');
      await p.evaluate(()=>loadBaziRecord('stage11-old-bazi'));
      await p.locator('#resultArea').waitFor({state:'visible'});
      const bazi=await p.evaluate(old=>({unchanged:localStorage.getItem('bazi_records')===old.raw,pillars:JSON.stringify(currentBazi.pillars)===JSON.stringify(old.pillars),history:aiHistory[0].a,luckReset:luckSelection.year===null}),old);
      await goto(p,'new','index.html');
      const qi=await p.evaluate(async()=>{
        await AssetLoader.load('qimenBazi');
        await selectQimenBaziRecord('bazi:stage11-unknown');
        const t=buildQimenBaziContext(qimenLinkedBazi,null,'general');
        return {unknown:qimenLinkedBirth(qimenLinkedBazi).timeUnknown,noFourPillarsOrLuck:!/(四柱|当前大运)/.test(t)};
      });
      await goto(p,'new','daily.html');
      const daily=await p.evaluate(()=>{
        const E=DailyFortuneEngine,[a,b]=JSON.parse(localStorage.getItem('bazi_records'));
        const real=E.profileFromBaziRecord(a),unknown=E.profileFromBaziRecord(b);
        const day=E.buildSnapshot(unknown,'2026-12-11');
        return {idsDiffer:real.id!==unknown.id,natal:day.facts.natal.length,hasLuck:!!day.facts.luck.current};
      });
      assert(bazi.unchanged&&bazi.pillars&&bazi.history==="旧答"&&qi.unknown&&qi.noFourPillarsOrLuck&&daily.idsDiffer);return {bazi,qi,daily};
    });
    await task(ctx,'old qimen health',async p=>{
      await goto(p,'old','index.html');
      await p.locator('button[onclick="doPaiPan()"]').click();
      const old=await p.evaluate(()=>{
        const a=JSON.parse(localStorage.getItem(AUTO_HISTORY_STORAGE)||'[]')[0];
        if(!a)throw Error('old cast did not write a row');
        a.questionType='health';a.data.questionType='health';a.question='旧健康问题示例';
        a.aiHistory=[{q:'旧问',a:'旧答'}];
        localStorage.setItem(AUTO_HISTORY_STORAGE,JSON.stringify([a]));
        return {id:a.id,raw:localStorage.getItem(AUTO_HISTORY_STORAGE)};
      });
      await goto(p,'new','index.html');
      await p.evaluate(id=>loadHistory(id,'auto'),old.id);
      const value=await p.evaluate(old=>({same:localStorage.getItem(AUTO_HISTORY_STORAGE)===old.raw,type:getQuestionType(),risk:aiHistory[0]?.legacyRisk}),old);assert.deepEqual(value,{same:true,type:'general',risk:true});return value;
    });
    await task(ctx,'old high-risk liuyao',async p=>{
      await goto(p,'old','liuyao.html');
      const old=await p.evaluate(()=>{
        document.getElementById('question').value='这场官司会赢吗？';
        finishCast('manual',[7,8,7,8,7,8],collectMeta());
        const id=currentRecord.id,rows=JSON.parse(localStorage.getItem('liuyao_records_v1')),item=rows.find(v=>v.id===id);
        item.aiHistory=[{question:'这场官司会赢吗？',answer:'旧风险断语样本',createdAt:'2026-11-17T12:00:00Z'}];
        localStorage.setItem('liuyao_records_v1',JSON.stringify(rows));openRecord(id);
        return {id,raw:localStorage.getItem('liuyao_records_v1'),tipVisible:document.getElementById('aiHistory').textContent.includes('旧风险断语样本')};
      });
      await goto(p,'new','liuyao.html');
      await p.evaluate(id=>openRecord(id),old.id);
      const value=await p.evaluate(old=>({visible:document.getElementById('aiHistory').textContent.includes('旧风险断语样本'),same:localStorage.getItem('liuyao_records_v1')===old.raw}),old);assert.deepEqual(value,{visible:false,same:true});return value;
    });
    await task(ctx,'old ziwei',async p=>{
      await goto(p,'old','ziwei.html');
      await p.locator('input[name="timeBasis"][value="beijing"]').check();
      await p.locator('#personLabel').fill('合成旧命盘');
      await p.locator('#birthForm button[type=submit]').click();
      const old=await p.evaluate(()=>{
        const rows=JSON.parse(localStorage.getItem('ziwei_records_v1')||'[]');if(!rows[0])throw Error('old chart not saved');
        rows[0].aiHistory=[{id:'z-legacy-ai',question:'旧问',answer:'合成历史答复',model:'legacy',createdAt:'2026-11-17T12:00:00Z',horoscopeSnapshot:null}];
        localStorage.setItem('ziwei_records_v1',JSON.stringify(rows));return localStorage.getItem('ziwei_records_v1');
      });
      await goto(p,'new','ziwei.html');
      await p.locator('#zwHomeSaved').click();
      await p.locator('[data-open-record]').first().click();
      await p.locator('#zwTabs [data-zw-tab=ai]').click();
      const value={diff:await p.evaluate(old=>{const before=JSON.parse(old),after=JSON.parse(localStorage.getItem('ziwei_records_v1'));const a=after.find(r=>r.id===before[0].id);return {counts:[before.length,after.length], keys:Object.keys({...before[0],...a}).filter(k=>JSON.stringify(before[0][k])!==JSON.stringify(a?.[k])), fields:Object.keys({...before[0].localBirthData,...a?.localBirthData}).filter(k=>JSON.stringify(before[0].localBirthData[k])!==JSON.stringify(a?.localBirthData?.[k]))}},old),history:await p.locator('#conversation').textContent().then(t=>t.includes('合成历史答复'))};assert.deepEqual(value.diff.counts,[1,1]);assert(value.history);return value;
    });
    const diaryMigration=await context(390);
    await task(diaryMigration,'old daily indexedDB',async p=>{
      await goto(p,'old','daily.html');
      const old=await p.evaluate(async()=>{
        const b=BaziEngine.createBaziProfile({gender:'男',input:{year:1988,month:7,day:6,hour:8,minute:10},useTrueSolar:false});
        const pr=DailyFortuneEngine.profileFromBaziRecord({id:'daily-legacy',bazi:b});
        const date='2026-12-11',generatedAt='2026-12-10T04:00:00.000Z',key=pr.id+'|'+date;
        const snapshot=DailyFortuneEngine.buildSnapshot(pr,date,generatedAt);
        const entry={id:'day-note',text:'合成日记原文',includeInAi:false},ai={id:'day-ai',answer:'合成历史答复'};
        await storePut('profiles',pr);await storePut('days',{key,profileId:pr.id,date,snapshot,entries:[entry],entryRevision:7,ai:[ai]});
        localStorage.setItem(ACTIVE_PROFILE_STORAGE,pr.id);return {id:pr.id,key,date,generatedAt};
      });
      await goto(p,'new','daily.html');
      await p.waitForFunction(()=>!document.getElementById('main').dataset.profileStartup);
      const selected=await p.evaluate(()=>activeProfile?.id);
      assert.equal(selected,old.id,await p.locator('#appStatus').textContent());
      const value=await p.evaluate(async old=>{
        await loadDay(old.date);
        const d=await storeGet('days',old.key);return {rev:d.entryRevision,entryKept:d.entries[0].text==='合成日记原文',aiKept:d.ai[0].answer==='合成历史答复',stale:!!d.ai[0].engineStale,initialFrozen:d.initialSnapshot?.generatedAt===old.generatedAt,currentFrozen:d.snapshot.generatedAt===old.generatedAt};
      },old);
      assert(value.entryKept&&value.aiKept&&value.initialFrozen&&value.currentFrozen);return value;
    });

    await diaryMigration.close();

    await task(ctx,'worker + old client',async p=>{
      await goto(p,'old','index.html');
      const before=upstream;
      const answer=await p.evaluate(async token=>{
        localStorage.setItem('qimen_credential',token);
        localStorage.setItem('qimen_ai_transfer_consent_v1','{"ai":true,"diary":true}');
        return (await DeepSeekClient.requestFinal({messages:[{role:'user',content:'旧页面兼容请求'}],maxTokens:4096})).answer;
      },tokenA);
      assert.match(answer,/合成答复/);assert.equal(upstream-before,1);
      return 'one upstream call through the candidate Worker';
    });
    await task(ctx,'daily strict budget',async p=>{
      await goto(p,'new','daily.html');
      await cast(p,'daily');
      const before=chats.length;
      await p.evaluate(async()=>{
        activeDay.entries=Array.from({length:20},(_,i)=>({id:'edge-'+i,time:'08:'+String(i).padStart(2,'0'),text:'合成待发日记。'.repeat(170),includeInAi:true,createdAt:new Date().toISOString()}));
        activeDay.entryRevision=99;
        await saveActiveDay();
        updateAiButton();
        await generateDailyAi();
      });
      assert.equal(chats.length,before);
      await p.locator('#dailyAiBudgetStatus').waitFor();
      assert.match(await p.locator('#dailyAiBudgetStatus').textContent(),/减少勾选/);
      assert.match(await p.locator('#dailyAiSelection').textContent(),/将发送 20 条/);
      await p.locator('#dailyAiBudgetStatus').scrollIntoViewIfNeeded();
      await screenshot(p,'daily-390-strict-diary');
      const period=await p.evaluate(async()=>{
        const date=activeDay.date;
        const year=DailyFortuneEngine.timelineSelection(activeProfile,date).flowYear;
        await switchDailyView('timeline');
        await toggleTimelineYear(year);
        const noon=Date.parse(date+'T12:00:00+08:00');
        const month=Object.values(timelineNodeMap).find(node=>node.level==='month'&&Date.parse(node.startAt)<=noon&&noon<Date.parse(node.endAt));
        if(!month)throw Error('没有找到日记所在流月');
        await toggleTimelineMonth(month.periodKey);
        await toggleTimelineDay('day:'+date);
        await generateTimelineDayAi(date);
        return month.periodKey;
      });
      assert.equal(chats.length,before);
      const timelineWarning=p.locator('.timeline-day-detail [role="status"]').filter({hasText:'减少勾选'});
      await timelineWarning.waitFor();
      assert.match(await p.locator('.timeline-day-detail .privacy-note').textContent(),/将发送 20 条/);
      await timelineWarning.scrollIntoViewIfNeeded();
      await screenshot(p,'daily-390-timeline-strict');
      const upstreamBefore=upstream;
      await p.evaluate(key=>generateTimelineAi(key),period);
      assert.equal(chats.length,before+1);
      assert.equal(upstream,upstreamBefore+1);
      assert(!JSON.stringify(chats.at(-1)).includes('合成待发日记'));
      return 'today and timeline-day rejected before posting, month posted without diaries';
    });
    await task(ctx,'long follow-up and moving lines',async p=>{
      await goto(p,'new','index.html');
      await cast(p,'index');
      const cutoff=chats.length;
      await p.evaluate(async()=>{
        aiHistory=Array.from({length:22},(_,i)=>({q:'旧轮询问序号'+i,a:'旧轮答案。'.repeat(280)}));
        document.getElementById('question').value='本次最终追问';
        await analyzeWithAI();
      });
      assert.equal(chats.length,cutoff+1);
      const capped=chats.at(-1);
      assert.match(capped.messages.at(-1).content,/本次最终追问/);
      assert(!JSON.stringify(capped).includes('旧轮询问序号0'));
      assert(capped.messages.some(m=>m.content.includes('旧轮询问序号21')));
      assert(capped.bytes<=65536&&capped.messages.length<=40&&capped.messages.reduce((n,m)=>n+m.content.length,0)<=24000);
      await goto(p,'new','liuyao.html');
      await cast(p,'liuyao');
      await p.evaluate(async()=>{
        const line=currentPlate.lines[1];
        confirmUseGodChoice({position:line.position,label:line.label,relative:line.original.relative,stemBranch:line.original.stem+line.original.branch,hidden:false,reason:'合成手动选择'},'manual');
        document.getElementById('aiQuestion').value='先看盘面要点';
        await analyzeWithAI();
        const input=document.getElementById('aiFollowupQuestion')||document.getElementById('aiQuestion');
        input.value='继续看看哪些条件需要留意';
        await analyzeWithAI(input.id);
      });
      assert.equal(chats.length,cutoff+3);
      assert.equal(await p.evaluate(()=>currentRecord.aiHistory.length),2,await p.locator('#aiStatus').textContent());
      const edges=chats.slice(cutoff+1).map(c=>c.bytes);
      assert(edges.every(n=>n<=65536));
      return {qimenBytes:capped.bytes,qimenMessages:capped.messages.length,liuyaoBytes:edges};
    });
    await ctx.close();
    const support=await context(1440);
    await support.addInitScript(token=>{
      if(!localStorage.getItem('qimen_credential')){
        localStorage.setItem('qimen_credential',token);
        localStorage.setItem('qimen_ai_transfer_consent_v1','{"ai":true,"diary":true}');
        localStorage.setItem('qimen_pending_order',JSON.stringify({ref:'edge-old-order',amount:6,started:Date.now()-700000}));
        localStorage.setItem('qimen_guide_seen_v1','1');
      }
    },tokenA);
    const a=observe(await support.newPage()), b=observe(await support.newPage());
    let acceptSwap=false,switchPrompts=0;
    a.on('dialog',d=>{if(d.message().includes('先复制保存旧码')){switchPrompts++;return acceptSwap?d.accept():d.dismiss()}return d.accept()});
    try{
      await goto(a,'new','index.html');
      await goto(b,'new','bazi.html');
      await openSupport(a);
      await a.locator('#support-quota-card').getByText(/有效至 2027-01-01 09:43/).waitFor();
      assert(await a.evaluate(token=>{
        const keys=Object.keys(localStorage);
        return localStorage.getItem('qimen_credential')===token&&localStorage.getItem('qimen_ai_transfer_consent_v1')==='{"ai":true,"diary":true}'&&keys.some(k=>k.startsWith('qimen_pending_order:')&&localStorage.getItem(k).includes('edge-old-order'));
      },tokenA));
      await a.getByText(/次数跟随当前浏览器保存的凭证/).waitFor();
      await a.locator('#support-recovery summary').click();
      assert(!(await a.locator('#support-code-preview').textContent()).includes(tokenA));
      assert.equal(await a.locator('#support-restore-code').evaluate(e=>getComputedStyle(e).fontSize),'16px');
      await a.locator('#support-copy-code').click();
      assert.equal(await a.evaluate(()=>navigator.clipboard.readText()),tokenA);
      const paymentButtonInsets = await a.locator('#support-dialog').evaluate(dialog => {
        const {left, top} = dialog.getBoundingClientRect();
        const visible = {
          left: Math.max(0, left + dialog.clientLeft),
          top: Math.max(0, top + dialog.clientTop),
          right: Math.min(innerWidth, left + dialog.clientLeft + dialog.clientWidth),
          bottom: Math.min(innerHeight, top + dialog.clientTop + dialog.clientHeight),
        };
        return Object.fromEntries(['support-close', 'support-pay', 'support-close-x'].map(id => {
          const button = document.getElementById(id).getBoundingClientRect();
          return [id, Math.min(button.left - visible.left, button.top - visible.top,
            visible.right - button.right, visible.bottom - button.bottom)];
        }));
      });
      assert(Object.values(paymentButtonInsets).every(inset => inset >= 0), JSON.stringify(paymentButtonInsets));
      await screenshot(a,'support-1440-recovery');
      await a.locator('#support-restore-code').fill(tokenB);
      await a.locator('#support-restore').click();
      await a.waitForFunction(()=>!document.getElementById('support-restore').disabled);
      assert.equal(await a.evaluate(()=>DeepSeekClient.getStoredCredential()),tokenA);
      acceptSwap=true;
      await a.locator('#support-restore').click();
      await b.waitForFunction(token=>DeepSeekClient.getStoredCredential()===token,tokenB);
      assert.equal(switchPrompts,2);
      await b.close();
      quota404=true;
      await a.locator('#support-close-x').click();
      assert.equal(await a.locator('#support-dialog[open]').count(), 0);
      await openSupport(a);
      await a.locator('#support-quota-card').getByText('当前服务暂未提供余额查询。').waitFor();
      await screenshot(a,'support-1440-old-worker');
      const before=upstream;
      assert.match(await a.evaluate(async()=>(await DeepSeekClient.requestFinal({messages:[{role:'user',content:'旧余额接口兼容请求'}]})).answer),/合成答复/);
      assert.equal(upstream-before,1);
      paid=true;
      await a.locator('#support-pay').click();
      try{await a.locator('#support-success-dialog[open]').waitFor();}
      catch(error){throw Error((await a.locator('#support-status').textContent())+' '+JSON.stringify(requests.slice(-12))+' '+error.message);}

      await a.locator('#support-success-copy').click();
      assert.equal(await a.evaluate(()=>navigator.clipboard.readText()),tokenB);
      await screenshot(a,'support-1440-payment-success');
      quota404=false;
      findings.push(['support', {checks: 'balance, order, consent, confirm/cancel, cross-tab, 404 and clipboard', paymentButtonInsets}]);
    }catch(error){issues.push('support: '+error.message)}
    finally{await support.close()}
  } finally { await browser.close();server.close(); }
  const report={findings,issues,chatRequests:chats.length,upstream};
  if(out) fs.writeFileSync(path.join(out,'edge-results.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
  assert.deepEqual(issues,[]);
}
run().catch(e=>{console.error(e);server.close();process.exitCode=1;});

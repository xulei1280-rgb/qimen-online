(function (root) {
  'use strict';
  const assets = {
    locations: ['china-locations.js?v=20261122.1', 'ChinaLocations'],
    lunar: ['vendor/iztro/2.5.8/iztro.min.js', 'iztro'],
    records: ['record-alpha-index.js?v=20261207.2', 'RecordAlphaIndex'],
    baziShenSha: ['bazi-shensha.js?v=20261122.1', 'BaziShenSha'],
    baziEngine: ['bazi-engine.js?v=luck-20261128.19', 'BaziEngine'],
    qimenBazi: ['qimen-birth-link.js?v=20261207.1', 'QimenBirthLink'],
    baziVisuals: ['bazi-visuals.js?v=20261206.1', 'BaziVisuals'],
    baziGlossary: ['bazi-glossary.js?v=20261210.2', 'BaziGlossary'],
  };
  const pending = new Map();
  const idleQueue = new Set();
  const prerequisites = { baziEngine: "baziShenSha", qimenBazi: "baziEngine", baziGlossary: "baziEngine" };
  let idleScheduled = false;

  function load(key, priority = "high") {
    idleQueue.delete(key);
    const prerequisite = prerequisites[key];
    return prerequisite ? load(prerequisite, priority).then(() => loadScript(key, priority)) : loadScript(key, priority);
  }

  function loadScript(key, priority) {
    const [path, name] = assets[key];
    if (root[name]) return Promise.resolve(root[name]);
    const url = new URL(path, document.baseURI).href;
    if (pending.has(url)) return pending.get(url);
    const script = document.createElement("script");
    script.src = url;
    script.fetchPriority = priority;
    const promise = new Promise((resolve, reject) => {
      const timer = root.setTimeout(() => finish(false), 12000);
      function finish(ok) {
        root.clearTimeout(timer);
        script.onload = script.onerror = null;
        if (ok && root[name]) resolve(root[name]);
        else { script.remove(); reject(new Error("资源加载暂不可用，请重试。")); }
      }
      script.onload = () => finish(true);
      script.onerror = () => finish(false);
    }).finally(() => pending.delete(url));
    pending.set(url, promise);
    document.head.appendChild(script);
    return promise;
  }

  function nextIdle() {
    if (idleScheduled || !idleQueue.size) return;
    idleScheduled = true;
    const run = async () => {
      const key = idleQueue.values().next().value;
      if (key) await load(key, "low").catch(() => {});
      idleScheduled = false;
      nextIdle();
    };
    if (root.requestIdleCallback) root.requestIdleCallback(run);
    else root.setTimeout(run, 150);
  }

  function warm(key) { idleQueue.add(key); nextIdle(); }

  function intent(element, key) {
    if (!element) return;
    const start = () => load(key).catch(() => {});
    element.addEventListener("pointerdown", start);
    element.addEventListener("focus", start);
  }

  root.AssetLoader = { load, warm, intent };
})(globalThis);
;
// Birth-form presentation only. Calendar conversion uses the existing local iztro.
// Clock corrections belong to the existing engines, never to this control.
(function (root) {
  'use strict';
  const pad = n => String(n).padStart(2, '0');
  const dateText = d => `${d.year}-${pad(d.month)}-${pad(d.day)}`;
  function lunarFromSolar(date) {
    if (date.year < 1900 || date.year > 2100) throw new Error('该日期超出既有农历换算范围。');
    const raw = root.iztro.astro.bySolar(dateText(date), 0, '男', true, 'zh-CN').rawDates.lunarDate;
    if (raw.lunarYear < 1900 || raw.lunarYear > 2099) throw new Error('农历年份须在 1900 至 2099 年之间。');
    return { year: raw.lunarYear, month: Math.abs(raw.lunarMonth), day: raw.lunarDay, isLeap: Boolean(raw.isLeap) };
  }
  function solarFromLunar(date) {
    if (!Number.isInteger(date.year) || date.year < 1900 || date.year > 2099) throw new Error('农历年份须在 1900 至 2099 年之间。');
    const text = root.iztro.astro.byLunar(dateText(date), 0, '男', Boolean(date.isLeap), true, 'zh-CN').solarDate;
    const [year, month, day] = text.split('-').map(Number);
    const solar = { year, month, day }, check = lunarFromSolar(solar);
    if (check.year !== date.year || check.month !== date.month || check.day !== date.day || check.isLeap !== Boolean(date.isLeap)) {
      throw new Error('该农历日期或闰月不存在，请核对。');
    }
    return solar;
  }
  function create(onChange) {
    const el = id => document.getElementById(id);
    const year = el('birthYear'), month = el('birthMonth'), day = el('birthDay');
    const hour = el('birthHour'), minute = el('birthMinute'), leap = el('birthLeap');
    const radios = Array.from(document.querySelectorAll('input[name="calendarType"]'));
    let calendarType = 'solar', calendarRequest = 0;
    function options(select, count, first, label) {
      select.innerHTML = '';
      for (let n = first; n < first + count; n++) select.add(new Option(label(n), n));
    }
    for (const [select, count, first, label] of [
      [month, 12, 1, n => n + '月'], [hour, 24, 0, n => pad(n) + '时'], [minute, 60, 0, n => pad(n) + '分'],
    ]) {
      const selected = select.value;
      options(select, count, first, label);
      if (selected !== '') select.value = selected;
    }
    function sourceDate() {
      return { year: Number(year.value), month: Number(month.value), day: Number(day.value), isLeap: calendarType === 'lunar' && leap.checked };
    }
    function solarDate() {
      const d = sourceDate();
      if (!Number.isInteger(d.year) || d.year < 1 || d.year > 9999) throw new Error('请填写有效的出生年份。');
      if (calendarType === 'lunar') return solarFromLunar(d);
      const check = new Date(0);
      check.setUTCFullYear(d.year, d.month - 1, d.day);
      if (check.getUTCFullYear() !== d.year || check.getUTCMonth() + 1 !== d.month || check.getUTCDate() !== d.day) throw new Error('请核对出生日期。');
      return { year: d.year, month: d.month, day: d.day };
    }
    function updateDays(preferred) {
      const d = sourceDate(), wanted = preferred || d.day || 1;
      let max = 31, legalLeap = false;
      if (d.year >= 1 && d.year <= 9999) {
        if (calendarType === 'lunar') {
          try { solarFromLunar({ ...d, day: 1, isLeap: true }); legalLeap = true; } catch (_) { /* ordinary month */ }
          if (!legalLeap) leap.checked = false;
          try { solarFromLunar({ ...d, day: 30, isLeap: leap.checked }); max = 30; } catch (_) { max = 29; }
        } else {
          const end = new Date(0);
          end.setUTCFullYear(d.year, d.month, 0);
          max = end.getUTCDate();
        }
      }
      leap.disabled = !legalLeap;
      el('birthLeapLabel').hidden = calendarType !== 'lunar';
      options(day, max, 1, n => calendarType === 'lunar' ? ['初一','初二','初三','初四','初五','初六','初七','初八','初九','初十','十一','十二','十三','十四','十五','十六','十七','十八','十九','二十','廿一','廿二','廿三','廿四','廿五','廿六','廿七','廿八','廿九','三十'][n-1] : n + '日');
      day.value = Math.min(wanted, max);
      Array.from(month.options).forEach((option, i) => { option.textContent = calendarType === 'lunar' ? ['正月','二月','三月','四月','五月','六月','七月','八月','九月','十月','冬月','腊月'][i] : (i + 1) + '月'; });
    }
    function setDate(type, date, clock) {
      calendarRequest++;
      calendarType = type === 'lunar' ? 'lunar' : 'solar';
      el('birthDateError').textContent = '';
      radios.forEach(r => { r.checked = r.value === calendarType; });
      year.min = calendarType === 'lunar' ? '1900' : '1';
      year.max = calendarType === 'lunar' ? '2099' : '9999';
      year.value = date.year;
      month.value = date.month;
      leap.checked = Boolean(date.isLeap);
      updateDays(date.day);
      if (clock) { hour.value = clock.hour; minute.value = clock.minute; }
    }
    async function switchCalendar(event) {
      const target = event.target.value, request = ++calendarRequest;
      if (target === calendarType) return;
      const errorBox = el('birthDateError');
      if (!root.iztro?.astro && root.AssetLoader) {
        radios.forEach(r => { r.checked = r.value === calendarType; });
        errorBox.textContent = '正在准备农历换算…';
        try { await root.AssetLoader.load('lunar'); }
        catch (_) {
          if (request === calendarRequest) errorBox.textContent = '农历换算暂不可用，请重试，或继续使用公历。';
          return;
        }
        if (request !== calendarRequest) return;
      }
      try {
        const solar = solarDate();
        const date = target === 'lunar' ? lunarFromSolar(solar) : solar;
        setDate(target, date);
        onChange();
      } catch (error) {
        radios.forEach(r => { r.checked = r.value === calendarType; });
        errorBox.textContent = error.message;
      }
    }
    radios.forEach(r => {
      if (r.value === 'lunar') root.AssetLoader?.intent(r, 'lunar');
      r.addEventListener('click', () => {
        if (r.value === calendarType) {
          calendarRequest++;
          el('birthDateError').textContent = '';
        }
      });
      r.addEventListener('change', switchCalendar);
    });
    [year, month, day, hour, minute, leap].forEach(input => input.addEventListener('input', () => {
      calendarRequest++;
      el('birthDateError').textContent = '';
      if (input === year || input === month || input === leap) updateDays();
      onChange();
    }));
    if (year.value) updateDays();
    return {
      setDate, updateDays, sourceDate, solarDate,
      cancelPending() { calendarRequest++; el("birthDateError").textContent = ""; },
      get calendarType() { return calendarType; },
      clock() { return { hour: Number(hour.value), minute: Number(minute.value) }; },
      inputTime() { return { ...solarDate(), ...this.clock() }; },
    };
  }
  root.BirthDateInput = { create, lunarFromSolar, solarFromLunar, dateText };
})(window);
;
(function (root) {
  'use strict';

  // Mainland China, Beijing clock only. Source: https://data.iana.org/time-zones/tzdb/asia (Rule PRC).
  var periods = [
    [1986, 5, 4, 9, 14], [1987, 4, 12, 9, 13], [1988, 4, 17, 9, 11],
    [1989, 4, 16, 9, 17], [1990, 4, 15, 9, 16], [1991, 4, 14, 9, 15]
  ];

  function civilMs(t) {
    var date = new Date(0);
    date.setUTCFullYear(Number(t.year), Number(t.month) - 1, Number(t.day));
    date.setUTCHours(Number(t.hour), Number(t.minute) || 0, 0, 0);
    return date.getTime();
  }

  function shiftMinutes(t, minutes) {
    // UTC getters are calendar arithmetic here, not a conversion to the computer's time zone.
    var date = new Date(civilMs(t) + Math.round(minutes) * 60000);
    return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate(), hour: date.getUTCHours(), minute: date.getUTCMinutes() };
  }

  function daylightStatus(t) {
    var p = periods.find(function (row) { return row[0] === Number(t.year); });
    if (!p) return { applicable: false, missing: false, repeated: false };
    var ms = civilMs(t);
    var start = civilMs({ year: p[0], month: p[1], day: p[2], hour: 2 });
    var end = civilMs({ year: p[0], month: p[3], day: p[4], hour: 2 });
    return { applicable: ms >= start && ms < end, missing: ms >= start && ms < start + 3600000, repeated: ms >= end - 3600000 && ms < end };
  }

  function normalize(t, useDaylightSaving) {
    var status = daylightStatus(t);
    if (useDaylightSaving && (!status.applicable || status.missing)) {
      var error = new Error(status.missing
        ? '这一天钟表由02:00拨到03:00，夏令钟表没有02:00至02:59，请核对出生记录；若填的是已还原的标准时间，请取消夏令时。'
        : '该时间不在中国大陆1986至1991年夏令时适用时段，请取消夏令时。');
      error.code = status.missing ? 'DST_NONEXISTENT_TIME' : 'DST_OUTSIDE_PERIOD';
      throw error;
    }
    return { standard: useDaylightSaving ? shiftMinutes(t, -60) : t, daylightSaving: Boolean(useDaylightSaving), daylightSavingMinutes: useDaylightSaving ? -60 : 0 };
  }

  function hint(status) {
    if (status.missing) return '当天02:00至02:59为拨表跳过的时段，请核对填写的是钟表时间还是已还原的标准时间。';
    if (status.repeated) return '当天01:00至01:59出现两次：拨表前的夏令钟表时间请勾选，拨表后的标准时间不勾选。';
    return status.applicable ? '该日期处于中国大陆夏令时期间，填写当时钟表时间的请勾选；已减过一小时的不勾选。' : '';
  }

  var helpHtml = '<p>适用于中国大陆1986至1991年：出生记录若使用当时拨快一小时的夏令钟表时间，请勾选，系统会先减去一小时。已经自行还原的标准北京时间，请勿重复勾选。</p><ul>' +
    periods.map(function (p) { return '<li>' + p[0] + '年：' + p[1] + '月' + p[2] + '日至' + p[3] + '月' + p[4] + '日</li>'; }).join('') +
    '</ul><p>以上均为公历。开始日02:00拨到03:00，结束日02:00拨回01:00；切换当天按具体时刻判断。夏令时校正后，再按选择换算真太阳时。</p><p>港澳台、海外及其他历史时制不适用此表。</p>';

  var api = { shiftMinutes: shiftMinutes, daylightStatus: daylightStatus, normalize: normalize, hint: hint, helpHtml: helpHtml };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.BirthTime = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
;
(function (root) {
  'use strict';

  const keys = { bazi: 'bazi_records', ziwei: 'ziwei_records_v1' };
  const recentKey = 'bazi_recent_birth_location_v1';
  const draftKey = 'ziwei_to_bazi_birth_draft_v1';
  const ttl = 5 * 60 * 1000;

  function string(value) { return typeof value === 'string' ? value.trim() : ''; }
  function number(value) {
    return (typeof value === 'number' || string(value)) && Number.isFinite(Number(value)) ? Number(value) : null;
  }
  function location(value) {
    const lng = number(value?.lng);
    if (lng === null || Math.abs(lng) > 180) return null;
    const lat = number(value.lat);
    return { name: string(value.name) || '自定义地点', lng, lat: lat !== null && Math.abs(lat) <= 90 ? lat : null };
  }
  function date(value, lunar = false) {
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [year, month, day] = value.split('-').map(Number);
      value = { year, month, day };
    }
    const [year, month, day] = [number(value?.year), number(value?.month), number(value?.day)];
    if (!Number.isInteger(year) || year < 1900 || year > (lunar ? 2099 : 2100) ||
        !Number.isInteger(month) || month < 1 || month > 12 ||
        !Number.isInteger(day) || day < 1 || day > (lunar ? 30 : new Date(Date.UTC(year, month, 0)).getUTCDate())) return null;
    return lunar ? { year, month, day, isLeap: value.isLeap === true } : { year, month, day };
  }
  function clock(value) {
    if (typeof value === 'string' && /^\d{2}:\d{2}$/.test(value)) {
      const [hour, minute] = value.split(':').map(Number);
      value = { hour, minute };
    }
    const hour = number(value?.hour), minute = number(value?.minute);
    return Number.isInteger(hour) && hour >= 0 && hour < 24 && Number.isInteger(minute) && minute >= 0 && minute < 60
      ? { hour, minute } : null;
  }
  function sex(value) {
    if (value === '男' || value === 'male') return 'male';
    if (value === '女' || value === 'female') return 'female';
    return '';
  }
  function personName(record, module) {
    const name = string(module === 'bazi' ? record?.bazi?.person : record?.localBirthData?.personLabel);
    return module === 'bazi' && /^(?:未命名|测试)$/.test(name) ? '' : name;
  }

  function project(record, sourceModule) {
    const rawId = record?.id;
    if (!((typeof rawId === 'string' && rawId.trim()) || Number.isSafeInteger(rawId))) return null;
    const bazi = sourceModule === 'bazi';
    const raw = bazi ? record.bazi?.time : record.localBirthData;
    if (!raw) return null;
    const basis = bazi ? (raw.enabled === false ? 'beijing' : raw.enabled === true ? 'trueSolar' : '') : raw.timeBasis;
    const timeBasis = basis === 'trueSolar' ? 'trueSolar' : 'beijing';
    const enteredClock = clock(bazi ? raw.input : raw.birthTime);
    const timeUnknown = raw.timeUnknown === true || !enteredClock;
    const calendarType = raw.calendarType === 'lunar' ? 'lunar' : 'solar';
    const lunar = calendarType === 'lunar';
    const solarDate = date(bazi ? raw.input : raw.solarDate);
    const sourceDate = lunar ? date(bazi ? raw.sourceDate : {
      year: raw.lunarYear, month: raw.lunarMonth, day: raw.lunarDay, isLeap: raw.isLeapMonth,
    }, true) : solarDate;
    const civilClock = timeUnknown ? null : enteredClock;
    const gender = sex(bazi ? record.bazi.gender : raw.gender);
    if (!solarDate || !sourceDate || !gender || (!timeUnknown && !civilClock)) return null;
    const place = location(raw.location) || (!bazi && location({ lng: raw.longitude }));
    const daylight = bazi ? raw.daylightSaving : raw.useDaylightSaving;
    const timestamp = [record.createdTs, record.createdAt, record.updatedTs, record.updatedAt]
      .map(value => typeof value === 'number' ? value : Date.parse(value)).find(Number.isFinite) ?? 0;
    const savedYear = bazi ? string(record.bazi.pillars?.year) : '';
    return {
      sourceModule, sourceId: String(rawId), person: personName(record, sourceModule), gender, calendarType, sourceDate,
      solarDate, clock: civilClock, timeUnknown, timeBasis, useDaylightSaving: daylight === true, location: place || null,
      timestamp, savedYear, complete: Boolean((basis === 'beijing' || basis === 'trueSolar') && typeof daylight === 'boolean'),
    };
  }

  function readRows(storage, module) {
    try {
      const raw = storage.getItem(keys[module]);
      const records = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(records)) return [];
      return records.map(record => ({ record, profile: project(record, module) })).filter(row => row.profile);
    } catch (_) { return []; }
  }
  function read(storage, module) { return readRows(storage, module).map(row => row.profile); }

  function fingerprint(profile) {
    if (!profile.person || !profile.complete || profile.timeUnknown || !profile.clock ||
        (profile.timeBasis === 'trueSolar' && !profile.location)) return '';
    return JSON.stringify([
      profile.person.normalize('NFC'), profile.gender, profile.solarDate, profile.clock, profile.timeUnknown,
      profile.timeBasis, profile.useDaylightSaving, profile.timeBasis === 'trueSolar' ? profile.location.lng : null,
    ]);
  }
  function legacyTitle(record) {
    const title = string(record.name);
    const day = record.bazi?.pillars?.day;
    if (!/^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$/.test(day || "") || !title.endsWith(" " + day + "日")) return "";
    const person = title.slice(0, -(day.length + 2)).trim();
    return /^(?:未命名|测试)$/.test(person) ? "" : person;
  }
  function comparisonRow(row, allowLegacyTitle) {
    const {record, profile} = row;
    const bazi = profile.sourceModule === "bazi";
    const raw = bazi ? record.bazi.time : record.localBirthData;
    const basis = bazi ? raw.enabled === true || raw.enabled === false : ["beijing", "trueSolar"].includes(raw.timeBasis);
    const daylight = bazi ? raw.daylightSaving : raw.useDaylightSaving;
    const person = profile.person || (allowLegacyTitle && bazi ? legacyTitle(record) : "");
    if (!person || !basis || profile.timeUnknown || !profile.clock || (daylight != null && typeof daylight !== "boolean")) return null;
    const lng = profile.timeBasis === "trueSolar" ? profile.location?.lng : null;
    if (lng === undefined) return null;
    return { ...row, lng, key: JSON.stringify([person.normalize("NFC"), profile.gender, profile.solarDate, profile.clock, profile.timeBasis, daylight === true]),
      usedTitle: !profile.person, correction: bazi ? raw.correction : record.natalSnapshot?.effective?.trueSolar?.correctionMinutes };
  }
  function sameSolarMinute(a, b) {
    if (a.lng === b.lng) return true;
    if (Math.round(a.lng * 10000) !== Math.round(b.lng * 10000)) return false;
    const bazi = a.profile.sourceModule === "bazi" ? a : b, ziwei = bazi === a ? b : a;
    if (!Number.isFinite(bazi.correction) || !Number.isFinite(ziwei.correction)) return false;
    const delta = (ziwei.lng - bazi.lng) * 4;
    const baziMinute = Math.round(bazi.correction), ziweiMinute = Math.floor(ziwei.correction);
    // Ziwei persists the correction rounded to 0.01 minute. Keep the pair
    // visible if that uncertainty could affect a minute or date boundary.
    return Math.round(bazi.correction + delta) === baziMinute &&
      [ziwei.correction, ziwei.correction - delta].every(value =>
        Math.floor(value - .005) === ziweiMinute && Math.floor(value + .005) === ziweiMinute);
  }
  function sameIdentity(a, b) { return Boolean(a && b && a.key === b.key && sameSolarMinute(a, b)); }
  function pointsTo(record, profile) {
    const ref = record.originBirthRef;
    return ref?.sourceModule === profile.sourceModule && ref.sourceId === profile.sourceId;
  }
  function validatedOrigin(storage, record, module, ref) {
    const other = module === "bazi" ? "ziwei" : "bazi";
    if (ref?.sourceModule !== other || typeof ref.sourceId !== "string") return null;
    const profile = project(record, module);
    const source = readRows(storage, other).find(row => row.profile.sourceId === ref.sourceId);
    const candidate = profile && comparisonRow({record, profile}, false);
    const original = source && comparisonRow(source, false);
    return candidate && original && candidate.key === original.key && candidate.lng === original.lng
      ? { sourceModule: other, sourceId: ref.sourceId } : null;
  }
  function incoming(storage, target) {
    const native = readRows(storage, target), foreign = readRows(storage, target === "bazi" ? "ziwei" : "bazi");
    const formal = new Set(native.map(row => fingerprint(row.profile)).filter(Boolean));
    const localKeys = native.map(row => comparisonRow(row, true)).filter(Boolean);
    const foreignKeys = foreign.map(row => comparisonRow(row, true)).filter(Boolean);
    return foreign.filter(row => {
      if (formal.has(fingerprint(row.profile))) return false;
      const candidate = comparisonRow(row, true);
      if (!candidate) return true;
      const matches = localKeys.filter(local => sameIdentity(local, candidate));
      if (matches.some(local => !local.usedTitle && !candidate.usedTitle &&
        (pointsTo(local.record, row.profile) || pointsTo(row.record, local.profile)))) return false;
      return matches.length !== 1 || foreignKeys.filter(other => sameIdentity(matches[0], other)).length !== 1;
    }).map(row => row.profile);
  }
  function people(storage) {
    const seen = new Set();
    return [...read(storage, 'bazi'), ...read(storage, 'ziwei')].filter(profile => {
      const key = fingerprint(profile);
      if (!key) return true;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).sort((a, b) => Number(Boolean(b.person)) - Number(Boolean(a.person)) || b.timestamp - a.timestamp);
  }
  function civilText(profile) {
    const pad = value => String(value).padStart(2, '0');
    const { year, month, day } = profile.solarDate;
    return `${year}-${pad(month)}-${pad(day)}` +
      (profile.clock ? ` ${pad(profile.clock.hour)}:${pad(profile.clock.minute)}` : ' · 缺少时辰');
  }
  function recentLocation(storage, places) {
    try {
      const value = JSON.parse(storage.getItem(recentKey));
      if (Array.isArray(places)) return value && places.find(place => place.name === value.name && place.lng === value.lng) || null;
      if (typeof value?.name !== 'string' || !value.name.trim() ||
          typeof value.lng !== 'number' || !Number.isFinite(value.lng) || Math.abs(value.lng) > 180 ||
          (value.lat != null && (typeof value.lat !== 'number' || !Number.isFinite(value.lat) || Math.abs(value.lat) > 90))) return null;
      return { name: value.name, lng: value.lng, lat: value.lat ?? null };
    } catch (_) { return null; }
  }
  function rememberLocation(storage, place) {
    try { storage.setItem(recentKey, JSON.stringify(location(place))); } catch (_) { /* form remains usable */ }
  }

  function storeDraft(storage, birth, now = Date.now()) {
    const calendarType = birth.calendarType === 'lunar' ? 'lunar' : 'solar';
    const sourceDate = date(birth.sourceDate, calendarType === 'lunar');
    const payload = { version: 1, source: 'ziwei', expiresAt: now + ttl, person: string(birth.person).slice(0, 40),
      gender: sex(birth.gender), calendarType, sourceDate, timeUnknown: true };
    if (!payload.gender || !sourceDate) return false;
    try { storage.setItem(draftKey, JSON.stringify(payload)); return true; } catch (_) { return false; }
  }
  function consumeDraft(storage, now = Date.now(), peek = false) {
    try {
      const raw = storage.getItem(draftKey);
      if (!raw) return null;
      if (!peek) storage.removeItem(draftKey);
      const payload = JSON.parse(raw);
      if (!payload || payload.version !== 1 || payload.source !== 'ziwei' || payload.timeUnknown !== true ||
          !Number.isFinite(payload.expiresAt) || payload.expiresAt <= now || payload.expiresAt > now + ttl ||
          !['solar', 'lunar'].includes(payload.calendarType) || !sex(payload.gender)) return null;
      const sourceDate = date(payload.sourceDate, payload.calendarType === 'lunar');
      return sourceDate && { ...payload, person: string(payload.person).slice(0, 40), sourceDate, ...(peek ? { raw } : {}) };
    } catch (_) { return null; }
  }

  const api = { read, incoming, people, project, fingerprint, personName, civilText, location, validatedOrigin,
    recentLocation, rememberLocation, storeDraft, consumeDraft, peekDraft: storage => consumeDraft(storage, Date.now(), true) };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SharedBirthProfiles = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
;
(function () {
  'use strict';

  var consentKey = 'qimen_ai_transfer_consent_v1';
  var sessionConsent = {};

  function confirmAI(options) {
    var consent;
    try {
      consent = JSON.parse(localStorage.getItem(consentKey) || '{}') || {};
    } catch (error) {
      consent = sessionConsent;
    }
    var diary = !!(options && options.includeDiary);
    if (consent.ai && (!diary || consent.diary)) return true;
    var message = consent.ai ? '' : '盘面和问题将发送至 DeepSeek 处理，是否继续？';
    if (diary && !consent.diary) message += '\n将同时发送所勾选的日记内容，是否继续？';
    if (!window.confirm(message.trim())) return false;
    sessionConsent = { ai: true, diary: !!consent.diary || diary };
    try {
      localStorage.setItem(consentKey, JSON.stringify(sessionConsent));
    } catch (error) {
      // 存储不可用时，本页会话内保留已确认的范围。
    }
    return true;
  }

  window.SiteNotice = { confirmAI: confirmAI };

  var style = document.createElement('style');
  style.textContent = '.site-notice{box-sizing:border-box;max-width:1100px;margin:24px auto;padding:16px 20px 90px;border-top:1px solid currentColor;font:13px/1.8 system-ui,sans-serif;color:inherit;overflow-wrap:anywhere}.site-notice p{margin:0 0 8px}.site-notice summary{cursor:pointer}.site-notice li{margin:6px 0}.site-ai-notice{margin:10px 12px;font:12px/1.7 system-ui,sans-serif;color:inherit;opacity:.85}';
  document.head.appendChild(style);

  function mountFooter() {
    var footer = document.createElement('footer');
    footer.className = 'site-notice';
    footer.innerHTML = '<p>传统文化学习工具，解读仅供参考，不作为医疗、法律或投资决策依据。</p>' +
      '<details><summary>使用与数据说明</summary><ul>' +
      '<li><strong>用途</strong>　按传统规则演示排盘方法，供学习参考，结果不保证准确。</li>' +
      '<li><strong>AI 可能出错</strong>　AI 解读由第三方大模型自动生成，可能有误或前后矛盾。</li>' +
      '<li><strong>决策边界与数据</strong>　不作为医疗、法律、投资等决策依据。排盘和日记默认只存本机浏览器。使用 AI 时，相关盘面和问题会经本站服务转发给 DeepSeek；反馈内容、选填的联系方式和打赏订单记录由本站服务端保存，用于对应功能。</li>' +
      '</ul></details>';
    document.body.appendChild(footer);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountFooter, { once: true });
  else mountFooter();
})();
;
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

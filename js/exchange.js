'use strict';

(() => {
  const { coinScale, yuanScale, parseAmount, formatRatio, formatTier, readRate,
    rateText, loadRate, saveRate, toYuan, toCoins } = window.MHXY;
  const get = id => document.getElementById(id);
  const price = get('price'), coins = get('coins'), yuan = get('yuan');
  const base = get('base-coins'), confirm = get('confirm-rate');
  const rows = [...document.querySelectorAll('tr[data-w]')];
  const add = get('add-compare'), clear = get('clear-compare'), undo = get('undo-compare');
  const compareKey = 'mhxy-tools:comparisons-v1';
  const list = get('compare-list');
  let records = [];
  let beforeRemoval = null;
  let current = null;
  let source = coins;
  let activeRate = loadRate();
  let noticeTimer;

  function renderCustom() {
    const isCoins = source === coins;
    const target = isCoins ? yuan : coins;
    const unit = isCoins ? '元' : 'W';
    const places = isCoins ? 4 : 6;
    const value = parseAmount(source.value, places, 9);
    const invalid = value === null && source.value.trim() !== '';
    get('custom-error').textContent = invalid ? '请输入非负数，整数最多 9 位，小数最多 ' + places + ' 位。' : '';
    source.setAttribute('aria-invalid', String(invalid));
    target.setAttribute('aria-invalid', 'false');
    let result = '';
    if (activeRate && value !== null) {
      result = isCoins ? toYuan(value, activeRate) : toCoins(value, activeRate);
    }
    target.value = result;
    target.closest('label').classList.toggle('converted', Boolean(result));
    source.closest('label').classList.remove('converted');
    // 固定当时的两项基准和换算金额，不随下一次改价重算。
    current = result ? {
      ...rateText(activeRate),
      coins: isCoins ? formatRatio(value, coinScale, 4) : result,
      yuan: isCoins ? result : formatRatio(value, yuanScale, 6, 2)
    } : null;
    const saved = matchesLatest();
    add.disabled = !current || saved;
    add.classList.toggle('saved', saved);
    add.querySelector('span').textContent = saved ? '已加入比价' : '加入比价';
    for (const field of [coins, yuan]) {
      field.style.fontSize = field.value.length > 13 ? '16px' : field.value.length > 10 ? '18px' : '';
    }
    get('custom-result').textContent = result ? '约合 ' + result + ' ' + unit : '';
  }

  function matchesLatest() {
    const first = records[0];
    return Boolean(first && current && first.coins === current.coins &&
      first.yuan === current.yuan && first.base === current.base && first.price === current.price);
  }

  function renderRecords() {
    const fragment = document.createDocumentFragment();
    const template = get('compare-row');
    for (const [index, record] of records.entries()) {
      const row = template.content.firstElementChild.cloneNode(true);
      [record.coins, record.yuan].forEach((number, i) => {
        row.cells[i].textContent = number;
        row.cells[i].classList.toggle('long', number.length > 8);
      });
      row.cells[2].textContent = record.base + 'W = ' + record.price + ' 元';
      const remove = row.querySelector('.remove-record');
      remove.setAttribute('aria-label', '删除第 ' + (index + 1) + ' 条记录，' + record.coins + 'W，' + record.yuan + ' 元');
      remove.onclick = () => {
        beforeRemoval = records;
        commitRecords(records.filter((_, i) => i !== index), '已删除一条记录');
        const next = list.rows[Math.min(index, records.length - 1)];
        (next ? next.querySelector('button') : undo).focus({preventScroll: true});
      };
      fragment.append(row);
    }
    list.replaceChildren(fragment);
    get('compare-count').textContent = records.length + ' 条';
    get('compare-scroll').hidden = !records.length;
    get('compare-empty').hidden = !!records.length;
    get('compare-empty').textContent = beforeRemoval
      ? '记录已移除，当前售价和换算金额不变。'
      : '点击「加入比价」，保留每笔结果和当时的比例。';
    clear.disabled = !records.length;
    undo.hidden = !beforeRemoval;
    renderCustom();
  }

  function restoreRecords() {
    try {
      const saved = JSON.parse(localStorage.getItem(compareKey) || '[]');
      if (!Array.isArray(saved)) return;
      // 兼容旧记录。旧版本的基准数量固定为 3000W。
      records = saved.map(entry => ({ base: '3000', ...entry })).filter(entry =>
        readRate(entry.base, entry.price) && ['coins', 'yuan'].every(key =>
          typeof entry[key] === 'string' && /^\d{1,26}(?:\.\d{1,20})?$/.test(entry[key])));
      beforeRemoval = null;
      get('compare-warning').hidden = true;
    } catch {
      // 存储被禁用时，保留当前页面内的记录。
    }
    renderRecords();
  }

  function commitRecords(next, message) {
    records = next;
    const warning = get('compare-warning');
    try {
      if (records.length) localStorage.setItem(compareKey, JSON.stringify(records));
      else localStorage.removeItem(compareKey);
      warning.hidden = true;
    } catch {
      warning.textContent = '当前浏览器无法保存更改，本次操作仅在此页面有效。';
      warning.hidden = false;
    }
    renderRecords();
    get('compare-status').textContent = message + '，共 ' + records.length + ' 条。';
  }

  add.onclick = () => {
    if (!current || matchesLatest()) return;
    beforeRemoval = null;
    commitRecords([current, ...records], '已加入比价');
    get('compare-scroll').scrollTop = 0;
    // 视口较矮时，让刚加入的结果和上一条一起出现在屏幕里。
    const lastVisible = list.rows[1] || list.rows[0];
    lastVisible.scrollIntoView({block: 'nearest'});
  };
  clear.onclick = () => {
    if (!records.length) return;
    beforeRemoval = records;
    commitRecords([], '已清空比价记录，可以撤销');
    undo.focus({preventScroll: true});
  };
  undo.onclick = () => {
    if (!beforeRemoval) return;
    const restored = beforeRemoval;
    beforeRemoval = null;
    commitRecords(restored, '已恢复比价记录');
    clear.focus({preventScroll: true});
  };
  window.addEventListener('storage', event => {
    if (event.key === compareKey || event.key === null) restoreRecords();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) restoreRecords();
  });

  // 数字键盘可以只填数字，粘贴或键入带单位的完整金额时去掉单位。
  function stripUnit(field) {
    const text = field.value.trim().normalize('NFKC').replace('。', '.');
    const isCoins = field === base || field === coins;
    const match = isCoins
      ? text.match(/^(\d+\.?\d*|\.\d+)\s*(?:w|万)(?:\s*梦幻币)?$/i)
      : text.match(/^¥?\s*(\d+\.?\d*|\.\d+)\s*元?$/);
    if (match && field.value !== match[1]) field.value = match[1];
  }

  const badge = document.createElement('small');
  badge.textContent = '基准';
  function showRate() {
    const draft = readRate(base.value, price.value);
    const money = parseAmount(price.value, 6, 6);
    const baseValid = parseAmount(base.value, 4, 9) > 0n;
    const ready = activeRate !== null;
    base.setAttribute('aria-invalid', String(!baseValid));
    price.setAttribute('aria-invalid', String(!(money > 0n)));
    base.style.fontSize = base.value.length > 9 ? '16px' : '';
    price.style.fontSize = price.value.length > 7 ? '16px' : '';
    get('price-error').hidden = Boolean(draft);
    get('price-error').textContent = draft ? '' : !baseValid
      ? '梦幻币数量须大于 0，整数最多 9 位，小数最多 4 位。'
      : '人民币金额须大于 0，整数和小数各最多 6 位。';
    get('quote').hidden = !draft;
    get('per-yuan').textContent = draft ? toCoins(yuanScale, draft) : '';
    get('minus').disabled = !money || money <= yuanScale;
    get('plus').disabled = !money || money + yuanScale >= 1000000n * yuanScale;
    confirm.disabled = !draft || ready;
    confirm.classList.toggle('confirmed', ready);
    confirm.textContent = ready ? '✓ 已确认比例' : '确认比例';
    coins.disabled = yuan.disabled = !ready;
    get('custom-hint').textContent = ready
      ? '填梦幻币或人民币，另一栏会自动换算。'
      : '请先确认上方比例，再输入任意一项。';
    get('copy').disabled = !ready;
    get('copy-label').textContent = '复制价格表';
    badge.remove();
    for (const row of rows) {
      const w = BigInt(row.dataset.w);
      const isBase = Boolean(draft && draft.coins === w * coinScale);
      row.classList.toggle('is-base', isBase);
      if (isBase) row.cells[0].append(badge);
      row.cells[1].textContent = draft ? formatTier(w, draft) : '—';
    }
    renderCustom();
  }

  function editRate() {
    activeRate = null;
    get('rate-warning').hidden = true;
    showRate();
  }

  function applyRate() {
    const draft = readRate(base.value, price.value);
    if (!draft) return;
    activeRate = draft;
    const pair = rateText(draft);
    base.value = pair.base;
    price.value = pair.price;
    get('rate-warning').hidden = saveRate(draft);
    showRate();
  }

  function step(delta) {
    const money = parseAmount(price.value, 6, 6);
    if (!money) return;
    price.value = formatRatio(money + delta * yuanScale, yuanScale, 6);
    editRate();
  }

  confirm.onclick = applyRate;
  get('minus').onclick = () => step(-1n);
  get('plus').onclick = () => step(1n);
  get('reset').onclick = () => {
    base.value = base.defaultValue;
    price.value = price.defaultValue;
    coins.value = yuan.value = '';
    source = coins;
    applyRate();
  };
  for (const field of [base, price, coins, yuan]) {
    const isBase = field === base || field === price;
    function onEdit() {
      stripUnit(field);
      if (isBase) editRate();
      else { source = field; renderCustom(); }
    }
    field.oninput = event => { if (!event.isComposing) onEdit(); };
    field.oncompositionend = onEdit;
    field.addEventListener('focus', () => field.select());
    field.onkeydown = event => {
      if (event.key !== 'Enter' || event.isComposing) return;
      event.preventDefault();
      if (field === base) { price.focus(); return; }
      if (field === price) confirm.click();
      else add.click();
      field.blur();
    };
  }

  get('copy').onclick = async () => {
    if (!activeRate) return;
    const text = rows.map(row => row.dataset.w + 'W = ' + row.cells[1].textContent + ' 元').join('\n');
    try {
      await navigator.clipboard.writeText(text);
      clearTimeout(noticeTimer);
      get('copy-label').textContent = '已复制';
      noticeTimer = setTimeout(() => get('copy-label').textContent = '复制价格表', 1800);
    } catch {
      const manual = get('manual');
      manual.value = text;
      if (!get('copy-dialog').showModal) return window.prompt('请复制价格表', text);
      get('copy-dialog').showModal();
      manual.select();
    }
  };

  if (activeRate) {
    const saved = rateText(activeRate);
    base.value = saved.base;
    price.value = saved.price;
  }
  showRate();
  restoreRecords();
  get('preview').hidden = true;
})();

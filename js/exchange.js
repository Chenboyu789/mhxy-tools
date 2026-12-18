'use strict';

(() => {
  const { baseW, parseAmount, formatRatio, formatTier, readPrice, loadPrice, savePrice } = window.MHXY;
  const get = id => document.getElementById(id);
  const price = get('price'), coins = get('coins'), yuan = get('yuan');
  const rows = [...document.querySelectorAll('tr[data-w]')];
  const add = get('add-compare'), clear = get('clear-compare'), undo = get('undo-compare');
  const compareKey = 'mhxy-tools:comparisons-v1';
  const list = get('compare-list');
  let records = [];
  let beforeRemoval = null;
  let current = null;
  let source = coins;
  let cents;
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
    if (cents !== null && value !== null) {
      if (isCoins) {
        const numerator = value * cents;
        const denominator = baseW * 10000n * 100n;
        const precision = value <= 10000n || numerator < denominator / 100n ? 6 : 2;
        result = formatRatio(numerator, denominator, precision, 2);
      } else {
        result = formatRatio(value * baseW, cents * 10000n, 4);
      }
    }
    target.value = result;
    // 保存显示值及当时的基准，之后的改价不能影响已保存的记录。
    current = result ? {
      coins: isCoins ? formatRatio(value, 10000n, 4) : result,
      yuan: isCoins ? result : formatRatio(value, 1000000n, 6, 2),
      price: formatRatio(cents, 100n, 2, 2)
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
      first.yuan === current.yuan && first.price === current.price);
  }

  function renderRecords() {
    const fragment = document.createDocumentFragment();
    const template = get('compare-row');
    for (const [index, record] of records.entries()) {
      const row = template.content.firstElementChild.cloneNode(true);
      [record.coins, record.yuan, record.price].forEach((number, i) => {
        row.cells[i].textContent = number;
        row.cells[i].classList.toggle('long', number.length > 8);
      });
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
    list.closest('table').classList.toggle('wide-values', records.some(entry =>
      entry.coins.length > 10 || entry.yuan.length > 10));
    get('compare-count').textContent = records.length + ' 条';
    get('compare-scroll').hidden = !records.length;
    get('compare-empty').hidden = !!records.length;
    get('compare-empty').textContent = beforeRemoval
      ? '记录已移除，当前售价和换算金额不变。'
      : '点击「加入比价」，保留每笔换算结果和当时的售价。';
    clear.disabled = !records.length;
    undo.hidden = !beforeRemoval;
    renderCustom();
  }

  function restoreRecords() {
    try {
      const saved = JSON.parse(localStorage.getItem(compareKey) || '[]');
      if (!Array.isArray(saved)) return;
      records = saved.filter(entry => entry && ['coins', 'yuan', 'price'].every(key =>
        typeof entry[key] === 'string' && /^\d{1,15}(?:\.\d{1,6})?$/.test(entry[key])));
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

  function update(remember = true) {
    cents = readPrice(price.value);
    const valid = cents !== null;
    price.style.width = price.value ? (price.value.trim().length + 0.45) + 'ch' : '6ch';
    price.style.fontSize = price.value.length > 7 ? '20px' : price.value.length > 5 ? '25px' : '';
    price.setAttribute('aria-invalid', String(!valid));
    get('price-error').hidden = valid;
    get('price-error').textContent = valid ? '' : price.value.trim()
      ? '请输入 0.01 至 999999.99 元，最多两位小数。' : '请输入 3000W 的售价。';
    get('quote').hidden = !valid;
    get('per-yuan').textContent = valid ? formatRatio(baseW * 100n, cents, 4) : '';
    get('minus').disabled = !valid || cents <= 100n;
    get('plus').disabled = !valid || cents + 100n > 99999999n;
    get('copy').disabled = !valid;
    get('copy-label').textContent = '复制价格表';
    for (const row of rows) {
      const w = BigInt(row.dataset.w);
      row.cells[1].textContent = valid ? formatTier(w, cents) : '—';
    }
    renderCustom();
    if (remember && valid) savePrice(cents);
  }
  function step(delta) {
    if (cents === null) return;
    price.value = formatRatio(cents + delta, 100n, 2);
    update();
  }
  get('minus').onclick = () => step(-100n);
  get('plus').onclick = () => step(100n);
  get('reset').onclick = () => {
    price.value = price.defaultValue;
    coins.value = coins.defaultValue;
    source = coins;
    update();
  };
  price.oninput = () => update();
  for (const field of [coins, yuan]) {
    field.oninput = () => { source = field; renderCustom(); };
  }
  for (const field of [price, coins, yuan]) {
    field.addEventListener('focus', () => field.select());
    field.onkeydown = event => {
      if (event.key !== 'Enter' || event.isComposing) return;
      if (field !== price) add.click();
      field.blur();
    };
  }
  document.querySelector('.entry').onclick = event => {
    if (event.target !== price) price.focus();
  };
  get('copy').onclick = async () => {
    if (cents === null) return;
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

  price.value = loadPrice();
  update(false);
  restoreRecords();
  get('preview').hidden = true;
})();

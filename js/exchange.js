'use strict';

(() => {
  const { baseW, parseAmount, formatRatio, formatTier, readPrice, loadPrice, savePrice } = window.MHXY;
  const get = id => document.getElementById(id);
  const price = get('price'), coins = get('coins'), yuan = get('yuan');
  const rows = [...document.querySelectorAll('tr[data-w]')];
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
    for (const field of [coins, yuan]) {
      field.style.fontSize = field.value.length > 13 ? '16px' : field.value.length > 10 ? '18px' : '';
    }
    get('custom-result').textContent = result ? '约合 ' + result + ' ' + unit : '';
  }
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
    field.onkeydown = event => { if (event.key === 'Enter') field.blur(); };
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
  get('preview').hidden = true;
})();

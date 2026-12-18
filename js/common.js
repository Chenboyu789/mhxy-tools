'use strict';

(() => {
  const storageKey = 'mhxy-tools:price-v1';
  const baseW = 3000n;

  // 把人民币转为分，梦幻币转为个。最后一步才做四舍五入。
  function parseAmount(text, places, digits) {
    const s = text.trim().normalize('NFKC').replace('。','.');
    if (!/^(?:\d+\.?\d*|\.\d+)$/.test(s)) return null;
    const [whole, fraction = ''] = s.split('.');
    if (whole.length > digits || fraction.length > places) return null;
    return BigInt(whole + fraction.padEnd(places, '0'));
  }
  function formatRatio(n, d, places, minimum = 0) {
    const scaled = (n * 10n ** BigInt(places) + d / 2n) / d;
    const str = String(scaled).padStart(places + 1, '0');
    const part = str.slice(-places).replace(/0+$/, '').padEnd(minimum, '0');
    return str.slice(0, -places) + (part ? '.' + part : '');
  }
  function readPrice(value) {
    const amount = parseAmount(value, 2, 6);
    return amount > 0n ? amount : null;
  }
  // 1W 单价保留更多小数，其他档位四舍五入到分。
  function formatTier(w, cents) {
    return formatRatio(w * cents, baseW * 100n, w === 1n ? 6 : 2, 2);
  }

  function loadPrice() {
    try {
      const saved = localStorage.getItem(storageKey);
      const cents = saved && readPrice(saved);
      if (cents) return formatRatio(cents, 100n, 2);
    } catch {}
    return '210';
  }
  function savePrice(cents) {
    try { localStorage.setItem(storageKey, formatRatio(cents, 100n, 2)); } catch {}
  }

  window.MHXY = {
    baseW, storageKey, parseAmount, formatRatio, formatTier, readPrice, loadPrice, savePrice
  };
})();

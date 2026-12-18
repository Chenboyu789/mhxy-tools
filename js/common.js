'use strict';

(() => {
  const storageKey = 'mhxy-tools:rate-v2';
  const oldPriceKey = 'mhxy-tools:price-v1';
  const coinScale = 10000n;    // 1W = 10000 个梦幻币
  const yuanScale = 1000000n;  // 支持按 1W 报价时的小数单价

  function parseAmount(text, places, digits) {
    if (typeof text !== 'string') return null;
    const s = text.trim().normalize('NFKC').replace('。', '.');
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

  // 始终按原始数量与金额换算，只在显示结果时四舍五入。
  function toYuan(coins, rate) {
    const n = coins * rate.yuan;
    const d = rate.coins * yuanScale;
    const precision = coins === rate.coins || coins <= coinScale || n * 100n < d ? 6 : 2;
    return formatRatio(n, d, n > 0n && n * yuanScale < d ? 20 : precision, 2);
  }

  function toCoins(yuan, rate) {
    const n = yuan * rate.coins;
    const d = rate.yuan * coinScale;
    return formatRatio(n, d, n > 0n && n * coinScale < d ? 16 : 4);
  }

  function formatTier(w, rate) {
    return toYuan(w * coinScale, rate);
  }

  function readRate(base, price) {
    const coins = parseAmount(base, 4, 9);
    const yuan = parseAmount(price, 6, 6);
    return coins > 0n && yuan > 0n ? { coins, yuan } : null;
  }

  function rateText(rate) {
    return {
      base: formatRatio(rate.coins, coinScale, 4),
      price: formatRatio(rate.yuan, yuanScale, 6)
    };
  }

  function loadRate() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
      const confirmed = saved && readRate(saved.base, saved.price);
      if (confirmed) return confirmed;
    } catch {}
    // 旧版本只允许修改 3000W 对应的人民币售价。
    try { return readRate('3000', localStorage.getItem(oldPriceKey)); }
    catch { return null; }
  }

  function saveRate(rate) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(rateText(rate)));
      return true;
    } catch { return false; }
  }

  window.MHXY = {
    storageKey, coinScale, yuanScale, parseAmount, formatRatio, formatTier,
    readRate, rateText, loadRate, saveRate, toYuan, toCoins
  };
})();

'use strict';

(() => {
  const { formatTier, readRate, loadRate, storageKey } = window.MHXY;

  // 用户用浏览器的“后退”返回首页，或在其他标签页改价时也刷新预览。
  function refreshPrices() {
    const rate = loadRate() || readRate('3000', '210');
    for (const node of document.querySelectorAll('.rates [data-w]')) {
      node.textContent = formatTier(BigInt(node.dataset.w), rate);
    }
  }
  refreshPrices();
  window.addEventListener('pageshow', refreshPrices);
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) refreshPrices();
  });

  const dialog = document.getElementById('phone');
  if (!dialog.showModal) return;
  const qr = document.getElementById('qr-link');
  qr.setAttribute('aria-haspopup', 'dialog');
  qr.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    dialog.showModal();
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    const {clientX: x, clientY: y} = event;
    if (x < box.left || x > box.right || y < box.top || y > box.bottom) dialog.close();
  });
})();

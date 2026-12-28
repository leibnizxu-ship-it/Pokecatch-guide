/* 挂机守护 · 页面侧心跳：定时把「我还活着」发给后台；后台发现游戏页报错或心跳失联就自动重载。
 * 只读自己的存活状态，不读取、不改动游戏存档；没有扩展环境时直接空转。 */
(function (root) {
  'use strict';
  if (!root.chrome || !root.chrome.runtime || !root.chrome.runtime.sendMessage) return;

  const HEARTBEAT_MS = 15000;
  let timer = 0;

  function beat() {
    try {
      root.chrome.runtime.sendMessage({ type: 'pcc-watchdog', at: Date.now() }, () => {
        void root.chrome.runtime.lastError;
      });
    } catch (e) { /* 后台未就绪，忽略 */ }
  }

  function arm() {
    if (timer) root.clearInterval(timer);
    timer = root.setInterval(beat, HEARTBEAT_MS);
  }

  arm();
  beat();
  // 从后台切回前台、网络恢复时立刻补一次，避免被误判成失联
  root.document && root.document.addEventListener('visibilitychange', () => {
    if (!root.document.hidden) beat();
  });
  root.addEventListener('online', beat);
})(typeof globalThis !== 'undefined' ? globalThis : this);

/* 挂机守护 · 页面侧心跳：定时把「我还活着」发给后台；后台发现游戏页报错或心跳失联就自动重载。
 * 只读自己的存活状态，不读取、不改动游戏存档；没有扩展环境时直接空转。 */
(function (root) {
  'use strict';
  if (!root.chrome || !root.chrome.runtime || !root.chrome.runtime.sendMessage) return;

  const HEARTBEAT_MS = 15000;
  const hadRuntimeId = !!root.chrome.runtime.id;
  let timer;

  function stop() {
    root.clearInterval(timer);
    root.document?.removeEventListener?.('visibilitychange', onVisibilityChange);
    root.removeEventListener?.('online', beat);
  }

  function beat() {
    try {
      const runtime = root.chrome?.runtime;
      if (!runtime || (hadRuntimeId && !runtime.id)) return stop();
      runtime.sendMessage({ type: 'pcc-watchdog', at: Date.now() }, () => {
        if (runtime.lastError?.message?.includes('Extension context invalidated')) stop();
      });
    } catch (e) {
      if (String(e).includes('Extension context invalidated')) stop();
    }
  }

  function onVisibilityChange() {
    if (!root.document.hidden) beat();
  }

  // 从后台切回前台、网络恢复时立刻补一次，避免被误判成失联
  root.document?.addEventListener('visibilitychange', onVisibilityChange);
  root.addEventListener('online', beat);
  timer = root.setInterval(beat, HEARTBEAT_MS);
  beat();
})(typeof globalThis !== 'undefined' ? globalThis : this);

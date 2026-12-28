// The viewer and its panel share an origin. Standalone viewers only follow the tab.
window.pcgViewerPoll = function (fn, ms) {
  let panel, timer = null;
  try {
    if (parent !== window && parent.__PCC_PERF__) panel = parent;
  } catch (_) { /* Embedded by a different origin. */ }
  function sync(event) {
    if (document.hidden || (panel && !panel.__PCC_PERF__.isPanelVisible())) {
      clearInterval(timer);
      timer = null;
    } else if (timer === null) {
      timer = setInterval(fn, panel ? panel.__PCC_PERF__.scaleDelay(ms) : ms);
      if (event) fn();
    }
  }
  function stop() {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', sync);
    panel?.removeEventListener('pcc-panel-visibility', sync);
    window.removeEventListener('pagehide', leave);
  }
  function leave(event) { if (!event.persisted) stop(); }
  document.addEventListener('visibilitychange', sync);
  panel?.addEventListener('pcc-panel-visibility', sync);
  window.addEventListener('pagehide', leave);
  sync();
  return stop;
};

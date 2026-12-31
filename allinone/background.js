/* PokeCatch小助手 —— 后台：
 *  ① 把页面里的提醒转成系统通知（设置里开启后才会用到）；
 *  ② 挂机守护：游戏页崩溃（Aw, snap）或心跳失联时自动重载，反复崩溃则停止并提醒。
 * 守护只操作标签页本身，不读取、不改动游戏存档。 */
'use strict';
let seq = 0;

/* ---------- 挂机守护 ---------- */
const HOST_ORIGINS = [
  'https://pokecatch-online.app',
  'https://pokecatch-online.netlify.app',
  'https://pokecatch-online.pages.dev',
];
const HOST_PATTERNS = [
  'https://pokecatch-online.app/*',
  'https://*.pokecatch-online.app/*',
  'https://pokecatch-online.netlify.app/*',
  'https://*.pokecatch-online.netlify.app/*',
  'https://pokecatch-online.pages.dev/*',
  'https://*.pokecatch-online.pages.dev/*',
];
function isAllowedGameOrigin(origin) {
  if (!origin || typeof origin !== 'string') return false;
  if (HOST_ORIGINS.includes(origin)) return true;
  return /^https:\/\/(?:[a-z0-9-]+\.)*pokecatch-online\.(?:app|netlify\.app|pages\.dev)$/i.test(origin);
}
const STALE_MS = 180000;        // 心跳超过 3 分钟没回来，认为页面已死
const ALARM_PERIOD_MIN = 0.5;   // 每 30 秒查一次
const RELOAD_WINDOW_MS = 10 * 60000;
const RELOAD_MAX = 3;

const beat = new Map();       // tabId -> 最近一次心跳时间
const seen = new Map();       // tabId -> 第一次见到这个标签页的时间（SW 重启后兜底基线）
const reloads = new Map();    // tabId -> 最近重载时间戳列表
const stopped = new Set();    // 反复崩溃、已停止自动重载的 tabId

async function watchdogEnabled() {
  try {
    const got = await chrome.storage.local.get('settings');
    const st = got && got.settings;
    return !(st && st.watchdog && st.watchdog.on === false);
  } catch (e) { return true; }
}

function recentReloads(id) {
  const arr = (reloads.get(id) || []).filter((t) => Date.now() - t < RELOAD_WINDOW_MS);
  reloads.set(id, arr);
  return arr;
}

async function check() {
  if (!(await watchdogEnabled())) return;
  let tabs = [];
  try { tabs = await chrome.tabs.query({ url: HOST_PATTERNS }); } catch (e) { return; }
  const now = Date.now();
  for (const tab of tabs) {
    const id = tab.id;
    if (id == null) continue;
    // 浏览器已把标签页从内存里卸载 / 冻结：等它被打开时自己重载，这里不动
    if (tab.discarded || tab.frozen || tab.status === 'unloaded') { beat.delete(id); seen.delete(id); continue; }
    const errPage = /^chrome-error:\/\//.test(tab.url || '');
    const last = beat.get(id);
    let stale = false;
    if (last != null) stale = now - last > STALE_MS;
    else {
      // SW 重启后心跳表丢了：先记一个基线，超过阈值仍没有心跳再判定失联，避免刚启动就误刷
      if (seen.has(id)) stale = now - seen.get(id) > STALE_MS;
      else seen.set(id, now);
    }
    if (!errPage && !stale) continue;

    const arr = recentReloads(id);
    if (arr.length >= RELOAD_MAX || stopped.has(id)) {
      if (!stopped.has(id)) {
        stopped.add(id);
        notify('游戏页反复崩溃', '已停止自动重载，请手动打开检查。');
      }
      continue;
    }
    arr.push(now);
    reloads.set(id, arr);
    beat.delete(id); seen.delete(id);
    try { await chrome.tabs.reload(id, { bypassCache: false }); } catch (e) { /* 标签页已关 */ }
  }
}

/* 心跳上报 */
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg && msg.type === 'pcc-watchdog' && sender.tab && sender.tab.id != null) {
    beat.set(sender.tab.id, Date.now());
    seen.delete(sender.tab.id);
    reply(true);
    return;
  }
  if (!msg || msg.type !== 'pcc-notify') return;
  const tab = sender.tab ? sender.tab.id : -1;
  const win = sender.tab ? sender.tab.windowId : -1;
  // 把 tabId / windowId 和递增序号编进通知 ID：SW 休眠重启不丢跳转目标，同毫秒多条通知也不碰撞
  const id = 'pcc:' + tab + ':' + win + ':' + Date.now() + ':' + (++seq);
  chrome.notifications.create(id, {
    type: 'basic',
    iconUrl: chrome.runtime.getURL('icons/icon128.png'),
    title: String(msg.title || 'PokeCatch传说精英'),
    message: String(msg.message || ''),
    priority: 2,
  }, () => { void chrome.runtime.lastError; });
  reply(true);
});

/* 点通知回到游戏所在的标签页 */
chrome.notifications.onClicked.addListener((id) => {
  chrome.notifications.clear(id, () => { void chrome.runtime.lastError; });
  const m = /^pcc:(\d+):(\d+):/.exec(id || '');
  if (!m) return;
  const tab = +m[1], win = +m[2];
  try {
    chrome.tabs.update(tab, { active: true }, () => { void chrome.runtime.lastError; });
    chrome.windows.update(win, { focused: true }, () => { void chrome.runtime.lastError; });
  } catch (e) { /* 标签页已经关了 */ }
});

function notify(title, message) {
  try {
    chrome.notifications.create('pcc-watchdog:' + Date.now(), {
      type: 'basic',
      iconUrl: chrome.runtime.getURL('icons/icon128.png'),
      title: String(title),
      message: String(message),
      priority: 2,
    }, () => { void chrome.runtime.lastError; });
  } catch (e) { /* 通知不可用 */ }
}

/* 定时巡检；SW 被唤醒、扩展安装 / 浏览器启动时也各查一次 */
if (chrome.alarms) {
  chrome.alarms.create('pcc-watchdog', { periodInMinutes: ALARM_PERIOD_MIN });
  chrome.alarms.onAlarm.addListener((a) => { if (a.name === 'pcc-watchdog') check(); });
}
if (chrome.runtime.onStartup) chrome.runtime.onStartup.addListener(() => { check(); });
if (chrome.runtime.onInstalled) chrome.runtime.onInstalled.addListener(() => { check(); });
// 标签页导航到报错页时立刻补判一次
if (chrome.tabs && chrome.tabs.onUpdated) {
  chrome.tabs.onUpdated.addListener((id, info) => {
    if (info.url && /^chrome-error:\/\//.test(info.url)) check();
  });
}
if (chrome.tabs && chrome.tabs.onRemoved) {
  chrome.tabs.onRemoved.addListener((id) => {
    beat.delete(id); seen.delete(id); reloads.delete(id); stopped.delete(id);
  });
}

/* 续跑标识只属于发起任务的标签页，在扩展内存会话结束时失效。 */
const sessionStore=chrome.storage.session;
const tabKey=id=>'pc-helper.tab.'+id;
const tabSerial=new Map();
function withTab(id,fn){
  const task=(tabSerial.get(id)||Promise.resolve()).catch(()=>{}).then(fn);
  tabSerial.set(id,task);
  const release=()=>{if(tabSerial.get(id)===task)tabSerial.delete(id);};
  task.then(release,release);
  return task;
}
async function tabState(message,tab){
  if(!sessionStore||!Number.isInteger(tab?.id))return null;
  const url=new URL(tab.url||'about:blank');
  if(!isAllowedGameOrigin(url.origin))return null;
  const id=tab.id,k=tabKey(id);
  return withTab(id,async()=>{
    const last=(await sessionStore.get(k))[k];
    const item=last?.site===url.origin?last:{site:url.origin,token:crypto.randomUUID()};
    if(message.op==='hold'){
      if(message.on&&!item.held){
        const current=await chrome.tabs.get(id);
        item.was=current.autoDiscardable!==false;
        if(item.was)await chrome.tabs.update(id,{autoDiscardable:false});
        item.held=true;
      }else if(!message.on&&item.held){
        if(item.was)await chrome.tabs.update(id,{autoDiscardable:true});
        item.held=false;
      }
    }
    await sessionStore.set({[k]:item});
    return {token:item.token,held:!!item.held,tab:id};
  });
}
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  if(message?.type!=='pcc-session46'||sender.id!==chrome.runtime.id||sender.frameId!==0)return;
  tabState(message,sender.tab).then(reply,()=>reply(null));
  return true;
});
if(chrome.tabs?.onRemoved)chrome.tabs.onRemoved.addListener(id=>{
  // Queue removal after any outstanding identify/hold write so it cannot resurrect a closed tab.
  if(sessionStore)withTab(id,()=>sessionStore.remove(tabKey(id))).catch(()=>{});
});
if(chrome.tabs?.onUpdated&&sessionStore)chrome.tabs.onUpdated.addListener((id,change)=>{
  if(!change.url||/^chrome-error:/.test(change.url))return;
  let site;
  try{site=new URL(change.url).origin;}catch{return;}
  withTab(id,async()=>{
    const k=tabKey(id),entry=(await sessionStore.get(k))[k];
    if(!entry||entry.site===site)return;
    if(entry.held&&entry.was)await chrome.tabs.update(id,{autoDiscardable:true}).catch(()=>{});
    await sessionStore.remove(k);
  }).catch(()=>{});
});

/* ---------- 游戏脚本后台拉取兜底（绕过页面侧网络/CORS 受阻） ---------- */
const GAME_SCRIPT_PATH_RE = /^\/(?:boot|bundle\/(?:app|lang-zh-Hans)\.[0-9a-f]+)\.js$/;
function parseAllowedGameScriptUrl(raw) {
  if (typeof raw !== 'string' || !raw) return null;
  let u;
  try { u = new URL(raw); } catch (_) { return null; }
  if (u.protocol !== 'https:' || u.port || u.username || u.password) return null;
  if (!isAllowedGameOrigin(u.origin)) return null;
  if (!GAME_SCRIPT_PATH_RE.test(u.pathname)) return null;
  return u;
}
async function fetchGameScript(msg, sender) {
  if (chrome.runtime?.id && sender?.id !== chrome.runtime.id) {
    return { ok: false, error: '非法来源' };
  }
  let senderAllowed = false;
  try {
    const site = new URL(sender.tab.url).origin;
    senderAllowed = isAllowedGameOrigin(site) && (sender.frameId == null || sender.frameId === 0) &&
      (sender.origin == null || sender.origin === site) && (sender.url == null || new URL(sender.url).origin === site);
  } catch (_) {
    senderAllowed = false;
  }
  if (!senderAllowed) return { ok: false, error: '非法来源标签页' };

  const u = parseAllowedGameScriptUrl(msg.url);
  if (!u) return { ok: false, error: '游戏脚本地址无效' };

  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const opts = {
    credentials: 'omit',
    cache: msg.noStore ? 'no-store' : 'force-cache',
  };
  if (ctrl) opts.signal = ctrl.signal;
  const timer = ctrl && typeof setTimeout === 'function' ? setTimeout(() => ctrl.abort(), 20000) : 0;
  try {
    const res = await fetch(u.href, opts);
    if (res.url && parseAllowedGameScriptUrl(res.url)?.pathname !== u.pathname) {
      return { ok: false, error: '游戏脚本重定向无效' };
    }
    if (!res.ok) return { ok: false, error: 'HTTP ' + res.status };
    const body = await res.text();
    const ct = (res.headers && (typeof res.headers.get === 'function'
      ? res.headers.get('content-type')
      : (res.headers['content-type'] || res.headers['Content-Type']))) || '';
    if (/text\/html/i.test(ct) || /^\s*<(!doctype|html)/i.test(body)) {
      return { ok: false, error: '下载到的不是游戏脚本（返回了网页）' };
    }
    return { ok: true, body };
  } catch (e) {
    if (e && e.name === 'AbortError') return { ok: false, error: '下载超时' };
    return { ok: false, error: String(e?.message || e) };
  } finally {
    if (timer && typeof clearTimeout === 'function') clearTimeout(timer);
  }
}
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!msg || msg.type !== 'pcc-fetch-game') return;
  fetchGameScript(msg, sender).then(reply, (e) => reply({ ok: false, error: String(e?.message || e) }));
  return true;
});

/* 统一扩展后台：侧边栏伴侣 + 全模式自动配队求解器 + 防清档备份 + 好友助战同步 + 分钟级天气/窗口巡检 */
importScripts('companion/engine/model-data.js', 'companion/engine/sim-engine.js', 'companion/engine/guide-models.js', 'companion/engine/raid-model.js', 'src/mega-dex-addon/overlay-v06292.js', 'src/mega-dex-addon/planner.js', 'src/mega-dex-addon/watcher.js', 'companion/bg-team-solver.js', 'companion/bg-companion.js');

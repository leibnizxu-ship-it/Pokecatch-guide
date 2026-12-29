import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'allinone');
const entry = 'pokecatch-allinone.user.js';
const base = 'https://leibnizxu-ship-it.github.io/Pokecatch-guide/';
const {values} = parseArgs({options: {
  source:{type:'string'}, version:{type:'string'}, bump:{type:'string'}
}});
const source = fs.realpathSync(values.source ?? (process.env.PCC_ALLINONE_SOURCE || output));
console.log('AllInOne source: ' + source);
const text = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const manifest = JSON.parse(text(path.join(source, 'manifest.json')));
const original = manifest.version;
const previous = path.join(root, entry);
const installed = fs.existsSync(previous) && text(previous).match(/^\/\/ @version\s+(\S+)/m)?.[1];

function releaseVersion() {
  const parts = ['major','minor','patch'];
  const index = parts.indexOf(values.bump);
  if (values.bump != null && (index < 0 || values.version != null)) {
    throw new Error('Use --version x.y.z OR --bump patch|minor|major');
  }
  const version = values.version ?? (installed && installed.localeCompare(original, 'en', {numeric:true}) > 0
    ? installed : original);
  if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) throw new Error('Expected --version x.y.z');
  if (index < 0) return version;
  return version.split('.').map((n,i) => i < index ? n : i === index ? BigInt(n) + 1n : 0).join('.');
}

const version = releaseVersion();
manifest.version = version;
if (manifest.version_name?.startsWith(original)) {
  manifest.version_name = version + manifest.version_name.slice(original.length);
}
const [main, ...idle] = manifest.content_scripts;
if (main.world !== 'MAIN' || main.run_at !== 'document_start' || idle.some(g => g.world === 'MAIN')) {
  throw new Error('Expected the first content script group to contain all document_start MAIN scripts');
}

function header(runtimeDigest) {
  const tags = [
    ['name', "Poke'Catch 全能助手 AllInOne"],
    ['namespace', 'https://github.com/leibnizxu-ship-it/Pokecatch-guide'],
    ['description', manifest.description], ['author', manifest.author], ['license', 'MIT'],
    ['version', version], ['updateURL', base + entry], ['downloadURL', base + entry],
    ['require', base + 'allinone/runtime-us.js?v=' + version + '&h=' + runtimeDigest.slice(0, 8)],
    ...main.matches.map(pattern => ['match',pattern]),
    ['run-at','document-start'], ['noframes',''],
    ...['GM_getValue','GM_setValue','GM_deleteValue','GM_listValues','GM_xmlhttpRequest',
      'GM_openInTab','GM_notification','GM_registerMenuCommand','unsafeWindow'].map(name => ['grant',name]),
    ['connect',new URL(base).hostname],
    ...main.matches.filter(p => !p.includes('*.')).map(p => ['connect',new URL(p).hostname])
  ];
  return ['// ==UserScript==', ...tags.map(([key,value]) => ('// @' + key.padEnd(13) + value).trimEnd()),
    '// ==/UserScript==', ''].join('\n');
}

const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'pcc-build-'));
const assets = path.join(stage, 'allinone');
const read = file => text(path.join(assets, file));
const write = (file,data) => fs.writeFileSync(path.join(assets,file),data);
const managed = ['background.js','manifest.json','src','icons','companion','sandbox',
  'THIRD_PARTY_NOTICES.md','使用说明.md'];

function makePanel() {
  const html = read('companion/sidepanel.html');
  const head = /<head>\s*<meta charset="UTF-8">/i;
  if (!head.test(Buffer.from(html).subarray(0, 1024).toString())) {
    throw new Error('Expected UTF-8 charset at the start of the sidepanel head');
  }
  const tag = '<script src="../gm-chrome-shim.js?v=' + version + '" data-manifest="' +
    encodeURIComponent(JSON.stringify(manifest)) + '"></script>';
  return html.replace(/(src|href)="([^"?:#]+\.(?:js|css|png))"/g, '$1="$2?v=' + version + '"')
    .replace(head, match => match + '\n  ' + tag);
}

function makeBundle() {
  // Package each module once. The worker still executes synchronous importScripts in source order.
  const queue = new Set([manifest.background.service_worker, ...idle.flatMap(g => g.js)]);
  const modules = [];
  for (const file of queue) {
    if (!/^[\w./-]+\.js$/.test(file) || file.startsWith('/') || file.includes('..')) throw new Error(file);
    let body = read(file);
    for (const [,imports] of body.matchAll(/^\s*importScripts\s*\(([^)]+)\)/gm)) {
      for (const [,name] of imports.matchAll(/['"]([^'"]+)['"]/g)) queue.add(name);
    }
    // The isolated window facade is not MessageEvent.source. Keep the original same-window checks.
    if (file === 'src/friends.js' || file === 'companion/content-sync.js') {
      body = body.replace(/ev\.source\s*!==\s*(window|root)\b/g, 'ev.source !== pageWindow');
    }
    modules.push(JSON.stringify(file) +
      ': function(window, self, globalThis, chrome, importScripts, document, pageWindow, PCC_DATA, PCC) {\n' + body + '\n}');
  }
  const rawMap = '{\n' + modules.join(',\n') + '\n}';
  const runtimeTag = createHash('sha256').update(rawMap).digest('hex').slice(0, 16);
  const code = [
    '(function(r){',
    'var m = ' + rawMap + ';',
    "if (r && typeof r === 'object') {",
    '  try { r.__PCC_US_RUNTIME__ = { version: ' + JSON.stringify(version) + ', tag: ' + JSON.stringify(runtimeTag) + ', modules: m }; } catch (_) {}',
    '}',
    'return m;',
    "})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : null)))",
    ''
  ].join('\n');
  return {code, runtimeTag};
}

function generate() {
  fs.mkdirSync(assets);
  for (const file of managed) fs.cpSync(path.join(source,file), path.join(assets,file), {recursive:true});
  fs.copyFileSync(path.join(output,'gm-chrome-shim.js'), path.join(assets,'gm-chrome-shim.js'));
  if (original !== version) write('manifest.json', JSON.stringify(manifest,null,2) + '\n');
  write('companion/sidepanel-us.html', makePanel());
  const files = ['engine-core.js','engine-world.js','engine-tasks.js','battle-port-adapter.js','training-custom-sim.js','engine.js'];
  const listed = [...read('sandbox/engine.html').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  if (listed.join() !== ['trip-time.js', ...files].join()) throw Error('Check sandbox script order');
  const sources = files.map(file => read('sandbox/' + file));
  // engine-core uses PCCTripTime. Keep the same prerequisite as the native sandbox.
  sources[0] = read('sandbox/trip-time.js') + '\n' + sources[0];
  const engine = JSON.stringify(sources) + '\n';
  write('engine-us.js', engine);
  const engineDigest = createHash('sha256').update(engine).digest('hex');
  const {code: bundle, runtimeTag} = makeBundle();
  write('runtime-us.js', bundle);
  const digest = createHash('sha256').update(bundle).digest('hex');
  const injection = main.js.map(file => 'try {\n' + read(file) +
    '\n} catch (error) { console.error("[PCC] ' + file + '", error); }').join('\n');
  const runMainDirect = 'function(window, self, globalThis, Object, Array, Function, JSON, Storage, addEventListener, removeEventListener, dispatchEvent) {\n' +
    injection + '\n}';
  const loader = text(path.join(root,'scripts/allinone-loader.js'));
  const notice = read('THIRD_PARTY_NOTICES.md');
  const userscript = [header(digest), '/*\n' + notice + '\n*/', "(() => {\n'use strict';",
    read('gm-chrome-shim.js'), loader, 'bootAllInOne(' + JSON.stringify(injection) + ', ' +
    JSON.stringify(manifest) + ', "' + digest + '", "' + engineDigest + '", "' + runtimeTag + '", ' +
    runMainDirect + ', ' + JSON.stringify(base + entry) + ');', '})();', ''].join('\n');
  fs.writeFileSync(path.join(stage,entry), userscript);
  for (const file of [path.join(stage,entry), ...['gm-chrome-shim.js','engine-us.js','runtime-us.js','background.js',
    'companion/bg-companion.js','companion/sidepanel.js', ...listed.map(f => 'sandbox/' + f), ...main.js].map(f => path.join(assets,f))]) {
    execFileSync(process.execPath, ['--check',file], {stdio:'inherit'});
  }
  // Validate everything before touching the previous release. Only mirror managed resource trees.
  const publish = source === fs.realpathSync(output)
    ? ['companion/sidepanel-us.html', ...(original !== version ? ['manifest.json'] : [])]
    : managed;
  for (const item of [...publish, 'engine-us.js', 'runtime-us.js']) {
    const target = path.join(output,item);
    const staged = path.join(assets,item);
    if (fs.statSync(staged).isDirectory() && fs.existsSync(target)) {
      for (const file of fs.readdirSync(target,{recursive:true,withFileTypes:true})) {
        const old = path.join(file.parentPath, file.name);
        if (file.isFile() && !fs.existsSync(path.join(staged,path.relative(target,old)))) fs.unlinkSync(old);
      }
    }
    fs.cpSync(staged,target,{recursive:true});
  }
  fs.copyFileSync(path.join(stage,entry), previous);
  for (const [file, expected] of [['engine-us.js',engineDigest], ['runtime-us.js',digest], ['../' + entry,createHash('sha256').update(userscript).digest('hex')]]) {
    const actual = createHash('sha256').update(fs.readFileSync(path.join(output,file))).digest('hex');
    if (actual !== expected) throw Error('SHA-256 mismatch: ' + file);
    console.log(file + ' SHA-256 ' + actual);
  }
  console.log('AllInOne ' + version + ' | ' + main.js.length + ' MAIN + ' +
    idle.flatMap(g => g.js).length + ' idle | ' + Buffer.byteLength(userscript) + ' bytes | node --check OK');
}

try { generate(); }
finally { fs.rmSync(stage,{recursive:true,force:true,maxRetries:5}); }

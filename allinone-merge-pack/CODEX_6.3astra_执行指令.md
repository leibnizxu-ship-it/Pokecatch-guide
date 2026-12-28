# Codex（6.3astra）一键执行总指令：PokeCatch AllInOne v2.0.0 × PokeCatch 工具箱 v6.16.10 融合开发

> **使用方法**：
> 1. **终端 CLI 一键启动（推荐）**：把本文件保存为 `CODEX_TASK.md` 放到包含 `PokeCatch-AllInOne-v2.0.0/` 与 `pokecatch-tools/` 的工作目录下，在本地终端执行：
>    ```bash
>    codex --model 6.3astra "$(cat CODEX_TASK.md)"
>    ```
>    （若你的本地 `codex` CLI 使用 `-m` 或交互模式，直接运行 `codex -m 6.3astra` 后将下方「给 Codex 的完整指令正文」整段粘贴发送即可。）

---

## 给 Codex（6.3astra）的完整指令正文（直接整段复制）

```markdown
# 任务目标
以当前目录中的 Chrome MV3 扩展 **PokeCatch AllInOne v2.0.0（内核 v1.38.4.68）** 为唯一基准底座，在 **100% 完整保留 AllInOne 原有全部界面与功能** 的前提下：
1. 修复 AllInOne 在当前实机游戏版本 **v0.6.35（build `4683d5b759`）** 下已实机实锤的 **14 项 P0/P1 兼容与公式漂移（`B1`–`B14`）**；
2. 将油猴脚本 **PokeCatch 工具箱 v6.16.10**（开源仓库 `https://github.com/SeaL773/pokecatch-tools`，MIT 协议）中的全部高价值功能按**实机数据择优结论**与**已敲定的 16 项推荐方案（`D1`–`D16` 全选方案 A）**无侵入合入 AllInOne，**重中之重为：闪光追踪、闪光预测（含异色定位/蛋闪/塔闪/异色图鉴/团本重抽）、地下洞窟全功能**；
3. 完成后执行全量语法、Manifest MV3、原界面零回归与实机沙盒验证，并打包输出最终可直接加载的 Chrome 扩展目录与 `.zip`。

若工作目录尚未拉取参考源脚本，请先只读克隆 `https://github.com/SeaL773/pokecatch-tools.git` 到同级参考目录 `pokecatch-tools/`（切勿放进扩展打包目录内）。

---

## 一、绝对不可违背的 6 条红线（Hard Redlines）
1. **100% 保留 AllInOne 原界面与原功能**：
   - 严禁删除或破坏 SidePanel 原有 **9 个主 Tab**（`priority` / `autofarm` / `underground` / `autolineup` / `megas` / `predict` 含 6 个内置 Viewer / `dex` / `tools` / `settings`）、底部红色警示区 `#experimentalDangerCard`（`expUnmega` / `expAnimSpeed` 及 3 子开关必须继续默认全关）、悬浮图鉴机 `#pcc-root` 全部 21 视图、15 个页内 QoL 组件及双 Sandbox。
   - **彻底废弃**网页插件的 `#cc-btn` 独立浮球、`#cc-panel` 面板、`285-fonts.js` 像素字体、`290-style.js` 全局样式与油猴 `GM_xmlhttpRequest` / 单版本 `BUILD` 硬锁。
2. **零 `localStorage` 污染**：严禁写入任何 `cc-*` 键到游戏页面的 `localStorage`（防止挤占 `gachamon-save-v1` 5 MiB 配额）；所有新增配置与状态统一存 `chrome.storage.local`（挂载于 `PCG_QOL.DEFAULT_PREFS` 向后兼容扩展）。
3. **保留 AllInOne 实机胜出资产（禁止倒退）**：
   - **老虎机**：保留 `companion/qol/qol-casino-auto.js` 跨档正 EV 动态切换为默认主策略（实机 30 局 PK 17 胜、聚合 ROI `+58.07%` 统治性胜过网页 `slotBest` `+44.43%`）；
   - **糖果工厂**：保留 AllInOne 糖果工厂配队求解（实机 2/2 均多推 `+1.58 ~ +2.91` 层）；
   - **培育屋**：保留 `src/nursery.js`（快 `4.6×`）+ `qol-embed-nursery.js` 自动收蛋/喂果/省果；
   - **地下洞窟**：保留好友助战双轨对照、一键安全上阵与 `#evt-lend` 自动选人、自动循环派遣；
   - **自动练级与口味**：保留 `src/auto-up.js`、`src/pokeblock.js` 省 BP 4 方案、P0–P4 排程、防清档备份 `qol-save-backup.js`、小地图/角标等全部 QoL。
4. **严格并发互斥**：全部新增自动化（异色自动定位、追捕队列/重玩/精英✦、推币机自动投币、吃果增强）必须接入 `window.__PCC_MUTEX__` / `isPilotBusy()`，绝不允许与 `pilot` / `mega-dex-addon` / `auto-lineup` / `snack.js` 抢切图、抢点击或抢吃果。
5. **实机风控底线**：严禁侵入 `Clock.Pe()` 检测的 6 个时钟/定时器 API；编队、禁招、地下上阵默认严守 AllInOne 纯 DOM PointerEvent 模拟点击。
6. **MIT 合规声明**：保留原作者 `SeaL773` 版权与 MIT 许可声明（根目录 `THIRD_PARTY_NOTICES.md` + 所有衍生新文件头注释 + SidePanel 设置页致谢卡片 + `使用说明.md` + `manifest.json` author）。

---

## 二、已敲定的 16 项冲突决策（`D1`–`D16` 全部按推荐方案 A 执行，无需再询问）
- **`D1`（MAIN 桥接）**：在 `manifest.json` 的 `MAIN` + `document_start` 引入极薄只读优先 `src/ns-bridge.js` + `src/ns-client.js`（去单版本硬锁、三镜像通用、特征探测 + 优雅降级、零 `Clock.Pe` 侵入）；90%+ 纯算法下沉至 `sandbox/engine.html` 隔离执行。
- **`D2`（执行方式）**：默认全量保持 AllInOne 纯 DOM 模拟点击；仅在设置底部红色实验区提供可选“极速直写”开关（默认关）。
- **`D3`（战斗引擎）**：沙盒内接入网页零漂移 `225-battle-core.js` + `230-battle-port.js` 作为高精度战斗核（实机 665/665 零偏差且 `core` 快 4×），同时保留 AllInOne 糖果工厂求解与联盟禁招快算，按模式择优调度；方块首领采用网页 `BlocBoss.plan`，每日团战接入真实 `save.raids.bots` 模拟 + 重抽预测。
- **`D4`（【重点】异色自动定位）**：默认关闭需手动开启；开启后接入 `__PCC_MUTEX__` 设为 **P-1 最高优先级拦截层**（覆盖 `stay/move/later/reroll/berry` + 联盟保号 `PARK_KEY` + 抓完 `landHome` 还权给 `pilot`/`mega-dex`）。
- **`D5`（跑图与双队列）**：统一归口 `__PCC_MUTEX__` 互斥，默认保持 AllInOne P0–P4 自动挂机；提供一键切换至“自定义追捕队列 / 精英✦ / 重玩本章（抓目标/任务道具/联盟步数）”。
- **`D6`（自动吃果）**：合二为一——保留 `src/snack.js` 单通道安全执行器/单果留存/熔断护栏，吸收 `140-berries.js` 动态选稀有度果、`worksHere` 智能停吃、`berryReservation` 预留与 7h 续吃策略（默认沿用原行为，可开增强开关）。
- **`D7`（游戏城）**：老虎机默认保留 AllInOne `qol-casino-auto`（附网页单档/各倍率卡片可选）；推币机新增物理/RNG/归宿/远期 300 透视，并新增“物理导向自动投币”开关（**默认关闭**，并入互斥锁）；弹珠台合并 AllInOne 5 档异色里程碑与网页 30 格 + 400 颗远期大奖。
- **`D8`（标题页离线预测 vs 500 轮刷种）**：离线底层换网页 0 误差离线核（含同速 `tie` 预警与漫游天气 `castSkies` 分叉）；常态在标题页显示零点击离线观星，启动 500 轮 `qol-offline-reroll.js` 刷种时自动挂起标题页观星防止 CPU 争抢与误点。
- **`D9`（【重点】地下多栏位排程）**：保留 AllInOne `underPlan`（含好友助战双轨），同时接入网页 `ugDayPlan` 作为可切换排程算法选项（并在融合后用实机数据核验默认首选）。
- **`D10`（【重点】地下好友与发车节奏）**：保持 AllInOne 原默认 V 阶筛选与原节奏不变，补全实机 v0.6.312 **单好友每日限借 3 只** 上限校验，并在设置中提供 `free / smart / together` 节奏与全阶好友可选开关。
- **`D11`（【重点】地下洞窟 UI）**：SidePanel「洞窟」Tab 默认保持原界面为第 1 子页，顶部增设 3 个紧凑二级子页：**`实况与规划`（原界面 + 在途高阶晶洞金标 + 12 主题 `ugOdds` 概率） / `晶洞与开箱`（未来趟次 `ugAhead` + 5 档 8–300 颗开箱网格含 `stoneDry` 保底 + 化石距下次异色倒数） / `挖矿记录`（按巴黎日全要素账本含 `+N` 展开 + 原 7 日复盘）**；页内 `#pcg-embed-ug` 仅加 3 处超轻量提示（化石倒数、在途高阶金标、空闲洞手选队 `ugNextRun` 实时预演）。
- **`D12`（【重点】SidePanel 导航）**：在原 9 个主 Tab 零改动基础上，新增第 10 个高频主 Tab **「✦ 异色」**（4 子页：`路闪追踪 & 自动领航` / `蛋闪 & 塔闪观星` / `异色图鉴冲档` / `精英✦ & 团本重抽`）。
- **`D13`（口味弹窗 `.gt-modal`）**：保留 AllInOne 侧边浮窗 `#pkc-taste-float`，将网页插件的攻略站推荐口味、全深度预测、非闪支持与精确 `HP/胜场/XP` 同种消歧融合进该浮窗，不额外插入 `.cc-gt` 挤压弹窗。
- **`D14`（交换界面 `#screen-trade`）**：保留 `#pcg-embed-trade` 原位置与风格，直接升级为 24h 行情 + `o.myst` + 巴黎日限额精准结果；在挂单弹窗 `.ot-dlg` 原位注入挂异色前接受率积分（`takeChance`）与 24h 最佳挂单小时。
- **`D15`（冒险页 `#screen-adventure`）**：零新增页内浮窗——将本章池级目标金框、绿线截断点与野生异色 `✦` 星标直接绘制进现有 `#pkc-minimap-host`；将下一闪物种预览、一键卡闪、挂图收益统计与下章预告作为默认折叠抽屉融进现有 `#pcg-embed-adventure`。
- **`D16`（战斗试练 & 图鉴入口）**：SidePanel「配队」Tab 顶部设 3 子页（`自动选队与禁招`[默认保留原 9 模式并补齐全模式真禁招] / `全模式求解与团本重抽` / `自定义试练 & 找最值得练`[直通 `+ 推入 Auto-Up` 与 `→ 宝可方块省 BP`]），游戏内 `#evt-pick` 推荐条右侧仅加 1 枚紧凑 `🧪 试练` 跳链；「图鉴」Tab 顶部设 3 子页（`721 缺口行动`[默认] / `全图鉴与形态` / `异色图鉴冲档`）；游戏原生图鉴卡 `.dexcard-modal .dc-sum` 注入「+ 加入队列」按钮；神奇糖果窗 `.cmax-modal` 注入省经验滑条。

---

## 三、分 4 个 Wave 严格按序实施（精确到文件与问题点）

### Wave 0：必做 P0/P1 实机 `build 4683d5b759` 漂移修复（`B1`–`B14`）
1. **`B1` 实机 Proxy 模块表启动修复（P0 阻塞）**：
   - `src/engine-client.js`（约 L92-95 `BUNDLE_MARK`）：兼容 v0.6.35 Proxy 模块表格式，不再拒收 `app.443c0fff1a.js`；
   - `sandbox/engine-core.js`（约 L126-165）& `companion/viewer/offline-sandbox.js`（约 L581-612）：兼容 `if(i==="__seal")return au;` Proxy 写法并跳过封存（保持 `Clock.now` / `STORY.levelCap` 可写），同时向后兼容旧版 `get Adventure(){`。
2. **`B2` 修复 `Array.prototype.filter` 误杀冲突（P0）**：
   - `companion/qol/qol-pbf-main-bridge.js`（约 L69-126）：收紧启发式匹配为精确锚定 `#evt-pick` 原生选人回调，并排除 `first.lent`，绝不误杀对战/搜索模块。
3. **`B3`/`B4`/`B12` 地下洞窟 v0.6.35 同步修复（P0/P1）**：
   - `src/underground.js`：`validFloors()` 补齐 `WALL_DEEP`（≥250F 5s 墙）；`geodes()` 补齐至尊晶洞 `stoneDry` 递增保底（`PITY: {FROM:10, STEP:0.025}`，无记录时回退 `max(0, opened[4]-1)`）；`quota()` 改为 `Math.max(under.top, under.best)`；
   - `src/friends.js` & `sandbox/engine-core.js`：补齐单好友每日限借 3 只上限校验；
   - 同步实机 12 主题（补齐 `lush / industrial / frozen / ossuary / hideout / meteor`）到 `qol-embed-underground.js`、`sidepanel.js`、`src/views.js`、`sim-engine.js`、`bg-team-solver.js`、`auto-lineup.js`。
4. **`B5`/`B6`/`B7`/`B13` 战斗模拟与配队修复（P0/P1）**：
   - `companion/engine/sim-engine.js`（约 L221-231）：补全 v0.6.35 新增 8 只传说 Mega 团本 `ELITE_CHROMA` 系数（`71501..77191`）；
   - `companion/bg-team-solver.js`：补齐 `psyche` 天气表；解禁非联盟 11 模式真禁招输出；
   - `companion/engine/model-data.js`：补全 `SHINY_LOCK: [490]` 与最新连击招式。
5. **`B8` 超级石保底统一修复（P0）**：
   - `sandbox/engine-world.js`：修复 4 处漂移（野生保底递增、据点 `FROM:35, dry+2-35`、团本 `dry+2-FROM`、黑鲁加石室内夜间 `inside:true`）；
   - `src/mega-dex-addon/overlay-v06292.js`：补齐据点待拾取状态 `S.mega.wait` 检测与精确群聚期望胜场 DP（`dropWins`）。
6. **`B9` 交换市场精准修复（P0）**：
   - `companion/qol/qol-embed-trade.js` & `companion/viewer/assets/core.js`：补齐 v0.6.34+ 神秘异色单 `o.myst`（`WT_SHINY_MYST` + `mystTick`）与巴黎日异色每日额度扣减（`worldDay.ns` / `caps`）。
7. **`B10` 闪光与孵蛋修复（P0）**：
   - `src/nursery.js` & `companion/viewer/assets/common.js`：补齐玛纳霏 `#490` 锁闪、`pen.wait` 待入位赠蛋跳过与 `egg.so` 判定；
   - `src/mega-dex-addon/planner.js`（约 L1154-1157）：将异色未知图腾 `20101..20127` 计入城都 `#201` 异色图鉴；
   - `companion/qol/qol-embed-adventure.js`、`src/mega-dex-addon/addon-exec.js`、`viewer/assets/common.js`：精确按实机 `!(b.side==='from' && s.link?.side==='to')` 处理远征树果失效，并补 `baseOf` 特殊形态处理。
8. **`B11` 离线时钟反跳变修复（P0）**：
   - `companion/viewer/assets/offline-predictor.js`（约 L1623-1625）：同步 patch `performance.now` 与 `Date.now`，避免触发实机 v0.6.342+ 时钟反跳变拒绝。
9. **`B14` 彩虹方块与推币机分类修复（P1）**：
   - `src/pokeblock.js`：修复特攻手默认口味目标（按 `spa > atk` 结合攻略站推荐而非写死 `atk`）；`qol-pokeblock-filter.js` 补全无 `lastClickedUid` 时的 HP/胜场/XP 同种消歧、支持非闪与深层前瞻；
   - `companion/qol/qol-casino-auto.js`：修复推币机进化道具大奖分类（`isHigh: true`）。

### Wave 1：新建零冲突独立核心模块（全部带标准 MIT `SeaL773` 声明头）
1. `src/ns-bridge.js` & `src/ns-client.js`（薄型只读优先 MAIN↔ISOLATED 桥）
2. `src/shiny-engine.js` & `src/shiny-steer.js`（路闪追踪/物种反演 `shiny-who`/24h 窗口/跨区提前闪/异色图鉴 `+gain`/即时塔闪含上周蛋/每日团本重抽 `btRerollTo`/异色定位 P-1 状态机）
3. `src/ug-geodes-ahead.js` & `src/ug-ledger-odds.js`（未来趟次晶洞楼层/在途高阶金标/5 档 8–300 颗开箱网格/化石异色倒数/按巴黎日全要素账本含 `+N`/12 主题 `ugOdds`/空闲洞 `ugNextRun` 实时预演）
4. `companion/qol/qol-pusher-pachi.js`（推币机物理/RNG 重锁/归宿/远期 300/物理导向自动投币开关 + 弹珠台 30 格与 400 颗远期大奖）
5. `sandbox/battle-port-adapter.js` & `sandbox/training-custom-sim.js`（零漂移 `225-core`/`230-port` + `BlocBoss.plan` + 真实 `bots` 每日团战 + 0 误差离线含 `tie`/`castSkies` + 自定义试练含未拥有图鉴怪与伤害占比/命中率 + 80% 最低成本「找最值得练的」+ 开荒道馆规划）
6. 3 个零冲突原生弹窗增强：`companion/qol/qol-candy-slider.js`（`.cmax-modal`）、`companion/qol/qol-dex-queue-btn.js`（`.dexcard-modal`）、`companion/qol/qol-trade-preask.js`（`.ot-dlg`）
7. SidePanel 独立子视图模块：`companion/views/view-shiny-center.js`、`companion/views/view-ug-extra.js`、`companion/views/view-battle-training.js`

### Wave 2：接线、互斥锁与 Manifest 集成
- 更新 `manifest.json`（注册新脚本与 `sandbox` 资源，递增版本号如 `2.1.0`）、`sandbox/engine.html` & `sandbox/engine.js`、`companion/qol/qol-core.js`（新增 9 项向后兼容开关）、`src/snack.js`、`src/pilot.js`、`companion/bg-companion.js`；
- 同步接入防漏微功能：SidePanel 全局一键暂停/继续总开关、一键复制脱敏诊断串（`265-report.js`）、多标签主锁保护、待使用超级石顾问、本章挂图收益统计与后续 3 章开荒预告、对战塔全盒禁招。

### Wave 3：UI 挂载、全量回归验收与打包
- 按 `D11`–`D16` 完成 SidePanel 与页内轻量挂载（0 新增悬浮球、原 9 Tab 与实验红区 100% 保持原样）；
- 执行全套自动化验收并确保全部 0 报错：
  1. 全部 `.js` 文件 `node --check` 零语法错误；
  2. `manifest.json` MV3 合法性与所有引用文件路径存在性、UTF-8 中文文件名完整性校验；
  3. 原界面冻结断言（原 9 Tab / 关键卡片 / `#experimentalDangerCard` 默认全关 / 6 内置 Viewer / 21 视图白名单 / 0 `#cc-*` 浮球 / 0 `localStorage` `cc-*` 键）；
  4. 实机 build `4683d5b759` 沙盒启动与核心算法回归测试（Proxy 启动成功、异色/蛋闪/地下/交易/超级石/离线/对战一致率 100%）；
  5. 输出最终解压可用目录及待终审包。

### Wave 4：DeepSeek Harness 最终代码审查与阻断修复闭环（必过关卡）
完成 Wave 3 全部代码与本地自测后，**在输出最终交付包前，必须调用本地 DeepSeek Harness 对本次全部新增与改动代码执行独立终审**（若当前环境已安装/配置 `deepseek` / `harness` CLI 或 MCP，请直接调用执行；若需人工触发，请先生成完整 `git diff` 与变更文件清单并明确提示用户运行下方独立审查指令）：
- **DeepSeek Harness 终审必查 7 大维度**：
  1. **原界面与原功能 0 回归**：核查 SidePanel 原 9 主 Tab、`#experimentalDangerCard` 默认全关、6 内置 Viewer、21 视图白名单、老虎机 `qol-casino-auto` 默认主策略与糖果工厂原求解器是否 100% 保留无误删；
  2. **P0 实机漂移修复闭环（`B1`–`B14`）**：逐项核验 Proxy 模块表（`engine-client.js`/`engine-core.js`/`offline-sandbox.js`）、`qol-pbf-main-bridge.js` filter 防误杀、地下 `WALL_DEEP`/`stoneDry`/12主题/单好友日借3只、8 传说 Mega `ELITE_CHROMA`、交易 `o.myst`/巴黎日限额、玛纳霏 `#490`、`pen.wait`、`S.link`、未知图腾、离线 `performance.now` 是否全部落地无遗漏；
  3. **架构与风控红线**：确认 0 个 `localStorage` `cc-*` 键、0 个 `#cc-btn`/`#cc-panel` 浮球、0 个 `GM_*` 残留、0 个 `Clock.Pe()` 时钟 API 侵入、`ns-bridge.js` 具备异常优雅降级；
  4. **并发互斥与边界安全**：审计所有新增自动化（`shiny-steer` P-1、追捕队列/精英✦、推币机自动投币默认关、吃果融合）是否正确接入 `__PCC_MUTEX__` / `isPilotBusy()`，是否存在死锁、竞态、未捕获 Promise 异常或内存泄漏；
  5. **MV3 CSP 与扩展合规**：校验 `manifest.json` 权限最小化、无非法 `eval`/内联脚本（仅允许在 `sandbox` 页内）、所有路径与 UTF-8 中文文件名准确存在；
  6. **核心重点算法一致性**：抽查闪光追踪/预测/定位、地下洞窟晶洞/开箱/账本、对战零漂移核、推币机物理边界处理；
  7. **MIT 合规**：核验 `SeaL773` 版权与 MIT 声明是否按规范全部落位。
- **修复闭环要求**：凡 DeepSeek Harness 报出的 **P0（阻塞/崩溃/回归/风控）与 P1（算法偏差/互斥漏洞）问题，必须 100% 修复并重跑 Wave 3 自动化验收 + DeepSeek Harness 复审通过**，最后再打包输出最终 `PokeCatch-AllInOne-v2.1.0-Merged.zip` 与附带终审结论的报告。
```

---

## 附：独立调用 DeepSeek Harness 终审的专用指令（若需手动单独触发）

在 Codex（`6.3astra`）完成合并后，可直接把以下指令喂给本地 **DeepSeek Harness** 对最终目录（及与原版 `PokeCatch-AllInOne-v2.0.0` 的完整 diff）进行严格审查：

```markdown
请以严苛的 Chrome MV3 扩展安全与架构审计官身份，对当前合并完成的 PokeCatch AllInOne v2.1.0 代码（及相对原版 v2.0.0 的完整 diff）执行最终代码审查，按 P0 / P1 / P2 分级输出具体文件路径、行号、复现路径与精确修复建议：

1. **原界面与胜出功能零回归**：确认 SidePanel 原 9 Tab、底部红色警示区 `#experimentalDangerCard` 默认全关、6 个内置 Viewer、`#pcc-root` 21 视图白名单、老虎机 `qol-casino-auto` 默认主策略、糖果工厂原求解器、防清档备份 `qol-save-backup.js` 均未被破坏。
2. **实机 build `4683d5b759` (v0.6.35) 14 项 P0/P1 修复核验（`B1`–`B14`）**：重点检查 `engine-client.js`/`engine-core.js` Proxy 兼容与旧版向后兼容、`qol-pbf-main-bridge.js` `Array.prototype.filter` 防误杀、`underground.js` `WALL_DEEP`≥250F & `stoneDry` & 12 主题 & 单好友3借、`sim-engine.js` 8 传说 Mega `ELITE_CHROMA`、`offline-predictor.js` `performance.now`、`qol-embed-trade.js`/`core.js` `o.myst` 与巴黎日限额、`nursery.js`/`common.js` `#490` 锁闪 & `pen.wait`、`planner.js` 未知图腾、`S.link` 树果失效。
3. **重点功能质量审计**：逐行审查新增的**闪光追踪/预测/异色定位（`shiny-engine.js`/`shiny-steer.js`）**与**地下洞窟（`ug-geodes-ahead.js`/`ug-ledger-odds.js`）**的边界条件、空值防御、多账号切换清理与性能开销。
4. **并发互斥与 MV3 安全红线**：检查全部自动化是否严格走 `__PCC_MUTEX__`（无死锁/漏释放）、推币机自动投币与实验直写开关是否严格默认关闭、是否做到 0 新增 `localStorage` `cc-*` 键、0 新增 `#cc-*` 浮球、0 `GM_*` 残留、0 `Clock.Pe()` 侵入、MV3 CSP 零违规。
5. **MIT 版权声明**：确认已完整保留原作者 `SeaL773` 及 MIT 许可证声明。

审查结束后给出明确结论：`PASS（可发布）` 或 `BLOCK（列出必须修复的 P0/P1 清单）`。
```


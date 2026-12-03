# Pokecatch-guide

基于 **Poke'Catch (v0.5.21)** 实机机制制作的网页版综合攻略与配图百科。

## 核心功能

1. **免控制台一键同步 / 实时自动同步存档**：
   - **一键书签直通车（零插件）**：将攻略页顶部的蓝色书签按钮拖到浏览器书签栏，在 `pokecatch-online.app` 游戏界面点一下即可直接同步 `gachamon-save-v1` 到攻略页并刷新全表。
   - **油猴脚本自动同步（零点击）**：安装 [pokecatch-guide-sync.user.js](pokecatch-guide-sync.user.js) 后，在后台自动同步最新存档，切回攻略页立即更新（并在游戏右下角提供快捷跳转按钮）。
   - **本地缓存记忆 + JSON 导入**：仅保存纯进度（不读取、不存储任何登录凭据），刷新页面不丢失。
2. **18 属性克制全表与双属性计算器**：支持任意单/双属性 Boss 弱点、抗性与免疫一键查询，附带游戏夜晚/天气加成规则。
3. **种族值梯队与战斗乘区解析**：覆盖传说、准神与平民核心的六维种族值对比，以及闪光、宝石升阶（Rank I–V）、口味（Tastes）、异常状态与 Boss 战规则。
4. **四大配图攻略**：
   - [主线速推阵容](images/主线速推阵容.png)
   - [地下洞窟阵容推荐](images/地下洞窟阵容推荐.jpeg)
   - [宝石升阶推荐](images/宝石升阶推荐.jpeg)
   - [神兽阵容推荐](images/神兽阵容推荐.jpeg)
5. **全系统玩法攻略**：战斗塔（Battle Tower）、闪光团本（Shiny Raids）、口味与能量方块 Boss、糖果工厂、精英模式、培育屋孵蛋刷闪概率、树果 Buff 与游戏厅攻略。

## 网页文件

- [index.html](index.html)
- [styles.css](styles.css)
- [data.js](data.js)
- [app.js](app.js)
- [pokecatch-guide-sync.user.js](pokecatch-guide-sync.user.js)

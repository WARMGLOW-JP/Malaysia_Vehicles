# WARMGLOW — 日本右舵超跑车源展示网页

面向马来西亚客户（主要在 iPad 上演示）的静态车辆展示网站。汇总 Cornes Motors 与 Carsensor 上的右舵高端车源，提供筛选、精选推荐与车辆详情。

- 线上地址：https://warmglow-jp.github.io/Malaysia_Vehicles/
- 托管：GitHub Pages（`main` 分支，根目录 `/`）
- 网页为单文件：`index.html`（数据内嵌，图片直接引用来源网站的原图地址）
- 最近一次数据更新：2026-12-26

---

> 📄 **需求文档已整理到 [`docs/`](docs/README.md)**：需求说明、精选与排序方法、数据更新与运维要求、需求变更记录。第 1–4 节只保留摘要，以 `docs/` 为准。

## 1. 数据范围（需求）

7 个品牌（Ferrari、Lamborghini、Rolls-Royce、Porsche 911、Bentley、Maserati、McLaren）；仅右舵、2022 年起登记；来源 Cornes Motors 官网、Carsensor 与 Goo-net（2026-12-16 加入），多站重复的车只保留一条（Cornes > Carsensor > Goo-net）；马来西亚进口规则（登记 < 6 个月不显示，6–12 个月标「需在日本等待」）。
→ 详见 [docs/requirements.md 第 2 节](docs/requirements.md#2-数据范围)

## 2. 页面功能（需求）

英文默认、可切中文；品牌卡片 + 车型 / 精选 / 进口状态 / 来源筛选；推荐排序（默认）等 6 种排序；详情页上下排列、跟手滑动照片、税前/含税日元与马币价格；iPad 触屏适配。
→ 详见 [docs/requirements.md 第 3 节](docs/requirements.md#3-页面功能)

## 3. 精选（WARMGLOW Picks）方法

同车型系列内用岭回归估算预期价格，挑出相对市场更划算的车，每个系列 1–3 台；推荐排序综合新上架、品牌、价格、性价比和登记日期。
→ 详见 [docs/picks-and-ranking.md](docs/picks-and-ranking.md)

## 4. 已知限制

→ 详见 [docs/requirements.md 第 5 节](docs/requirements.md#5-已知限制)

---

## 5. 数据更新流程

抓取需要在 Claude 桌面应用的内置浏览器（或 Chrome 插件）中执行，云端环境无法直接访问 Cornes / Carsensor / Goo-net。脚本在 `tools/scrape/`，粘贴到对应网站页面的控制台执行。规则背景、质量闸门和处理惯例见 [docs/data-update.md](docs/data-update.md)。

### 5.1 原则：每天增量、低频访问
- 每次请求之间随机间隔 3–7 秒；遇到 HTTP 403 / 429 或验证码页面立即停止，不重试
- 每天只读**列表页**（Carsensor 约 25–30 页 + Cornes 2 个页面 + Goo-net 约 14 页），据此判断新上架 / 已售出 / 调价
- 只对**新上架**的车打开详情页（通常每天 5–20 台）
- 全量详情刷新（照片、价格校对）只在用户要求时做，约 1 小时
- 车源状态保存在 `data/cars.json`（每行一台车），是增量比对的基准，每次更新都要提交

### 5.2 每日步骤
1. **Carsensor**（在任意 carsensor.net 页面）：粘贴 `tools/scrape/carsensor.js`，运行 `await WG.csListAll()`，把 `WG.dumpList()` 保存为 `data/scrape/cs_list.json`
2. **Cornes**（分别在 `/usedcar` 与 `/usedcar/ferrari`）：粘贴 `tools/scrape/cornes.js`，运行 `await WG.cornesLoadAll()`，把 `WG.cornesDump()` 保存为 `data/scrape/cornes_page_main.json` / `cornes_page_ferrari.json`
3. **Goo-net**（在任意 goo-net.com 页面）：粘贴 `tools/scrape/goonet.js`，运行 `WG.fastTimers(); await WG.gooListAll()`（7 个品牌约 14 页，每页 50 台，POST 筛选：右舵、2022 年起、Porsche 只要 911），再运行 `d = await WG.gooDiff()`：与线上 `data/cars.json` 比对，跳过与 Cornes/Carsensor 车辆同品牌同年份、里程接近且价格相同的车，以及 `data/goo_dups.json` 里已判定重复的车。把 `WG.gooDiffTsv(d)` 保存为 `data/scrape/goo_diff.txt`（S=已下架、P=调价、F=候选新车），然后 `await WG.gooDetails(WG.gooNeed)` 只抓候选新车详情，`WG.dumpGooDetailTsv(WG.gooNeed)` 保存为 `data/scrape/goo_detail.txt`；最后 `cd tools && python3 goo_in.py` 生成 `goo_list.json` / `goo_detail.json`
4. `cd tools && python3 build.py todo` → 列出需要抓详情的新车
5. 浏览器中：Carsensor `await WG.csDetails([...])` → `WG.dumpFull()` 保存为 `data/scrape/cs_detail.json`；Cornes `await WG.cornesGallery([...])` → `WG.dumpGal()` 保存为 `data/scrape/cornes_gal.json`
6. `python3 build.py && python3 picks.py && python3 emit.py YYYY-MM-DD`（马来西亚当天日期）
   - `build.py`：合并、翻译、去重（Goo-net 候选车再按车架号末三位与 Cornes/Carsensor 比对，重复的记入 `data/goo_dups.json`，不显示）、记录首次出现日期 `first` 并标记 NEW（近 2 天）、删除已售、重算 911 车型分组 → `data/cars.json`、`data/data.json`；日期默认取马来西亚时间，可用环境变量 `WG_DATE=YYYY-MM-DD` 指定
   - `picks.py`：计算精选和推荐排序分数 → `data/picks.json`、`data/rec.json`
   - `emit.py`：写入 `index.html` 的 `PICKS` / `DATA` 两行，并更新页脚和本文件的「最近更新」日期；再调用 `share.py` 重建每台车的分享页 `c/<id>.html`（新车新增、已售删除）。Cornes 预览图需要 Pillow（`pip install pillow`），缺少时改用原图地址，不影响发布
   - 检查：总数比上次减少超过 15%，或输出 `WARNING`（缺详情），说明抓取不完整，不要推送
7. 在第 7 节追加一行更新记录，提交（**包括 `c/` 目录的新增和删除**，用 `git add -A`）并推送到 `main`（`data/scrape/` 不提交），GitHub Pages 约 1–2 分钟后生效

省流技巧：
- Cornes 两个页面的右舵车（`sfid` + 价格）与 `data/cars.json` 完全一致时，可以不写 `cornes_page_*.json`，`build.py` 会沿用上一版 Cornes 数据
- Carsensor 列表中不在 `cars.json` 里的车，很多是 Cornes 自家车（本体价、总额与某台 Cornes 车完全相同）或左舵车，它们最终会被去重/过滤；价格与 Cornes 车完全一致的可以从 `cs_list.json` 中剔除，不必抓详情页

### 5.3 历史数据（车型与价格）
每天提交的 `data/cars.json` 都完整保留在 git 历史中（从 2026-11-21 起，不会过期，git 压缩后每天只增加几十 KB），所以不需要额外存储。需要查历史时运行：

`python3 tools/history.py [--csv] [--since YYYY-MM-DD]`

生成 `data/history.json`（每台出现过的车一条：车型、登记、里程、店铺、首次/最后出现日期、是否已售、价格变动记录 `prices`）；加 `--csv` 另出 `data/history.csv`（每台车每个快照一行）。这两个文件是派生结果，不提交。

### 5.4 全量刷新（仅在用户要求时）
同上，但第 4 步对**所有**车执行：Carsensor `WG.csDetails(WG.list.map(x => x.id))`，分批用 `WG.dumpCompact(ids)` 导出（只含照片、车架号、方向盘、价格）；Cornes `WG.cornesGallery()`（不带参数 = 本页全部右舵车）。

## 6. 文件结构

```
index.html             网页（含样式、脚本、数据）
brand/WARMGLOW-Logo.zip  品牌素材包（SVG、PNG、图标和预览）
apple-touch-icon.png   iPad「添加到主屏幕」图标
c/                     每台车的分享页（emit.py 自动生成，勿手改）；c/img/ 为 Cornes 车的预览小图
404.html               已售车辆的旧分享链接自动转到首页
.nojekyll              GitHub Pages 直接发布静态文件
README.md              本文件（概览、操作步骤、每日更新记录）
docs/                  需求文档（需求说明、精选与排序方法、运维要求、需求变更记录）
data/
  cars.json            当前车源状态（增量比对基准，每行一台）
  data.json, picks.json 中间结果
  goo_dups.json        Goo-net 车 → 与之重复的 Cornes/Carsensor 车（每次更新都要提交）
  scrape/              每次抓取的原始数据（不提交）
tools/
  scrape/carsensor.js  Carsensor 抓取脚本（列表页 / 详情页）
  scrape/cornes.js     Cornes 抓取脚本（列表 / 全部照片）
  scrape/goonet.js     Goo-net 抓取脚本（列表 / 与 cars.json 比对 / 详情页）
  goo_in.py            把浏览器导出的 Goo-net 比对结果与详情转成 build.py 的输入
  build.py             增量合并、翻译、去重、标记新车源、删除已售；`build.py todo` 列出待抓详情
  maps.py              车型/版本解析、颜色与地名翻译
  shops.py             经销商名称英文对照
  picks.py             精选计算
  emit.py              写入 index.html 并更新日期
  share.py             生成分享页 c/<id>.html（链接预览的首图和车名）
  common.py            路径与读写工具
  history.py           从 git 历史还原每台车的车型与价格变动 → data/history.json / .csv
  bootstrap.py         一次性：从 index.html 还原 data/cars.json
```

---

## 7. 更新记录

| 日期 | 内容 |
|---|---|
| 2026-11-20 | 初版：Cornes 的 Ferrari / Lamborghini / Rolls-Royce，右舵、2022 年起，30 台；画廊、品牌与车型筛选、详情页、税前/含税日元与马币 |
| 2026-11-20 | 加入 Carsensor 并去重（134 台）；改名 WARMGLOW 并使用 logo；删除统计区 |
| 2026-11-20 | 删除 hero banner；品牌筛选改为卡片；新增 32 台精选与标签筛选 |
| 2026-11-20 | 部署到 GitHub Pages；iPad 触屏适配；详情页改为上下排列、照片铺满屏幕宽度 |
| 2026-11-21 | 马来西亚进口规则（隐藏 < 6 个月，6–12 个月标注等待）；新增 Porsche 911、Bentley、Maserati、McLaren；重新抓取全部数据（681 台，显示 650 台）；按车源编号标记新车源；精选 46 台；品牌卡片 8 个；分页加载 |
| 2026-11-21 | 品牌筛选按钮去掉车辆照片背景 |
| 2026-11-22 | 去掉照片数量上限（Carsensor 原为 13 张、Cornes 14 张），现保留来源页面全部照片（含内饰，中位数 46 张/台）；改为每日增量更新流程（`data/cars.json` 为基准，仅抓新车详情）；新增浏览器抓取脚本 `tools/scrape/`（随机 3–7 秒间隔、遇封锁自动停止）；本次更新：682 台（新增 2、售出 1） |
| 2026-11-22 | 新增「推荐排序」并设为默认：Ferrari/Lamborghini 优先、贵车优先、相对市场更划算的优先 |
| 2026-11-22 | 详情页照片缩小并居中留白，下方内容可直接露出；新增「查看大图」按钮，大图模式最大化显示 |
| 2026-11-22 | 详情页照片改为 4:3 画框铺满（去掉两侧灰边）并略微放大；手机上筛选按钮改为自动换行全部显示 |
| 2026-11-23 | 每日增量更新：687 台（新增 13、售出 8、调价 4）；Cornes 无变化 |
| 2026-11-23 | 品牌按钮加入 7 个品牌 logo（统一暖象牙色单色处理，低调风格）；「全部品牌」按钮使用 WARMGLOW logo |
| 2026-11-23 | 每日增量更新（第二次）：692 台（新增 12、售出 7、调价 16）；Cornes 无变化；修复 Carsensor 兰博基尼型号识别（非 Urus 一律被标成 Huracán Sterrato，现区分 Tecnica / EVO / STO 等）及年式前导空格导致年份解析为 202 的问题 |
| 2026-11-24 | 推荐排序加入上架时间：近 2 天新上架的车置顶并显示 NEW 标签，之后一周内加分逐日递减；`cars.json` 新增 `first` 首次出现日期；来源筛选「本次更新新增」改为「近 2 天新上架」 |
| 2026-11-24 | 车辆列表卡片去掉图片右上角的来源标签（Cornes / Carsensor），「精选」标签上移到右上角 |
| 2026-11-24 | Porsche 911 车型筛选细分：911 Carrera / 911 GTS / 911 GT3（含 Touring、RS）/ 911 GT2 RS / 911 Turbo（含 Turbo S、Cabriolet）/ 911 Special（Dakar、S/T、Sport Classic、50 Years）/ 911 Cabriolet / 911 Targa；估值分组随之细分，精选 46 → 51 台 |
| 2026-11-25 | 每日增量更新：691 台（新增 7、售出 8、调价 3）；Cornes 新增 Ferrari Roma、Bentley Bentayga EWB Azure，下架 Flying Spur Azure、Urus Performante、Urus SE；Carsensor 新增 Continental GT Speed / Flying Spur Azure（Cornes 店，仅 1–2 张照片）、Continental GT Azure、Maserati Ghibli GT Hybrid、Grecale Modena |
| 2026-11-26 | 每日增量更新：693 台（新增 7、售出 5、调价 6）；Carsensor 新增 Urus SE、Maserati Grecale GT、911 Turbo S / Carrera S / GT3 RS / Turbo / Carrera 4S Cabriolet，售出 Roma Spider 及 3 台 911；Cornes 下架 Rolls-Royce Black Badge Cullinan Series II，其余无变化 |
| 2026-11-25 | 详情页与大图的照片滑动改为跟手轮播（3 张预载、GPU 位移动画、按速度判断轻扫、回弹），改善 iPad 上切换生硬、闪白的问题 |
| 2026-11-27 | 每日增量更新：694 台（新增 14、售出 13、调价 3）；Carsensor 新增 296 GTB、Roma、Roma Spider、Rolls-Royce Spectre、Ghibli Trofeo、GranTurismo Trofeo、750S Spider 及 5 台 911（Carrera ×2 / Carrera T / Targa 4 / Carrera 4 GTS），售出 Roma Spider、7 台 Maserati（Grecale ×5 / Levante ×2）、McLaren GTS、911 Carrera T；Cornes 新增 Continental GT V8 Cornes 60th Edition、Continental GT Speed（原 Carsensor 上同车 2 台随之去重），Ferrari 页无变化 |
| 2026-11-27 | 每日增量更新（第二次）：695 台（新增 13、售出 12、调价 14）；Carsensor 新增 Urus SE、Black Badge Cullinan ×2、Grecale Modena、MC20 Cielo 及 8 台 911（Targa 4 ×2 / Targa 4S / Carrera / Carrera T / Carrera GTS ×2 / GT3 Touring），Cornes 店 Huracán Sterrato 与 Cornes 同车去重；售出 296 GTS、Grecale GT、Artura Spider 及 8 台 911；Cornes 下架 F8 Tributo，Continental GT Speed（2024）降价 100 万円，其余无变化 |
| 2026-11-29 | 每日增量更新：696 台（新增 18、售出 17、调价 24）；Cornes 新增 Ferrari Roma Spider（名古屋），下架 Black Badge Spectre、Bentayga Azure（该车仍在 Carsensor 上，改为 Carsensor 来源），Black Friday 降价 5 台（Black Badge Cullinan ×2、Cullinan、Continental GTC Azure、Flying Spur Azure）；Carsensor 新增 296 GTB、Roma Spider、Urus Performante、Urus SE、Grecale GT 及 11 台 911（Turbo S / GT3 Touring / Targa 4 GTS / Carrera GTS ×2 / Carrera ×4 / Carrera Cabriolet ×2），售出 Purosangue、Urus S、Flying Spur Speed、3 台 Maserati 及 9 台 911；Carsensor 上 41 台与 Cornes 同价的 Cornes 店车未抓详情 |
| 2026-11-29 | 每日增量更新（第二次）：695 台（新增 4、售出 5、调价 5）；Carsensor 新增 Ferrari 296 GTS、12Cilindri、Maserati Grecale Trofeo、911 Carrera Cabriolet，Cornes 店 Huracán Sterrato / Black Badge Cullinan 与 Cornes 同车去重；售出 Grecale GT、Grecale Trofeo、McLaren 750S、911 GT3 RS、911 Carrera 4；Bentley 3 台、Grecale Modena、911 Carrera GTS 小幅降价；Cornes 两个页面无变化 |
| 2026-11-30 | 新增排序「登记日期最早」（只有年份的车按年中计算，同月按推荐分数）；推荐排序加入登记日期，越早越靠前（每年 +0.3，上限 +1.2），因马来西亚进口税随车龄降低 |
| 2026-11-30 | 每日增量更新：692 台（新增 10、售出 13、调价约 14 台本体价 + 约 40 台仅支付总额微调）；Carsensor 新增 296 GTB、Roma、Bentayga Speed、Levante GT Hybrid ×2、Quattroporte Modena、Grecale GT 及 3 台 911（Carrera GTS / Carrera / Carrera 4 GTS Cabriolet），Cornes 店 Huracán Sterrato 与 Cornes 同车去重；售出 296 GTB、Roma Spider、Bentayga Hybrid Azure、Levante Modena S、750S 及 7 台 911；Cornes 下架 Purosangue，Roma 降价 200 万円，/usedcar 页无变化（未写 cornes_page，状态手工同步）；AU7052612595 列表价格显示为 0，沿用原价 |
| 2026-12-02 | 每日增量更新：692 台（新增 18、售出 18、调价 7）；Carsensor 新增 Roma Spider、Portofino M、Purosangue、Grecale GT、Ghibli Trofeo、Artura Spider、750S Spider 及 11 台 911（Carrera ×4 / Carrera GTS ×3 / Carrera T / Carrera 4 GTS / Targa 4 GTS / Carrera Cabriolet），Cornes 店 Huracán Sterrato 与 Cornes 同车去重；售出 Portofino M、Huracán Sterrato、Bentley 3 台（Continental GT Azure / Bentayga Azure / Bentayga Speed）、Maserati 3 台（Levante Modena / Grecale GT ×2）及 8 台 911；Cornes Ferrari 页下架 296 GTS（芝）、Roma Spider（大阪），/usedcar 页无变化（未写 cornes_page，状态手工同步）；Carsensor 降价 7 台（Continental GT Speed −80 万、750S −100 万等）；42 台与 Cornes 同价的 Cornes 店车未抓详情 |
| 2026-12-02 | 每日增量更新（第二次）：691 台（新增 5、售出 6、调价 9）；Carsensor 新增 Flying Spur Speed、Bentayga Mulliner（价格面议）、Grecale Trofeo、911 Carrera GTS、911 Carrera Cabriolet，Cornes 店 Huracán Sterrato 与 Cornes 同车去重；售出 Flying Spur Speed、Ghibli Trofeo、Levante GT Hybrid、750S Spider、911 GT3 Touring、911 Carrera GTS；Flying Spur Mulliner 降价约 100 万，其余为支付总额小幅调整；Cornes 两个页面无变化（未写 cornes_page）；42 台与 Cornes 同价的 Cornes 店车未抓详情 |
| 2026-12-03 | 每日增量更新：698 台（新增 12、售出 5、调价 10）；Cornes /usedcar 新增 Black Badge Cullinan Series II（大阪，2026 年 10 月登记），Cullinan Series II 降价 150 万円，Ferrari 页无变化；Carsensor 新增 Black Badge Spectre、Cullinan（价格面议）、Grecale GT ×2（其中一台仅 1 张照片）、Levante Trofeo 及 6 台 911（Carrera ×3 / Carrera 4S / Carrera GTS / Carrera 4 GTS），Cornes 店 Huracán Sterrato 与 Cornes 同车去重；售出 Ghibli Trofeo、Grecale GT、911 Targa 4 / Carrera / Carrera S；Carsensor 调价 9 台（降价 8 台：Roma Spider −200 万、Urus SE −305 万、911 Carrera GTS / GT3 Touring −100 万等；Levante GT Hybrid +50 万）；42 台与 Cornes 同价的 Cornes 店车未抓详情 |
| 2026-12-04 | 每日增量更新：707 台（新增 15、售出 6、调价 24）；Cornes /usedcar 新增 Bentayga Speed（大阪，2026 年 11 月登记，原 Carsensor 上同车随之转为 Cornes 来源），Ferrari 页新增 Portofino M（芝，2022），其余无变化；Carsensor 新增 Roma、Urus Performante、Rolls-Royce Phantom、Continental GTC Azure、Ghibli Trofeo、Grecale Trofeo、McLaren 750S 及 6 台 911（Carrera GTS ×4 / Turbo / Carrera 4 GTS Cabriolet）；售出 Urus S、Continental GT Azure、911 Carrera GTS / Carrera S / Carrera 4S Cabriolet；Carsensor 降价约 20 台（Artura −170 万 / −220 万、Artura Spider −140 万、911 Carrera GTS Cabriolet −120 万、Ghibli Trofeo −100 万等，Maserati 多台小幅下调）；`maps.py` 新增 Phantom 车型翻译；45 台与 Cornes 同价的 Cornes 店车未抓详情 |
| 2026-12-05 | 每日增量更新：712 台（新增 22、售出 17、调价 6）；Cornes Ferrari 页新增 Roma Spider（大阪，2025）、Purosangue（芝，2024），/usedcar 页无变化；Carsensor 新增 296 GTS、Purosangue（2026）、Urus SE（价格面议）、McLaren Artura、10 台 Maserati（Grecale GT ×4 / Grecale Trofeo ×2 / Levante Trofeo / Levante Modena / Ghibli GT Hybrid / GranTurismo Trofeo）及 6 台 911（Carrera ×2 / Carrera GTS Cabriolet ×3 / Carrera 4 GTS Cabriolet）；售出 Bentayga Azure、Continental GTC Speed、6 台 Maserati（Grecale ×4 / Levante ×2）、McLaren GT、Artura 及 7 台 911；Carsensor 调价 6 台（Artura −200 万、911 Carrera 4 GTS −89 万、Ghibli F Tributo / Grecale GT −40 万等）；46 台与 Cornes 同价的 Cornes 店车未抓详情；AU7535050059 标题含「カレラSAW」（轮毂名）被误判为 Carrera S，已手工修正为 Carrera |
| 2026-12-06 | 每日增量更新：715 台（新增 15、售出 12、调价 14）；Cornes /usedcar 新增 Huracán Tecnica（芝，2024）、Phantom Extended Series II（东京，2025）、Continental GTC Speed（东京，2025），下架 Continental GT Speed（大阪，2024）、Flying Spur Speed（东京，2023）；Ferrari 页新增 Roma Spider（大阪，2026 年 4 月登记），下架 Roma（大阪，2023）；Carsensor 新增 Urus SE、GranTurismo Trofeo、Grecale Modena ×2、Grecale Trofeo、Ghibli GT Hybrid 及 5 台 911（GT3 / Turbo S / Carrera / Carrera GTS ×2），Cornes 店 Huracán Tecnica（支付总额误标 3.6 億円）与 Cornes 同车去重；售出 Flying Spur Speed、Maserati 4 台（Grecale GT ×2 / Grecale Modena / Ghibli GT Hybrid）及 4 台 911（Carrera S / Carrera T / Carrera / Carrera S Cabriolet）；Carsensor 调价 14 台（McLaren GT −300 万、911 Carrera 4 GTS Cabriolet −100 万、Targa 4 GTS −50 万、Carrera GTS Cabriolet −30 万，Maserati 10 台小幅下调）；46 台与 Cornes 同价的 Cornes 店车未抓详情；`maps.py` 新增店名「松本」→ Matsumoto |
| 2026-12-08 | 每日增量更新：712 台（新增 16、售出 19、调价 10）；Cornes /usedcar 新增 Black Badge Cullinan Series II（东京，2025）、Cullinan Series II（东京，2026）、Continental GT Speed（大阪，2023），下架 Continental GT Speed（大阪，2025，同车仍在 Carsensor 上，转为 Carsensor 来源，仅 1 张照片）、Continental GTC Azure（东京，2026）；Ferrari 页新增 Roma（芝，2022）、812 GTS（名古屋，2023），下架 Portofino M（芝，2022）；Carsensor 新增 Roma Spider（仙台）、Flying Spur Speed（Bentley 东京）、Grecale ×4（GT 10.7 万 km / Modena ×2 / Trofeo）、Artura 及 3 台 911（Carrera GTS / Carrera / Carrera S）；售出 296 GTS、Flying Spur Hybrid S、Maserati 8 台（Grecale ×5 / Ghibli GT Hybrid ×2 / Levante Modena S）、750S、McLaren GT 及 5 台 911；Carsensor 调价 10 台（Black Badge Cullinan −210 万、Grecale −30～−44 万、911 小幅调整，Carrera 4 GTS +50 万）；47 台与 Cornes 同价的 Cornes 店车未抓详情 |
| 2026-12-08 | 每日增量更新（第二次）：714 台（新增 8、售出 6、调价 2）；Cornes /usedcar 下架 Bentayga Azure ×2（大阪 2023 / 东京 2023，Carsensor 上无同车），Ferrari 页无变化（未写 cornes_page，状态手工同步）；Carsensor 新增 Roma ×2（2022 Top Rank 中央 / 2023 SKY TIMELESS Azabu）、Purosangue（2024 Rosso Dino）、Flying Spur Azure（价格面议）、Bentayga Atelier Edition、Grecale Trofeo、McLaren GTS（标题写「左H」但车辆信息为右舵）、911 GT3 Touring；售出 Ghibli GT、MC20、Grecale Modena、911 Carrera 4 GTS Cabriolet；Grecale Modena −10 万、Levante GT Hybrid 支付总额 +0.3 万；`maps.py` / `shops.py` 新增 4 个颜色与店名「トップランク 中央」翻译；47 台与 Cornes 同价的 Cornes 店车未抓详情 |
| 2026-12-11 | 每日增量更新：724 台（新增 27、售出 17、调价 15）；Cornes Ferrari 页新增 Roma Spider（大阪，2026 年 4 月登记，Rosso Corsa），下架 Portofino M（大阪，2023），Roma（芝，2022）里程更新为 9,885 km，/usedcar 页无变化；Carsensor 新增 Roma Spider（横浜，2026）、296 GTS（春日井，2025，车架号末三位 904 与 Cornes 芝 296 GTS 相同但颜色/价格不同，未去重）、Bentley 3 台（Bentayga Azure / Bentayga Hybrid Azure（价格面议）/ Flying Spur Hybrid（价格面议））、Maserati 6 台（Ghibli Trofeo 334 Ultima / Ghibli GT / Grecale Trofeo / Grecale GT ×2 / Levante GT Hybrid）、McLaren GT 及 14 台 911（Carrera ×3 / Carrera S ×2 / Carrera T / Carrera GTS ×4 / Carrera 4 GTS / GT3 / GT3 Touring / Turbo S）；售出 Urus Performante、Flying Spur Speed、Maserati 3 台、750S、GTS 及 10 台 911；Carsensor 调价 15 台（750S Spider −272.7 万、Roma Spider −100 万 / −30 万、911 Carrera GTS −40～−70 万、Bentayga Hybrid Azure +100 万，Flying Spur Azure / Grecale GT 由面议转为标价）；46 台与 Cornes 同价的 Cornes 店车未抓详情 |
| 2026-12-12 | 每日增量更新：722 台（新增 9、售出 11、调价 16）；Cornes /usedcar 新增 Black Badge Cullinan（东京，2023），下架 Flying Spur Speed（大阪，2025），Continental GT S −230 万、Urus SE ×2 改为价格面议（Carsensor 上 Cornes 店同车随之去重）；Ferrari 页 Roma Spider（大阪，2025 Bianco Avus）−250 万，其余无变化；Carsensor 新增 Cullinan（大阪，2024）、Levante GT Hybrid、Grecale Modena ×2、McLaren 750S 及 3 台 911（Targa 4 GTS / Carrera GTS / Carrera T）；售出 McLaren GT、Bentayga Hybrid Azure 及 8 台 911（Carrera GTS ×4 / GT3 / Dakar / Carrera Cabriolet / Carrera GTS Cabriolet）；Carsensor 调价 12 台（Flying Spur V8 −100 万、911 Carrera 4 GTS −100 万、Carrera Cabriolet −62 万、Roma Spider ×2 −30 万、Maserati 3 台小幅下调；Cullinan（WIDE）与 911 Carrera GTS（静冈）由面议转为标价）；44 台与 Cornes 同价的 Cornes 店车未抓详情 |
| 2026-12-13 | 每日增量更新：727 台（新增 20、售出 15、调价 13）；Cornes /usedcar 新增 Bentayga Azure（大阪，2023），Black Badge Cullinan Series II（大阪，2026）−130 万；Ferrari 页下架 296 GTS（大阪，2023），其余无变化；Carsensor 新增 Flying Spur Speed ×2（Bentley 大阪 2025 仅 1 张照片 / 一宫 2024）、Bentayga Speed（札幌，疑为同车换编号重新上架，−20 万）、Maserati 3 台（Levante Modena / GranCabrio 111 周年限定 / Grecale Trofeo）、McLaren 4 台（750S ×2（含 MCL38 Celebration Edition）/ GTS / Artura）及 9 台 911（Carrera ×2 / Carrera S / Carrera T / Carrera GTS / GT3 Touring / Targa 4 / Turbo Cabriolet / Carrera GTS Cabriolet）；售出 Roma、Bentayga Azure、Maserati 6 台（Grecale GT ×3 / Levante Modena ×2 / Ghibli GT Hybrid）及 5 台 911；Carsensor 调价 12 台（750S −370 万、Black Badge Ghost −250 万、Black Badge Cullinan −230 万、Artura −120 万、Levante GT Hybrid −60 万、Grecale −30～−40 万等）；`maps.py` 忽略轮毂名「カレラSAW」，避免误判为 Carrera S；44 台与 Cornes 同价的 Cornes 店车未抓详情 |
| 2026-12-13 | 每日增量更新（第二次）：724 台（新增 10、售出 13、调价 4）；Cornes Ferrari 页新增 Portofino M（芝，2023，Rosso Fiorano），下架 Portofino M（大阪，2023，Nero Daytona）；/usedcar 页 Continental GTC Speed（2025）−100 万，其余无变化（未写 cornes_page，状态手工同步）；Carsensor 新增 Roma Spider（奈良，2025 Blu Roma）、Grecale Modena（冈山）及 8 台 911（Carrera ×3 / Carrera GTS / Carrera 4 GTS / Targa 4 / Carrera GTS Cabriolet，其中 Carminique 上尾的 Carrera GTS Cabriolet 为同车（车架号末三位 127）换编号重新上架）；售出 Maserati 5 台（Ghibli Trofeo / Grecale GT / Grecale Trofeo / Grecale Modena / Levante Modena）、McLaren GT 及 6 台 911；Carsensor 调价 3 台（Ghibli Trofeo −78 万、911 Carrera −71 万、Roma Spider −50 万），另 2 台改为价格面议（保留原价）；`maps.py` / `shops.py` 新增颜色「ブル―ローマ」与店名「株式会社カーロード」翻译；44 台与 Cornes 同价的 Cornes 店车未抓详情 |
| 2026-12-15 | 每日增量更新：721 台（新增 12、售出 15、调价 14）；Cornes /usedcar 新增 Continental GT Speed（东京，2026 年 6 月登记，Snow Quartz），下架 Continental GT Azure V8（东京，2023）、Continental GT V8 Cornes 60th Edition（东京，2025）；Ferrari 页新增 296 GTS（大阪，2025，Rosso Corsa）；两页其余无变化（未写 cornes_page，状态手工同步）；Carsensor 新增 Urus SE（兰博基尼广岛，2025）、Maserati 3 台（Grecale Modena / Grecale GT / Ghibli GT Hybrid）、McLaren GT 及 5 台 911（Carrera GTS ×2 / Carrera T ×2 / Carrera Cabriolet）；售出 Cullinan、Flying Spur Speed、Maserati 3 台（Levante Modena ×2 / Levante Modena S）、McLaren GT ×2 及 6 台 911（Targa 4 GTS / Carrera S ×2 / Carrera T ×2 / Carrera 4 GTS）；Carsensor 调价 14 台（Flying Spur Azure −100 万、911 GT3 Touring −68 万、Bentayga Mulliner −53.6 万、911 Carrera GTS −52 万 / −20 万 ×2、Targa 4 GTS −40 万、Levante GT Hybrid −20 万、911 Carrera 4 GTS +50 万等）；`shops.py` 新增店名「ライトタイマー」→ Light Timer；Urus SE 详情页缺地区，手工补为广岛；44 台与 Cornes 同价的 Cornes 店车未抓详情 |
| 2026-12-15 | 每日增量更新（第二次）：722 台（新增 3、售出 2、调价 4）；Cornes 两个页面无变化（未写 cornes_page）；Carsensor 新增 Ghibli GT Hybrid（名古屋 Inter，2022）、911 Carrera GTS（浜田山，2025）、911 Dakar（浜田山，2023）；售出 12Cilindri（广岛）、911 Carrera GTS（爱知）；调价 4 台（911 Carrera GTS −80 万 / −50 万、Continental GT Speed −45 万、911 Turbo −5 万）；Ghibli GT Hybrid 详情页缺地区，按店名手工补为爱知；48 台与 Cornes 同价的 Cornes 店车未抓详情 |
| 2026-12-15 | 每日增量更新（第三次）：717 台（新增 2、售出 7、调价 5）；Cornes Ferrari 页下架 812 GTS（名古屋，2023），/usedcar 页无变化（未写 cornes_page，状态手工同步）；Carsensor 新增 911 Carrera T（G SQUARE 大阪，2024，7MT）、911 Carrera GTS（TAX 南堺，2025）；售出 Roma、Flying Spur Mulliner、McLaren Artura 及 3 台 911（GT3 Touring / Dakar / Carrera T）；调价 5 台（Urus Performante −200 万、911 Carrera GTS −100 万 / −60 万、Carrera 4 GTS −40 万；横滨青叶 911 Carrera GTS 上次 −80 万后又调回原价 +80 万）；`shops.py` 新增店名「ＴＡＸ南堺店」→ TAX Minami-Sakai；50 台与 Cornes 同价的 Cornes 店车未抓详情 |
| 2026-12-16 | 每日增量更新：714 台（新增 2、售出 5、调价 0）；Cornes Ferrari 页下架 Roma Spider（芝，2025），/usedcar 页无变化（未写 cornes_page，状态手工同步）；Carsensor 新增 Grecale GT（Yanase 横浜，2025）、Levante Modena（Maserati 目黒，2024，12-15 下架后同编号重新上架）；售出 Roma Spider（Auto Cavallino 兵库）及 3 台 911（Carrera T / GT3 / Carrera）；无调价；50 台与 Cornes 同价的 Cornes 店车未抓详情 |
| 2026-12-16 | 每日增量更新（第二次）+ **新增来源 Goo-net**：758 台（新增 48、售出 4、调价 2）；Goo-net 列表 471 台（7 个品牌约 14 页），其中 395 台与 Cornes/Carsensor 同车（同品牌同年份、里程接近、价格相同）直接跳过，其余 76 台抓详情后再按车架号末三位比对：30 台重复（记入 `data/goo_dups.json`）、1 台标题注明左舵排除，新增 45 台 Goo-net 独有车源（Ferrari 9、Lamborghini 3、Rolls-Royce 2、Bentley 2、Maserati 9、McLaren 5、911 15），首次收录的这 45 台按用户要求不标 NEW（之后新上架的 Goo-net 车照常标 NEW）；Cornes Ferrari 页下架 Portofino M（芝，2023）、Purosangue（芝，2024），/usedcar 页无变化（状态手工同步）；Carsensor 新增 Grecale GT（G Class 横浜，2023）、Ghibli Modena（81GALLERY 堺，2022）、911 Carrera GTS（Porsche Centre 中大阪，2025）；售出 Grecale GT（札幌）、911 Carrera（横浜青叶）；调价 2 台（911 Carrera −9 万、Grecale GT −10 万），另 3 台改为价格面议（保留原价）；`maps.py` / `shops.py` 补充 Goo-net 颜色与店名翻译 |
| 2026-12-17 | 每日增量更新（12:00 定时任务触发时未连上浏览器，用户上线后补跑）：757 台（新增 6、售出 7、调价 1）；Cornes /usedcar 页下架 Continental GTC Speed（东京，2025），Ferrari 页无变化（状态手工同步）；Carsensor 新增 Urus SE（兰博基尼神户，2025，Verde Selvans）、911 Turbo（Porsche Centre 中大阪，2024）、911 Targa 4 GTS（Lotus 福冈，2023），以及 Cornes 芝的 Portofino M（2023）和 Purosangue（2024）：这两台昨天已从 Cornes 官网下架，但 Carsensor 仍在刊登，所以按 Carsensor 车源收录；售出 296 GTS（爱知）、Urus SE（大阪）、Grecale GT（埼玉）及 3 台 911（Turbo S / Carrera GTS ×2）；调价 1 台（横浜青叶 911 Carrera GTS −80 万）；Goo-net 470 台，候选 3 台：新增 911 Carrera（Porsche Centre 横浜青叶，2023，Carsensor 上已下架但 Goo-net 仍刊登），1 台与 Carsensor 调价后的同车重复，1 台左舵排除；`shops.py` 新增店名「ポルシェセンター横浜青葉 インプロブ株式会社」 |
| 2026-12-17 | 每日增量更新（第二次）：752 台（新增 10、售出 12、调价 15）；Cornes /usedcar 页新增 Flying Spur Speed（大阪，2025，Glacier White）、Black Badge Cullinan Series II（RR 大阪，2026，English White），Flying Spur W12（大阪）−150 万，Ferrari 页无变化（状态手工同步；Carsensor 上这两台新车随之按 Cornes 优先去重）；Carsensor 新增 Purosangue（Rosso Scuderia，2026，Rosso Imola）、Grecale Trofeo（Maserati 神户，2023）及 4 台 911（Carrera / Carrera GTS（京都，12-16 下架后同编号重新上架）/ Targa 4 GTS / Carrera Cabriolet）；售出 Roma Spider、Portofino M、Urus Performante、Continental GTC Speed、Ghibli F Tributo、Grecale Trofeo 及 4 台 911（Carrera GTS ×2 / Carrera S / Dakar）；调价 14 台（Roma Spider −250 万、296 GTB −60 万、911 Carrera S −50 万、Maserati 认定车 10 台 −14 万～−50 万等）；Goo-net：售出 McLaren GT（大阪）、911 Carrera Cabriolet（柏之叶），新增 Grecale GT（TAKE）、Grecale（PANTAS!），柏之叶的 911 Carrera 今天出现在 Carsensor 上，按 Carsensor 优先改为 Carsensor 车源；`build.py` 识别 Cornes 车名后缀「S2」= Series II，`maps.py` / `shops.py` 补充颜色「ホワイトII」和 2 个店名 |
| 2026-12-18 | 每日增量更新：760 台（新增 9、售出 1、调价 2）；Cornes 两个页面无变化（未写 cornes_page）；Carsensor 新增 Roma Spider（World Star 沼津，2025，Blu Scozia）、Quattroporte Modena（Maserati 京都，2023）、McLaren GT（World Star 沼津，2023）及 3 台 911（Carrera GTS / Carrera（みなとみらい）、Carrera 4 GTS（World Star 静冈））；Goo-net 新增 Portofino M（Mr.Lion 岐南，2022）、Urus Performante（Front Line 港南，2025）、Bentayga Speed（Auto Factory 仁，2022，价格面议），前两台此前与已下架的 Carsensor 同车重复，如今只在 Goo-net 刊登；Goo-net 的 RR 大阪 Black Badge Cullinan 与 Cornes 同车（车架号末三位 360），不加入；售出 911 Turbo（BR Corporation 爱知）；调价 2 台（Levante +87.8 万、横浜青叶 911 Carrera GTS 回调 +80 万）；`maps.py` / `shops.py` 补充颜色「ブルースコツィア」和 2 个店名 |
| 2026-12-19 | 每日增量更新：768 台（新增 16、售出 6、调价 7）；Cornes 两个页面无变化；Carsensor 新增 Purosangue（Azzurre Motoring Exotics 爱知，2026，Bianco Cervino）、Roma Spider（Cornes 芝，2025）、Grecale Trofeo（Maserati 心斋桥，2025）、McLaren GTS（Car Wing 福冈，2026）、4 台 Grecale GT / Levante GT Hybrid 及 7 台 911（Targa 4、Carrera ×2、Carrera GTS、Turbo S、Carrera GTS Cabriolet、Carrera Cabriolet）；Goo-net 新增 911 Carrera（Porsche Centre 目黑六本木，2022），候选 15 台中 14 台与 Cornes/Carsensor 重复；GARAGE9 的 911 Carrera GTS 和横浜青叶的 911 Carrera 今天出现在 Carsensor 上，按 Carsensor 优先改为 Carsensor 车源；售出 Roma（Top Rank）、Levante GT Hybrid（心斋桥）、3 台 911（Carrera 4 GTS 滋贺 / Carrera S Cabriolet 川越 / Carrera GTS TAX 南堺）及 Goo-net 的 Urus Performante（Front Line 港南）；调价 7 台（911 Carrera 4 GTS 滨田山 −100 万、911 Carrera YMC −100 万、MC20 Cielo −55 万、911 Carrera GTS 港未来 −50 万、GranTurismo Trofeo −40 万、Grecale Trofeo −15 万、McLaren GT −20 万）；`shops.py` 新增 4 个店名 |
| 2026-12-19 | 每日增量更新（第二次）：771 台（新增 15、售出 6、调价 5）；Cornes Ferrari 页新增 Roma Spider（Cornes 芝，2025，Nero Daytona）和 Purosangue（Cornes 芝，2024，Rosso F1-75 Opaco），/usedcar 页下架 Spectre（RR 大阪）；Carsensor 上同一台 Cornes Purosangue（降价至 6,180 万）按 Cornes 优先去重；Carsensor 新增 Roma（亚细亚自动车 福冈，2023）、Grecale Trofeo ×2（Maserati 神户 / 仙台）、Grecale GT（GOOD UP 旭川）、Targa 4 GTS / Carrera T（Porsche Centre 仙台）、Targa 4（Mr.Lion 大垣）、Carrera GTS ×2（Lopelaio 练马 / Porsche Centre 山口），另有 81 Gallery 的 MC20 和 Grecale GT 换店重新上架，以及 Mr.Lion 岐南 Portofino M、目黑六本木 911 Carrera 由 Goo-net 改为 Carsensor 车源；售出 Levante Modena（81 Gallery 福冈）、911 Targa 4 GTS（筑波）、911 Carrera T（Light Timer）、911 Turbo（中大阪）、Spectre 及 Goo-net 的 Roma Spider（Gran Testa 金泽）；调价 5 台（911 Carrera ×3 −1 万～−30 万、911 GT3 Touring −30 万、Continental GT Azure −12 万）；Goo-net 候选 9 台全部与 Cornes/Carsensor 重复或为左舵；`shops.py` / `maps.py` 补充 4 个店名和颜色「グリージョ ラバ メタリック」 |
| 2026-12-20 | 每日增量更新：775 台（新增 5、售出 1、调价 0）；Cornes 两个页面无变化；Carsensor 新增 Grecale Trofeo（Yanase Brand Square 福冈，2023）、911 Carrera S ×2（Dutton One 横浜港北，2024 / Porsche Centre 京都，2025）；Goo-net 新增 911 Turbo（Porsche Centre 中大阪，2024）和 911 Targa 4 GTS（Porsche Centre 筑波，2023），这两台上次已从 Carsensor 下架，但仍在 Goo-net 刊登；Goo-net 的 Yanase 福冈 Grecale Trofeo 与 Carsensor 同车（车架号末三位 437），不加入；售出 911 Carrera GTS（Porsche Centre 滨田山）；`shops.py` 新增店名「ヤナセ ブランドスクエア福岡」 |
| 2026-12-20 | 每日增量更新（第二次）：770 台（新增 5、售出 10、调价 12）；Cornes 两个页面无变化；Carsensor 新增 Spectre（クルマ買取 LABO 奈良，2024，English White）、Levante Modena S（The Conquest Car Gallery 广岛，2023）、911 Carrera（BANDE 目黑，2025），McLaren 麻布的 Artura 换编号重新上架（2,480 万 → 2,250 万）；Goo-net 新增 911 Carrera GTS（Porsche Centre 高轮，2024，Crayon），其余 8 台候选与 Carsensor 调价后的同车重复，1 台左舵排除；售出 Maserati 目黑 4 台（GranTurismo Trofeo、Grecale Modena、Grecale GT ×2）、Levante GT Hybrid（Mitsuoka 爱知）、Grecale Modena（滨松）、911 GT3（MACARS）、911 Carrera Cabriolet（Auto Gallery 大阪）及 Goo-net 的 911 Turbo（中大阪）；调价 12 台（Artura Spider −100 万、广岛 / 札幌 Maserati 5 台 −8 万～−23 万，横浜青叶 / 港未来 5 台 911 GTS 上调 +40 万～+100 万，堺西大阪 911 Carrera GTS −4 万）；`shops.py` / `maps.py` 补充 3 个店名和颜色「イングリッシュホワイト」 |
| 2026-12-21 | 每日增量更新：767 台（新增 3、售出 5、调价 4）；Cornes Ferrari 页下架 Portofino M（Verde British Racing，3,150 万），新上 Portofino M（Cornes 芝，2023，Rosso Fiorano，2,880 万），这台此前以 Carsensor 车源收录，现按 Cornes 优先改为 Cornes 车源；/usedcar 页无变化；Carsensor 新增 911 Carrera 4 GTS（Lopelaio 练马，2024，Crayon）、911 Carrera S Cabriolet（Porsche Centre 川越，2025）；售出 World Star 静冈 4 台（Roma Spider、McLaren GT、911 Carrera GTS、911 Carrera 4 GTS）；调价 4 台（Bentley 札幌 3 台 −50 万～−108 万，Spectre（奈良）+330 万）；Goo-net 候选 1 台（横浜青叶 911 Carrera GTS）与 Carsensor 同车，不加入 |
| 2026-12-21 | 每日增量更新（第二次）：764 台（新增 12、售出 13、调价 10）；Cornes Ferrari 页新增 Roma Spider（Cornes 芝，2025，Bianco Avus），这台此前以 Carsensor 车源收录，现按 Cornes 优先改为 Cornes 车源；/usedcar 页下架 Black Badge Cullinan（RR 东京）；Carsensor 新增 296 GTS（Moderno Collezione 爱知，2025）、Urus（TAX 南堺，2022，Purple）、Levante GT Hybrid ×2（Maserati 目黑 / 江东）、911 Turbo S（Royce 千叶）、911 Carrera 4 GTS Cabriolet（Porsche Centre 调布），earthgallery 的 911 Targa 4 GTS 由 Goo-net 改为 Carsensor 车源；Goo-net 新增 Portofino M（Cornes 芝，Verde British Racing，Cornes 官网昨天已下架但 Goo-net 仍刊登）、Continental GT Azure（EDGE 茨木）、Flying Spur（Bentley 札幌，Carsensor 今天已下架）、911 Carrera（Auto Dealer Tokyo，2026），其余 8 台候选重复或左舵；售出 Black Badge Cullinan、Carsensor 8 台（Flying Spur Mulliner 札幌、Ghibli GT Hybrid / Grecale Trofeo（Maserati 神户）、911 ×5）及 Goo-net 4 台（Urus SE ×2 Lamborghini 麻布、911 GT3 LEAP DESIGN、Grecale PANTAS!）；调价 10 台（911 Targa 4 GTS URBAN GARAGE −100 万、MC20 Cielo −70 万、Bentley 札幌 2 台回调 +50 / +90 万等）；`shops.py` / `maps.py` 补充 5 个店名和 2 个颜色 |
| 2026-12-22 | 每日增量更新：764 台（新增 5、售出 4、调价 3）；Cornes 两个页面无变化；Carsensor 新增 Black Badge Cullinan（RR 东京，2023，English White：昨天已从 Cornes 官网下架，但 Carsensor 仍在刊登，所以按 Carsensor 车源收录）、Bentayga S（Bentley 东京，2023）、Grecale GT 和 Ghibli Modena（Maserati 名古屋 Inter），Auto Dealer Tokyo 的 911 Carrera 由 Goo-net 改为 Carsensor 车源；售出 Grecale Trofeo（Maserati 江东）、Grecale（Maserati 仙台）、Artura Spider（Sanko Airport）、911 Carrera GTS（Porsche Centre 新潟）；调价 3 台（Grecale GT 江东 −45 万、Ghibli Modena 仙台 −40 万、Urus SE 松山 −50 万）；Goo-net 候选 3 台均与 Carsensor 重复 |
| 2026-12-22 | 每日增量更新（第二次）：763 台（新增 4、售出 4、调价 2）；Cornes Ferrari 页无变化，/usedcar 页下架 Continental GT Speed（Bentley 东京，2022）；Carsensor 新增 Continental GT Speed（bond cars 葛饰，2025）、911 Carrera（ACL 津，2025），Porsche Centre 港未来的 911 Carrera GTS（Lugano Blue）转到 Porsche Centre 湘南重新上架；Goo-net 新增 Urus S（Azzurre Motoring Exotics 爱知，2024，Bianco Monocerus），另 2 台候选与 Carsensor 重复、1 台左舵排除；售出 Artura（McLaren 广岛）、911 GT3 Touring 和 911 Carrera S Cabriolet（Porsche Centre 港未来）；调价 2 台（Purosangue SKY 麻布 −150 万，Goo-net 911 Carrera T（OK 自动车）由价格面议改为 1,795 万）；`shops.py` 新增店名「bond cars KATSUSHIKA」 |
| 2026-12-23 | 每日增量更新：764 台（新增 4、售出 3、调价 1）；Cornes 两个页面无变化；Carsensor 新增 Grecale Modena（Gullwing 今治，2023）及 Porsche Centre 横浜青叶 3 台（911 GT3 Touring 2026 / Targa 4S 2024 / Turbo S 2024），Porsche Centre 高轮的 911 Carrera GTS 由 Goo-net 改为 Carsensor 车源；售出 911 Carrera（Porsche Centre 札幌）、911 Carrera T（中大阪）、911 Carrera（港未来）；调价 1 台（Goo-net 911 Carrera Cabriolet Liberala 千叶 +6.2 万），另 Maserati 认定车约 40 台仅总价微调（−0.4 万左右）；Goo-net 无新候选；`shops.py` 新增店名「ガルウィング」 |
| 2026-12-24 | 每日增量更新：765 台（新增 9、售出 8、调价 16）；12-24 0 点定时任务启动时未连上浏览器，跳过一次，本次为当天首次更新；Cornes /usedcar 页新增 Cullinan Series II（RR 大阪，2025，Emperador Truffle，6,450 万），Ferrari 页无变化；Carsensor 新增 Roma（SKY TIMELESS 福冈，2024）及 911 ×6（Targa 4 GTS 柏之叶、Carrera S 滨田山 / 神户、Carrera T 6MT Top Rank 西宫、Turbo MID G735、Carrera Cabriolet 鹿儿岛）；Lopelaio 练马的 911 Carrera GTS 标题写明左舵，不收录；Goo-net 新增 Bentayga Azure（Scuderia Hakata 福冈，2025），其余 7 台候选与 Carsensor 重复、1 台左舵；售出 Phantom（RR 福冈）、Grecale GT（Yanase 横浜）、Grecale Modena（MID 北见）、Ghibli GT Hybrid（Maserati 目黑）、911 Carrera S（Lopelaio 埼玉）、911 Targa 4（滨田山）、911 GT3 Touring（横浜青叶）及 Goo-net 的 Flying Spur（Bentley 札幌）；调价 16 台（Maserati 认定车 13 台 −5 万～−89 万为主，Portofino M TAX 泉北 −58 万）；`shops.py` 补充 3 个店名；分享页 `c/` 随之新增 9 个、删除 8 个 |
| 2026-12-24 | 每日增量更新（第二次）：767 台（新增 10、售出 8、调价 6）；Cornes /usedcar 页新增 Bentayga Azure（Bentley 大阪，2023，Magnetic），Continental GT Speed（Bentley 东京）−150 万、Flying Spur Azure（Bentley 东京）−180 万，Ferrari 页无变化；Carsensor 新增 Cullinan Series II（RR 横浜，2025，Chartreuse）、911 Carrera ×2（Aperta 名古屋 / SKiD LOW 品川）、911 Carrera T 6MT（Porsche Centre 札幌），World Star 的 Roma Spider、McLaren GT、911 Carrera 4 GTS（12-21 下架）重新上架；Goo-net 新增 Revuelto（东京自动车 BIG 野田，2026，7,800 万）和 Grecale GT（Yanase 横浜，Carsensor 昨天已下架），Bentley 东京 2 台与 Cornes 同车不加入；售出 Purosangue（Belmond 岐阜）、Urus SE（Lamborghini 麻布）、Levante Modena S（广岛）、911 ×4（京都 / ACL / Light Timer / Lopelaio 练马）及 Goo-net 的 Roma（MID 札幌）；调价另有 4 台 Carsensor（CPL Grecale GT +50 万、G Class 2 台 −14 万 / −20 万、Bentayga EWB −20 万）；`shops.py` / `maps.py` 补充 3 个店名和颜色「シャルトリューズ」；分享页 `c/` 新增 10 个、删除 8 个 |
| 2026-12-25 | 每日增量更新：768 台（新增 4、售出 3、调价 4）；Cornes /usedcar 页 RHD Huracán Sterrato（Lamborghini 芝，2024）下架，Ferrari 页无变化；Carsensor 新增 Bentayga Azure（Bentley 福冈，2024，Arctica）、Grecale Modena（Maserati 名古屋 Inter，2024）、911 Carrera GTS（Porsche Centre 京都，2026）；Scuderia 博多的 Bentayga Azure 已在 Carsensor 刊登，来源由 Goo-net 改为 Carsensor；Goo-net 新增 911 Carrera GTS（World Star 静冈，2023，Crayon），另一台 Yanase 横浜 Grecale GT（2025）与 Carsensor 同车不加入；售出 911 Carrera 4S Cabriolet（Takepower 爱知）及 Goo-net 的 Grecale GT（Yanase 横浜，2023）；调价 4 台（Grecale Trofeo / Grecale GT −5 万，Grecale Modena 与 Roma 仅支付总额微调）；3 台 Carsensor 车价格改为 0（保留原价）；`maps.py` 修正 Bentley 车型判定（「マリナーオプションペイント」不再误判为 Mulliner）并新增颜色「アークティカ」，`shops.py` 补充 World Star 静冈店名；分享页 `c/` 同步更新 |
| 2026-12-26 | 每日增量更新：771 台（新增 15、售出 12、调价 16）；12-26 0:00 那次因 Mac 未连接而跳过；Cornes Ferrari 页下架 Roma Spider（芝，2025）和 Roma（芝，2022），/usedcar 页新增 Continental GT Mulliner（Bentley 大阪，2025，Extreme Silver）和 Flying Spur Hybrid（Bentley 东京，2022，Meteor），下架 Huracán Tecnica（Lamborghini 芝）；Carsensor 新增 GranTurismo Modena（Shinoda，2025）、Grecale Trofeo ×2（江东 / 京都）、Grecale GT（京都）及 7 台 911（Porsche Centre 名古屋 Carrera GTS ×2 与 GT3 Touring、滋贺 GT3、Lopelaio 埼玉 Carrera GTS、北大阪 Carrera S、Auto Gallery 大阪 Carrera Cabriolet）；Goo-net 新增 296 GTB（RHAPSODY ONE 神户，2024）和 Huracán（Lamborghini 芝，2024，Oro Elios，即 12-25 Cornes 下架的车架号末三位 697 那台），另有 11 台候选与 Carsensor/Cornes 同车不加入；售出 Ghibli GT Hybrid、Ghibli Modena、Grecale Modena 及 5 台 911（Carsensor），Goo-net 的 911 Carrera T（港未来）、GT3 Touring（Lopelaio 练马）；调价 16 台均为 Carsensor 降价（911 Carrera GTS 京都 −132 万、Black Badge Cullinan −100 万、Roma Spider −100 万、Flying Spur Azure −90 万等）；`maps.py` / `shops.py` 补充颜色「ムーンライトグレーマット」和店名 Auto Gallery 大阪；分享页 `c/` 同步更新 |

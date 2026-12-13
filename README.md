# WARMGLOW — 日本右舵超跑车源展示网页

面向马来西亚客户（主要在 iPad 上演示）的静态车辆展示网站。汇总 Cornes Motors 与 Carsensor 上的右舵高端车源，提供筛选、精选推荐与车辆详情。

- 线上地址：https://doogod.github.io/warmglowvehicle/
- 托管：GitHub Pages（`main` 分支，根目录 `/`）
- 网页为单文件：`index.html`（数据内嵌，图片直接引用来源网站的原图地址）
- 最近一次数据更新：2026-12-13

---

## 1. 数据范围（需求）

| 项目 | 规则 |
|---|---|
| 数据来源 | Cornes Motors 官网 `cornesmotors.com/usedcar/`（Bentley / Lamborghini / Rolls-Royce）与 `/usedcar/ferrari`；Carsensor `carsensor.net`（全国经销商） |
| 品牌 | Ferrari、Lamborghini、Rolls-Royce、Porsche、Bentley、Maserati、McLaren |
| Porsche | **只收录 911**（Carsensor 车系 911 / 911 カブリオレ / 911 ダカール，含 Targa、GT3、Turbo 等）。网页车型筛选细分为：911 Carrera（Carrera / S / 4 / 4S / T）、911 GTS（Carrera GTS / Carrera 4 GTS）、911 GT3（含 Touring、RS）、911 GT2 RS、911 Turbo（含 Turbo S、Turbo Cabriolet）、911 Special（Dakar、S/T、Sport Classic、50 Years）、911 Cabriolet、911 Targa；某组暂无车时不显示该按钮 |
| 方向盘 | 仅右舵（Cornes：`handlePosition = 右`；Carsensor：搜索条件 `ST=R`） |
| 年份 | 首次登记 2022 年及以后（Carsensor：`YMIN=2022`） |
| 马来西亚进口规则 | 马来西亚只允许登记满 12 个月的二手车进口。我们可先购买并暂放日本等待满一年，因此：<br>• 登记 ≥ 12 个月：标「可立即进口」<br>• 登记 6–12 个月：保留，标「需在日本等待」及可进口月份（登记月 + 12 个月）<br>• 登记 < 6 个月：暂不显示<br>规则在网页中按**打开当天日期**动态计算，车辆满 6 个月后自动出现 |
| 去重 | Cornes 自家车辆同时挂在 Carsensor 上时只保留一条（Cornes 官网数据优先）。匹配条件：品牌 + 车架号末三位 + 登记年份，且 Carsensor 店铺属于 Cornes 系展厅 |
| 左右舵冲突 | 同一车架号在 Carsensor 标右舵、Cornes 官网标左舵时，仍收录，但详情页提示「请确认」，且不进入精选 |
| 车型识别 | 型号名称含版本（如 911 Carrera 4 GTS Cabriolet、Urus Performante、Huracán Tecnica、Roma Spider）。Carsensor 按车系 + 标题解析（`tools/maps.py`），Lamborghini 区分 Urus / Urus S / SE / Performante、Huracán EVO / EVO Spyder / Tecnica / STO / Sterrato、Revuelto、Temerario |
| 新车源判断 | 每次更新与上一版的车源编号（Cornes `sfid` / Carsensor `AU…` 编号）对比：新出现的记录首次出现日期 `first`，近 2 天（今天/昨天）新上架的标「新 / NEW」并在推荐排序中置顶；已下架的删除 |

### Carsensor 品牌代码
`FE` Ferrari · `LG` Lamborghini · `RR` Rolls-Royce · `PO` Porsche（911 车系：`s001`、`s002`、`s027`） · `BE` Bentley · `MS` Maserati · `ML` McLaren

搜索地址格式：`https://www.carsensor.net/usedcar/search.php?STID=CS210610&BRDC={代码}&YMIN=2022&ST=R`，翻页 `…/usedcar/b{代码}/index{N}.html?YMIN=2022&ST=R`

---

## 2. 页面功能（需求）

### 通用
- 网站名称 **WARMGLOW**，使用公司 logo（橙金渐变 `#f38c47 → #ffc957`），暗色暖光风格
- 默认语言**英文**，右上角可切换**中文**
- 已删除：顶部 hero banner、车辆统计区
- 列表每次显示 48 台，底部「加载更多」

### 品牌筛选
- 8 个按钮：全部品牌 + 7 个品牌，类似 Cornes 官网的品牌卡片
- 每个按钮：品牌 logo、品牌名、产地、车辆数、半透明 logo 水印、品牌色光晕；「全部品牌」按钮使用 WARMGLOW logo
- **暂时不使用车辆照片作为按钮背景**（已去掉）
- 品牌按钮使用 7 个品牌 logo（`assets/logos/`，来源 filippofilip95/car-logos-dataset），统一处理成暖象牙色单色版本，按钮左上角显示，右下角为极淡的水印；路径在 `index.html` 的 `BRAND_LOGOS`。logo 为各品牌商标，仅用于标示车辆品牌

### 其他筛选
- **精选**：全部车辆 / ★ WARMGLOW 精选 / 按标签（同车型首选、超值、价格合理、低里程、准新车、Cornes 认证、稀有）
- **车型**：选中品牌后出现该品牌的车型系列（Porsche 911 细分见第 1 节）
- **马来西亚进口**：全部 / 可立即进口 / 需在日本等待
- **来源**：全部 / Cornes Motors / Carsensor / 近 2 天新上架
- **排序**：**推荐排序（默认，近 2 天新上架的车排最前，见第 3 节）**、登记日期最新、登记日期最早、价格低→高、价格高→低、里程最少
- **汇率**：1 JPY = X MYR，默认 `0.0258`（约值，可在页面修改，记忆在浏览器本地）

### 车辆卡片
- 照片左上：登记年月；其下「新 / NEW」标签（近 2 天新上架）
- 照片右上：★ 精选（**不显示来源**，来源只在详情页和来源筛选中体现）
- 照片左下：需在日本等待进口时显示可进口月份
- 照片下方：车型名、精选标签、里程、外观色、所在地、税前日元价、税前马币价

### 详情页
- **上下排列**：照片在上（4:3 画框、居中、两侧留白、圆角，照片铺满画框不留灰边；高度约占屏幕 68%（竖屏约 54%），下方缩略图和车辆信息可直接露出；完整原图在「查看大图」中），缩略图在下，车辆信息在最下（宽屏分左右两栏：价格 / 参数）
- 照片：左右滑动切换——照片跟手移动，松手后滑到下一张或回弹（滑动超过约 1/5 宽度或快速轻扫即翻页），前后相邻照片预先加载，翻页时不闪白；上下拖动仍可滚动页面；箭头按钮、键盘左右键同样带滑动动画，点缩略图则快速淡入切换。点击照片或「⤢ 查看大图」按钮进入全屏大图（同样可滑动），点空白处或 × / Esc 关闭
- 显示内容：
  - 车辆型号名称（含版本，如 911 Carrera 4 GTS Cabriolet）
  - 车辆图片（来源页面上的全部照片，含内饰；Carsensor 常见 30–50 张，Cornes 常见 40–55 张）
  - **税前日元价**（= 含税标价 ÷ 1.1，出口买家通常按此价支付）
  - **税前价换算马币**
  - **含税日元价**（日本标价含 10% 消费税）
  - 支付总额（含手续费）
  - 里程
  - **登记年月**（月份缺失时用车检月份，并注明「月份取自车检」）
  - 外观颜色、内饰颜色
  - 马来西亚进口状态、方向盘、车检到期、排量、变速箱、展厅/经销商（英文）
  - 精选理由（比预期价格高/低多少、对比了多少台同款）
  - 原始页面链接（Cornes 或 Carsensor）
- 价格面议（応談）的车显示「价格面议」，按价格排序时排最后

### iPad / 触屏适配
- 所有按钮触控面积 ≥ 44px；输入框字号 16px（避免 iOS 自动放大）
- 触屏无悬停效果，按下有缩放反馈；去除双击放大延迟
- 适配刘海与底部安全区；支持「添加到主屏幕」全屏使用（`apple-touch-icon.png`）
- 已在 820×1180、1180×820、744×1133、390×844、1440×900 下检查，无横向溢出

---

## 3. 精选（WARMGLOW Picks）方法

1. 按车型系列分组（如 911 Carrera、911 GTS、911 GT3、911 Turbo、911 Cabriolet、Roma Spider、Urus、Grecale、Artura…）
2. 每个系列内，对税前价格取对数，用 **版本（固定效应）+ 年份 + log(里程)** 做岭回归，得到每台车的「预期价格」；样本少于 4 台时用中位数
3. 偏差 = 实际税前价 ÷ 预期价 − 1（负数 = 比市场便宜）
4. 每个系列分配 1–3 个名额（`round(√n × 0.32)`，至少 1、至多 3），保证**每个车型都有精选**
5. 排序分数 = −偏差×100，加分：里程 ≤ 1,000 km（+2）、Cornes 车源（+1.5）、已可进口（+1）；扣分：里程 > 25,000 km（−2）、> 40,000 km（−4）
6. 只从「登记满 6 个月、无左右舵冲突」的车中挑选
7. 当前共 51 台（37 个车型系列，原需求「约 30 台，无需严格」；911 细分后由 46 台增至 51 台）

标签规则：同车型首选（系列第 1 名）、超值（偏差 ≤ −5% 且同系列 ≥ 3 台）、价格合理（−5% ~ +2%）、低里程（≤ 1,000 km）、准新车（≤ 300 km）、Cornes 认证（Cornes 车源）、稀有（同系列 ≤ 2 台）

「市场」指本次抓取的全部日本右舵在售车，不含成交数据。

### 推荐排序（默认排序）
`picks.py` 为每台车计算一个相对分数（只用于排序，不显示），写入 `data/rec.json`，由 `emit.py` 作为 DATA 第 22 列输出：
- 品牌权重：Ferrari / Lamborghini +3、Rolls-Royce +1.6、McLaren +1.2、Bentley +1、Porsche +0.6、Maserati 0
- 价格：+1.5 × log10(含税价 ÷ 1000 万日元)，越贵越靠前；价格面议用同车型中位价
- 性价比：+6 × 相对市场的折扣（上限 ±25%），比预期价便宜越多越靠前
- 加减分：WARMGLOW 精选 +0.4；需在日本等待进口 −0.2；左右舵冲突 −1
- 登记日期：登记越早越靠前（马来西亚进口税按车龄折算，越早的车税越低），每满 1 年 +0.3，上限 +1.2（满 4 年）；只有登记年份时按当年 12 月算
- 新上架：`data/cars.json` 为每台车记录首次出现日期 `first`（马来西亚日期）。今天或昨天首次出现的车 +10（整体排在最前，带「新 / NEW」标签），之后第 2–6 天加分逐日递减（+1.5 → +0.3），第 7 天起不再加分。2026-11-21 已在售的车 `first` 记为 2026-11-21

---

## 4. 已知限制

- Carsensor 没有内饰颜色字段，大多数 Carsensor 车辆显示「未标注」
- Carsensor 只提供登记年份，月份由车检月份推算（新车首次车检为 3 年后）
- 少数 Carsensor 车辆本身只上传了 1–3 张照片
- 约 29 台价格面议
- 车架号只有末三位，去重存在极小概率误判（如两台 2025 年 296 GTS 末三位同为 904，但颜色、价格不同，均保留）
- 图片直接引用来源网站地址：在 Claude 应用的文件预览中不会显示，需在浏览器或线上地址打开；来源网站下架后图片会失效
- 汇率为约值，需按实际调整

---

## 5. 数据更新流程

抓取需要在 Claude 桌面应用的内置浏览器（或 Chrome 插件）中执行，云端环境无法直接访问 Cornes / Carsensor。脚本在 `tools/scrape/`，粘贴到对应网站页面的控制台执行。

### 5.1 原则：每天增量、低频访问
- 每次请求之间随机间隔 3–7 秒；遇到 HTTP 403 / 429 或验证码页面立即停止，不重试
- 每天只读**列表页**（Carsensor 约 25–30 页 + Cornes 2 个页面），据此判断新上架 / 已售出 / 调价
- 只对**新上架**的车打开详情页（通常每天 5–20 台）
- 全量详情刷新（照片、价格校对）每周或每月一次即可，约 1 小时
- 车源状态保存在 `data/cars.json`（每行一台车），是增量比对的基准，每次更新都要提交

### 5.2 每日步骤
1. **Carsensor**（在任意 carsensor.net 页面）：粘贴 `tools/scrape/carsensor.js`，运行 `await WG.csListAll()`，把 `WG.dumpList()` 保存为 `data/scrape/cs_list.json`
2. **Cornes**（分别在 `/usedcar` 与 `/usedcar/ferrari`）：粘贴 `tools/scrape/cornes.js`，运行 `await WG.cornesLoadAll()`，把 `WG.cornesDump()` 保存为 `data/scrape/cornes_page_main.json` / `cornes_page_ferrari.json`
3. `cd tools && python3 build.py todo` → 列出需要抓详情的新车
4. 浏览器中：Carsensor `await WG.csDetails([...])` → `WG.dumpFull()` 保存为 `data/scrape/cs_detail.json`；Cornes `await WG.cornesGallery([...])` → `WG.dumpGal()` 保存为 `data/scrape/cornes_gal.json`
5. `python3 build.py && python3 picks.py && python3 emit.py YYYY-MM-DD`（马来西亚当天日期）
   - `build.py`：合并、翻译、去重、记录首次出现日期 `first` 并标记 NEW（近 2 天）、删除已售、重算 911 车型分组 → `data/cars.json`、`data/data.json`；日期默认取马来西亚时间，可用环境变量 `WG_DATE=YYYY-MM-DD` 指定
   - `picks.py`：计算精选和推荐排序分数 → `data/picks.json`、`data/rec.json`
   - `emit.py`：写入 `index.html` 的 `PICKS` / `DATA` 两行，并更新页脚和本文件的「最近更新」日期
   - 检查：总数比上次减少超过 15%，或输出 `WARNING`（缺详情），说明抓取不完整，不要推送
6. 在第 7 节追加一行更新记录，提交并推送到 `main`（`data/scrape/` 不提交），GitHub Pages 约 1–2 分钟后生效

省流技巧：
- Cornes 两个页面的右舵车（`sfid` + 价格）与 `data/cars.json` 完全一致时，可以不写 `cornes_page_*.json`，`build.py` 会沿用上一版 Cornes 数据
- Carsensor 列表中不在 `cars.json` 里的车，很多是 Cornes 自家车（本体价、总额与某台 Cornes 车完全相同）或左舵车，它们最终会被去重/过滤；价格与 Cornes 车完全一致的可以从 `cs_list.json` 中剔除，不必抓详情页

### 5.3 全量刷新（每周/每月）
同上，但第 4 步对**所有**车执行：Carsensor `WG.csDetails(WG.list.map(x => x.id))`，分批用 `WG.dumpCompact(ids)` 导出（只含照片、车架号、方向盘、价格）；Cornes `WG.cornesGallery()`（不带参数 = 本页全部右舵车）。

## 6. 文件结构

```
index.html             网页（含样式、脚本、数据）
apple-touch-icon.png   iPad「添加到主屏幕」图标
.nojekyll              GitHub Pages 直接发布静态文件
README.md              本文件
data/
  cars.json            当前车源状态（增量比对基准，每行一台）
  data.json, picks.json 中间结果
  scrape/              每次抓取的原始数据（不提交）
tools/
  scrape/carsensor.js  Carsensor 抓取脚本（列表页 / 详情页）
  scrape/cornes.js     Cornes 抓取脚本（列表 / 全部照片）
  build.py             增量合并、翻译、去重、标记新车源、删除已售；`build.py todo` 列出待抓详情
  maps.py              车型/版本解析、颜色与地名翻译
  shops.py             经销商名称英文对照
  picks.py             精选计算
  emit.py              写入 index.html 并更新日期
  common.py            路径与读写工具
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

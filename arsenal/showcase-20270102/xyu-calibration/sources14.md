# 新余学院 V14 · 公开资料离线档案

本轮把校准所需的观测值、配准基准和复核结果固定在本地。打开 06 可离线查看地形和五期卫星图。在地图选一点，按“从此测距”，再点另一处即可读取模型平距和高差。点“放大 3×”放大选点附近，点楼对可切换到另一片区。外部链接用于查出处，模型构建和查图无需联网。

## 数据索引

| 目录 | 内容 | 使用限制 |
| --- | --- | --- |
| raster | 5 幅 Sentinel-2 真彩色 GeoTIFF，UTM 50N，EPSG 32650 | 每像元 10 米，只用于分辨大尺度地物和屋顶亮带 |
| vector | 7 个 WGS84 GeoJSON 图层，坐标顺序为经度、纬度 | CMAB、GBA 保留各自的原始偏移。XYU14 是拟合结果 |
| tables | 建筑中心、南北轴距、边距、地形分区、激光质量与屋顶断面 | 小数便于复算，不能当作实地误差 |
| inputs | 校园范围的原始数值子集、控制点、选择清单及各景索引 | 04 工程包内含相应复算脚本 |
| SHA256.json | 每件资料的摘要 | 对解压后的对应文件校验 |

- references.md 汇总校方田径场、图书馆、宿舍和食堂依据。dorm14.md 对照新公寓的屋顶横纵亮带。wings13.md 与 height-sources.md 记录旧版基线。laser14.md 给出 ICESat-2 轨段和筛查。gedi-v3-audit.md 记录 7 条异常高程的排除原因。
- changes14.csv 的“V12”和“总变化”便于回看原始调整，V13、V14 两列给出本轮前后值。X1、Z1、X2、Z2 是两块主翼屋顶矩形最近边的模型坐标。轴距为 Z 方向投影，边距会受楼翼角度和屋檐影响。它们都不能直接代替地面外墙净距。横跨多个楼体的楼对也不代表能直线通过。
- 模型原点以原项目底图像素 (502, 1302) 为准，X 东、Z 南，每像素 0.691 模型米。用 3 处 OSM 轮廓中心在 UTM 50N 做相似配准，推得底图约 0.69139 米每像素。这个比例接近 1∶1，三个点也用于配准，无法独立证明全校精度。

## 影像与楼体

1. [Zhang、Zhao、Long (2025) CMAB](https://doi.org/10.6084/m9.figshare.27992417.v2)，[方法论文](https://doi.org/10.1038/s41597-025-04730-5)。从 [CMAB 分省镜像](https://huggingface.co/datasets/DannHiroaki/China-Building-Footprints-CMAB-Mirror/tree/54a422e56d7a41fad2b9028710b58d717bead9cd/jiangxi) 的 processed_569_20211218_all 读取 EPSG 3857 轮廓。仅保留漫游框内面积达到 60 平方米的 64 个对象，转换为本地坐标，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 提供。年份取自文件名。模型预测楼高仅作对照。原 SHP 的 SHA-256 为 d5780b0ae368f144cca9202a8cbc7deade08aab1ada26032fe1a6b4f4458fe1b。
2. [GlobalBuildingAtlas](https://doi.org/10.14459/2025mp1782307)，Zhu 等 (2025)，20 个 GBA.Polygon 轮廓由 Planet 影像提取，按 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) 提供。[CBRA 2021](https://doi.org/10.5281/zenodo.7861676)，Liu、Tang、Feng、Lyu (2023)，2.5 米屋顶分割，按 CC BY 4.0 提供。两者均裁切并提取主翼断面。
3. Contains modified Copernicus Sentinel data (2026)。[Earth Search](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a) 的 T50RLR 2026 年 8 月 1 日、10 月 7 日、10 月 10 日、11 月 29 日、12 月 26 日共五景。保留原始 10 米格点，左上角坐标为 (301570, 3084380)，每景 136 × 156 像元。scenes14.json 记录原文件地址、数据块区间和摘要。前三景为本轮新增，后两景复用旧档。在线 Esri 原始影像未打包，只保留来源日期索引。
4. 覆盖 27 个旧楼体的 CMAB 切片中，24 个南北向主翼通过筛查，形成 21 组有效楼对。沿每个长轴取 31 个位置，排除跨度异常、跨连廊和有效截面不足的记录，用中位数降低异常边缘的影响。对同一景的相对间隔做比较，避免把整景偏移加给每栋楼。17 组楼对至少有三期卫星亮带可比。结合既有 GBA、CBRA 和 V13 中心，以加权最小二乘估算并限制单栋位移。文 E 保留既有实景定位。7 组仍低可信。
5. 参与拟合的平均绝对差，按 GBA 27 组、CBRA 18 组、CMAB 21 组、至少三景亮带 17 组统计，依次从 1.70、1.65、2.10、2.28 米变为 1.68、1.50、1.85、2.26 米。不是独立测量精度。不同组共享楼体，部分影像也有关联。

## 高程及边界

- [NASA ICESat-2 ATL08 V7](https://nsidc.org/data/atl08/versions/7) 共 50 个轨段，其中 13 个开阔地候选点参与地形微调。相对标高沿用 V13 的基准变换。半径 25 米内加权，残差截断至 ±1.5 米，保留人工固定平台。与原场相比最大变化约 0.381 米。原 [NASA GEDI L2A V002](https://doi.org/10.5067/GEDI/GEDI02_A.002) 36 点中 18 点用于地形。近楼点、质量异常及高差异常不用于拟合。
- 地形以 [FABDEM V1-2](https://doi.org/10.5523/bris.s5hqmjcdj8yo2ibzi9b4ew3sn) 为基底，© University of Bristol，Neal、Hawker 等，按 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 提供衍生地形。平面控制 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，ODbL 1.0。Produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA, all rights reserved.
- [校方档案目录](https://dagnew.xyc.edu.cn/info/1177/1680.htm) 有总体规划与地形测量材料线索，本轮未取得图纸或公开下载文件。精确复核优先看文 C/D、第一实验楼、新公寓体量、图书馆西北坡折和南北运动区高程。需要新增有尺度的竣工资料或独立实测控制才能验收精度。已收的公开数据可直接复用。

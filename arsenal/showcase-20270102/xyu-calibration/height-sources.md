# 高程校核 · 新余学院 V13

## 哪些地方得到了补充证据

- 现有地形仍采用约 30 米 FABDEM 估建。校内新取得的轨道激光是离散足印，无法组成逐栋连续裸地高程图。
- 2022 年的候选轨段在漫游矩形内筛出 36 个 GEDI 最低回波模态点，其中 5 个靠近旧模型的建筑框，保留记录并从相对趋势拟合中排除。剩余 31 个的局部中位配准偏移为 +7.43 米。28 个点配准后与 FABDEM 的邻域中位数相差不超过 3 米，另 3 个待核。此值是两套数据的吻合程度，包含同批配准影响，不能作为地面测绘误差。
- 北篮球场及北侧边界附近的两次激光回波分别为 77.36 和 77.31 米椭球高，沿轨相隔约 57 模型米。按上述偏移和模型零点 81.38 米估算，相对标高约 +3.41 和 +3.36 米，与 V12 的 +3.62 米平台同向。没有充分证据支持按分米调整场地。
- 另将 Mapzen Skadi 瓦片与 GLO-30、FABDEM 对齐，比较 24 个区域。各自以雁栖湖参考区的格点中位数归零，剩余 23 区有 19 区的 FABDEM 与 Mapzen 高低方向相同。北操场、1 至 3 栋、体育馆区、卫健学院区存在差异。Mapzen 在本区使用的历史地表资料可能在校园改建前取得，屋顶和植被也会影响这些格点。GLO-30 是 FABDEM 的上游数据，二者不能算两次独立验证。

## 方法和复算

1. 从 OpenEarthPoints 的公开分区 lon=110、lat=25、year=2019 到 2023 读取 Parquet 索引，选择经纬度包围框命中、轨段纬度端点距离 27.86° 小于 0.018° 的候选行组。2022 年第 8、309、310、479 行组有命中记录。该筛选仅用于限定下载量，可能遗漏其他轨段。下载子集保留原始整数编码，未使用相对冠层高度列或不完全精确的光斑编号。
2. 按 OpenEarthPoints 的内部字段定义，将 elev_lowestmode 乘 0.01 转为米，sensitivity 乘 0.0001。依照原控制点在 UTM 50N 与模型之间换算。邻近楼体判别采用基线模型大面积阻挡框和主楼近似边界，按 18 米范围筛查。该半径为本次模型筛查假设。尚未逐点核验原始波形、质量标志、树冠和拍摄日期的地表变化。
3. 每个点取最近四个 FABDEM 格点的中位数。使用楼体筛查后各点的 FABDEM 中位值减去 GEDI 读数，所有差值取中位数作为本地相对偏移。偏移包含垂直基准差、地物与配准偏差，只应用于本批校内样点。绝对椭球高和模型相对米数无法直接比较。
4. Skadi N27E114.hgt.gz 按 3601 × 3601 个大端有符号 16 位整数解码，取零起始行 477 至 518、列 3552 至 3586，与已有同经纬度格点配准。原文件 SHA-256 为 0e12c077e77a98e66fcc3f2817cf675b09b800ece40c2ead7bc4b2fcc81ad324。分区表比较同一采样位置的地形基面，不另加原有建筑、台阶或图书馆附加台地。
5. 在工程根目录执行 `python relief.py`、`python survey/areas.py .`、`python survey/gedi-audit.py .`。读取 survey 内的 plot.json、skadi.csv、raw_gedi.csv、utm.py 和 controls.json。输出 elevation-zones.csv 和 gedi-check.csv。需 Python 与 NumPy。

## 数据来源

- [NASA GEDI L2A V002](https://doi.org/10.5067/GEDI/GEDI02_A.002)，Dubayah 等，经 [OpenEarthPoints](https://github.com/joheisig/OpenEarthPoints) / OpenGeoHub 的 GEDI-ARD L2 v002 公开分区，版本 v20240614。
- [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 及[原始来源说明](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md)，[Skadi N27E114](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N27/N27E114.hgt.gz)。SRTM 来源为 NASA、NGA 及 USGS。
- [FABDEM V1-2](https://doi.org/10.5523/bris.s5hqmjcdj8yo2ibzi9b4ew3sn)，© University of Bristol，Neal、Hawker 等，衍生地形按 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 提供。
- Produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA, all rights reserved. 控制点 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，ODbL 1.0。

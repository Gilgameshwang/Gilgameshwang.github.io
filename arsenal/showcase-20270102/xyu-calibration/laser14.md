# 西侧沿轨激光高程核对

来源为 [NASA NSIDC 的 ATLAS/ICESat-2 L3A Land and Vegetation Height V7](https://doi.org/10.5067/ATLAS/ATL08.007)。取自 [Open-Earth-Monitor / GlobalEarthPoint](https://github.com/Open-Earth-Monitor/GlobalEarthPoint/tree/main/ICESat-2_ATL08_v7) 整理发布的 OpenLandMap 数据，字段说明见 [ATL08 v7 列表](https://github.com/Open-Earth-Monitor/GlobalEarthPoint/blob/main/ICESat-2_ATL08_v7/olm_column_table.md)。

## 这条轨迹能核对什么

- 读取 2018-10-14 至 2026-07-20 产品内经度 110° 至 115°、纬度 25° 至 30° 瓦片的 9 个年份分区，索引命中 114.9869° 至 114.99583°、27.8565° 至 27.867° 窗口的 113 个行组。只有 [2024 年分区](https://s3.opengeohub.org/global/glidar/icesat-ard/atl08v007/atl08v7.icesat_20181014_20260720_go_epsg.4326_v20261104/lon=110/lat=25/year=2024/lon_110_lat_25_year_2024_icesat-2_atl08.parquet) 的第 4 行组（零起算）在模型内含有效记录。共 50 条，取自 2024-12-31 的同一条强波束轨段，沿校西侧从后山、实训区、第一实验楼一带向南。沿轨中心大致相隔 20 米，中间存在缺段。沿线经过建筑的读数可能混入屋顶和树冠。
- 对每个分段采用 h_te_best_fit_20m 地形拟合椭球高，沿用 V13 GEDI 与 FABDEM 配准的局部偏移 +7.43 米，再减去模型零点 81.38 米。近似结果供相对趋势判断。偏移包含基准及地形差，未经当地水准点或大地水准面独立改正。飞机或卫星测高拟合值不能直接等同于地面水准测量值。
- 50 条按优先级互斥标识。距原模型楼体框不足 18 米的 12 条为 building，另有 24 条地形等质量标志异常为 flag。剩下的 14 条中，1 条与局部 FABDEM 中位数相差大于 3 米，记为 review。其余 13 条记 open，是可作小权重约束的候选，均位于校园西南侧，不能验证第一实验楼地坪。13 条的中位相对差为 −0.748 米，其中沿轨由模型 Z −210.65 米至 −91.34 米的 7 个候选点，首末两点高差约 −1.98 米。未对轨迹以外作全校推断。
- 18 米为项目自行设定的建筑距离筛选阈值。质量筛查要求 terrain_flg、layer_flag、dem_removal_flag 和 sat_flag 均为零，地面光子至少 6 个且 h_te_std_20m 不大于 0.4 米。云层字段 cloud_flag_atm 均为 1，原始值保留供复核。该筛查未复核逐光子波形，不能当作绝对精度证明。
- 另外，按 [OpenEarthPoints GEDI L2 V002](https://github.com/joheisig/OpenEarthPoints) 既有版本（2019-04-18 至 2023-03-16，v20240614）完整筛查该窗口内所有相交的 438 个经纬度行组，原始窗口有 37 条，投影后漫游范围内仍是 V13 的 36 条。未重复增加同源样本。

## 复算和字段

工程根目录运行 `python survey/laser-audit.py .`。需要 Python 和 NumPy，读取 survey 内 is2024.csv、plot.json、utm.py、controls.json 以及 src/model.json，输出 laser14.csv。is2024.csv 为原数据的校园子集。其 SHA-256 为 33b7034ad50c0de308c57463c77946cdbb3ed594031a0a21716eefc591696f28。

- x、z 为模型坐标，东正、南正。ellipsoid 为 20 米分段椭球高，rel 为配准后模型相对标高，base 为周围最近四个 FABDEM 样本的中位相对标高，diff 为 rel 减 base，单位均为米。
- status 为筛查标记，lon、lat 为 WGS84 经纬度。terrain_photons 为地面光子数，std 为该段地面光子高度离散度，gap 为到基线大楼体框的平面距离。
- 控制点 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，ODbL 1.0。高程参照 [FABDEM V1-2](https://doi.org/10.5523/bris.s5hqmjcdj8yo2ibzi9b4ew3sn)，© University of Bristol，Neal、Hawker 等，衍生地形按 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 提供。

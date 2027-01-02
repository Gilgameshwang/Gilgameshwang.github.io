# 追加核验 · 2024 至 2026 年 GEDI V003

从 [NASA GEDI L2A V003](https://doi.org/10.5067/GEDI/GEDI02_A.003) 经 [Open-Earth-Monitor / GlobalEarthPoint](https://github.com/Open-Earth-Monitor/GlobalEarthPoint/tree/main/GEDI02_v003) 重编的公开资料查询。版本为 olm.gedi_l2v003_20190418_20260510_v20261214，仅复核旧档案之后 2024 至 2026 三个分区。

以现有模型矩形查找相交行组，2024 年 18 组、2025 年 25 组、2026 年 8 组，均完成经纬度列核对。仅 [2025 年第 20 组](https://s3.opengeohub.org/global/glidar/olm.gedi_l2v003_20190418_20260510_v20261214/gedi_level2_v_25m_sg_20250101_20251231_go01..x290y115_epsg4326_v3.0.0_srl08.parquet) 有 7 条候选。按来源定义将 elev_lowestmode 乘以 0.01，得 3218.76 至 3299.18 米，与场地档案和其他高程数据的量级明显不符。上游的整数编码、原始波形或异常回波等原因未逐项判别，7 条全部排除。保留 g32025.csv 和 g3summary.csv 供复核，禁止直接并入地表。独立复算可用 python survey/g3-audit.py .，需同目录 laser-audit.py 及同一工程配准文件。

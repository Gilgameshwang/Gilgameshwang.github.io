# 27 组轴距的建筑轮廓校核

本表对应宿舍 01–14、文理楼各五个主翼及第一实验楼三个主翼，共 27 个建模单元。新公寓 15、16 栋不在该轮廓资料中，沿用上一版的双景亮带试调。表中的 X 向东、Z 向南，单位为模型米。

## 依据与局限

- 数据来自 Zhu, Xiao Xiang, Sining Chen, Fahong Zhang, Yilei Shi, Yuanyuan Wang 等人的 [GlobalBuildingAtlas (2025)](https://doi.org/10.14459/2025mp1782307)。[说明与许可](https://github.com/zhu-xlab/GlobalBuildingAtlas)及[论文](https://doi.org/10.5194/essd-17-6647-2025)可查。所选轮廓全部标记为 ours2，由慕尼黑工业大学利用 Planet 影像提取。影像采集期与现在的建筑现状可能不同。
- 从 Taylor Geospatial 的 [GeoParquet 镜像](https://source.coop/tge-labs/globalbuildingatlas-lod1)读取 e110_n30_e115_n25.parquet 的校园候选行组，按校区范围截取。只保留 20 条目标轮廓的本地投影坐标，按 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) 标注使用。未附原始卫星图或高程、楼高数据。
- 平面沿用原工程的三点相似配准，© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。双期亮带来自既有取样，Contains modified Copernicus Sentinel data (2026)。

## 离线复算

同目录放置 wings13.json、roof_bands.csv 和 fit-wings13.py。在有 NumPy 的 Python 环境执行 `python fit-wings13.py` 可写出 fit13-check.csv。原始轮廓 ID 仅在指定瓦片和来源内有效。

按原模型主翼朝向取 31 条纵剖和 13 条横剖。先剔除过长、过短及明显跨翼的剖面，以中位数估计屋顶中心 rawX、rawZ。连廊合并的文 C、文 D 仅由靠外檐线及模型宽度推算。理 E、文 E 按原斜轴切片。文 E 留作既有场景的定位锚点。

各楼组按坐标分量扣除轮廓与模型中心的组内偏差中位数，保留原模型的大尺度配准。横向参考信号弱时调小权重。南北方向依据主翼独立程度、可用剖面和两期亮带的稳定性进行收缩估计。newX、newZ 是受约束的建议值，模型在应用时还需检验连廊、碰撞和刚性平台。分级由估计依据给出，不能解释为经过实测验证的置信概率。第一实验楼及文 C、D、E 仅作低可信参考。

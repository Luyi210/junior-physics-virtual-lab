# 格物实验室海报材料

尺寸：竖版 60 × 90 cm。海报二维码目前指向公开网页演示：<https://luyi210.github.io/junior-physics-virtual-lab/>。

## 交付文件

| 文件 | 用途 |
| --- | --- |
| `格物实验室_展览印刷海报_60x90cm_典藏版_v5.pdf` | 当前已检查中文显示和页面尺寸的印刷版 PDF；字体已嵌入。 |
| `格物实验室_展览印刷海报_60x90cm_典藏版_v5.png` | 上述 PDF 的预览图。 |
| `格物实验室_展览印刷海报_60x90cm_典藏版_v6_高对比可编辑.pptx` | 后续修改用的高对比可编辑版；与 v5 印刷 PDF 是不同版本。 |

## 保留的源文件

- `build_poster_v5.swift`：生成 v5 PDF。
- `build_poster_v6_pptx.py`、`build_poster_v6_bands12.py`、`build_poster_v6_band3.py`、`pptx_ooxml_lib.py`：共同生成 v6 PPTX。
- `assets/`：上述源文件使用的网页截图与二维码图。

v6 PPTX 在当前 LibreOffice 环境转成 PDF 时，中文字体显示异常；不要把该转换结果直接送印。若修改 PPTX，请在实际排版软件里逐项检查中文、截图和二维码，再导出新的印刷 PDF。印前还需用手机实扫二维码，并向印厂确认出血与色彩要求。

本目录只放海报材料；网站代码和部署文件不在这里。

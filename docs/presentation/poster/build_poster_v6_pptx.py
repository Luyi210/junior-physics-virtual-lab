#!/usr/bin/env python3
"""Main driver: build v6 High-Contrast Exhibition Editable PPTX (60x90cm)."""

import os
from pptx_ooxml_lib import EditablePosterPPTX, approx_text_w
from build_poster_v6_bands12 import add_bands12_v6
from build_poster_v6_band3 import add_band3_and_footer_v6

MM_TO_PT = 72.0 / 25.4
W = 600.0 * MM_TO_PT
H = 900.0 * MM_TO_PT
M = 64.0
CW = W - 2 * M

POSTER_DIR = os.path.dirname(os.path.abspath(__file__))
ASSETS_DIR = os.path.join(POSTER_DIR, "assets")
V2_ASSETS_DIR = os.path.join(os.path.dirname(POSTER_DIR), "v2", "assets")
OUT_PPTX = os.path.join(POSTER_DIR, "格物实验室_展览印刷海报_60x90cm_典藏版_v6_高对比可编辑.pptx")
QR_URL = "https://" + "luyi210.github.io/junior-physics-virtual-lab/"

C_BG_PAPER      = "F3F5F8"
C_CARD_WHITE    = "FFFFFF"
C_BORDER        = "CBD5E1"
C_INK_DARK      = "0F172A"
C_INK_BODY      = "334155"
C_INK_LIGHT     = "FFFFFF"
C_CYAN          = "06B6D4"
C_CYAN_BRIGHT   = "22D3EE"
C_EMERALD_MINT  = "34D399"
C_AMBER_BRIGHT  = "FBBF24"
C_INDIGO_BRIGHT = "A5B4FC"

FONT_DISPLAY = "方正公文黑体"
FONT_SANS    = "PingFang SC"
FONT_MONO    = "Menlo"

ppt = EditablePosterPPTX(W, H)


def draw_window_frame(x, y, w, h, img_path, title, is_dark=True):
    bar_h = 28.0
    bg = "0D131F" if is_dark else C_CARD_WHITE
    bar_bg = "162030" if is_dark else "EEF2F7"
    stroke = "334E73" if is_dark else C_BORDER
    ppt.add_rect(x, y, w, h, fill=bg, stroke=stroke, stroke_w=1.4, radius_pt=12, name=f"WinFrame:{title[:14]}")
    ppt.add_rect(x + 1, y + 1, w - 2, bar_h - 1, fill=bar_bg, name="WinBar")
    for idx, dc in enumerate(["FF5F56", "FFBD2E", "27C93F"]):
        ppt.add_ellipse(x + 14 + idx * 15, y + 9.5, 9, 9, fill=dc, name="WinDot")
    ppt.add_text(x + 68, y + 5, w - 136, 18, title, size_pt=10.5,
                 color="CBD5E1" if is_dark else "475569", font=FONT_MONO, latin_font=FONT_MONO, align="ctr", valign="ctr")
    ppt.add_image(x + 1, y + bar_h, w - 2, h - bar_h - 1, img_path, aspect_fill=True, align_top=True, name=f"Screenshot:{os.path.basename(img_path)}")


def draw_section_header(num, tag, title, subtitle, right_meta, y, accent):
    ppt.add_text(M - 2, y + 2, 92, 78, num, size_pt=64, color=accent, alpha=0.28, bold=True,
                 font=FONT_DISPLAY, latin_font=FONT_DISPLAY, kern_pt=-2.0, name=f"SecNum:{num}")
    ppt.add_rect(M + 84, y + 14, 4.0, 72, fill=accent, name=f"SecBar:{num}")
    ppt.add_text(M + 100, y + 8, 900, 18, tag, size_pt=12.5, color=accent, bold=True,
                 font=FONT_MONO, latin_font=FONT_MONO, kern_pt=1.4, name=f"SecTag:{num}")
    rm_w = approx_text_w(right_meta, 11.2, mono=True) + 28
    ppt.add_rect(M + CW - rm_w, y + 12, rm_w, 29, fill=accent, fill_alpha=0.12, stroke=accent, stroke_alpha=0.45, stroke_w=1.1, radius_pt=14.5, name=f"SecMetaBg:{num}")
    ppt.add_text(M + CW - rm_w, y + 12, rm_w, 29, right_meta, size_pt=11.2, color=accent, bold=True,
                 font=FONT_MONO, latin_font=FONT_MONO, align="ctr", valign="ctr")
    ppt.add_text(M + 100, y + 29, CW - rm_w - 116, 44, title, size_pt=34, color=C_INK_DARK, bold=True,
                 font=FONT_DISPLAY, latin_font=FONT_DISPLAY, kern_pt=0.5, name=f"SecTitle:{num}")
    ppt.add_text(M + 100, y + 74, CW - 100, 22, subtitle, size_pt=14.0, color=C_INK_BODY, font=FONT_SANS)
    ppt.add_rect(M, y + 100, CW, 1.5, fill=accent, fill_alpha=0.25, name="SecRule")
    ppt.add_rect(M, y + 99.5, 160, 3.5, fill=accent, name="SecRuleAccent")


ppt.add_rect(0, 0, W, H, fill=C_BG_PAPER, name="CanvasBg")

# 1. HERO HEADER (0 .. 468 pt)
HERO_H = 468.0
ppt.add_rect(0, 0, W, HERO_H, grad=["060A11", "0C1524", "111E32"], grad_ang=30, name="HeroBg")
ppt.add_rect(0, 0, W, 5.5, fill=C_CYAN_BRIGHT, name="HeroTopBar")
ppt.add_text(M - 12, 18, 920, 175, "GEWU LAB", size_pt=140, color="FFFFFF", alpha=0.045, bold=True,
             font=FONT_DISPLAY, latin_font=FONT_DISPLAY, kern_pt=8.0, name="HeroWatermark")
ppt.add_ellipse(W - 840, -130, 740, 740, stroke=C_CYAN_BRIGHT, stroke_alpha=0.2, stroke_w=1.4, name="OrbitOuter")
ppt.add_ellipse(W - 760, -50, 580, 580, stroke=C_EMERALD_MINT, stroke_alpha=0.18, stroke_w=1.4, dashed=True, name="OrbitInner")

px = M
px += ppt.add_pill(px, 34, "GEWU PHYSICS LAB  ·  V2.0", 12.0, C_CYAN_BRIGHT, C_CYAN, bg_alpha=0.2, border=C_CYAN_BRIGHT, border_alpha=0.6, pad_x=14, pad_y=5.5, mono=True) + 12
ppt.add_pill(px, 34, "初高中物理交互式虚拟实验平台", 12.5, "F1F5F9", "1E293B", bg_alpha=0.9, border="475569", pad_x=14, pad_y=5.5, mono=False, bold=True)

ppt.add_text(M - 3, 72, 795, 118, "格物实验室", size_pt=100, color=C_INK_LIGHT, bold=True,
             font=FONT_DISPLAY, latin_font=FONT_DISPLAY, kern_pt=4.5, name="HeroBrandTitle")
ppt.add_text(M, 192, 790, 44, runs=[
    ("从宏观天体力学，", C_INK_LIGHT, True, 31, FONT_DISPLAY, FONT_DISPLAY),
    ("到微观波动光学", C_CYAN_BRIGHT, True, 31, FONT_DISPLAY, FONT_DISPLAY),
], kern_pt=0.8, name="HeroTagline")
ppt.add_text(M, 242, 780, 70, runs=[
    ("面向中学物理教学与自主探究的浏览器端科学仪器套件。融合确定性实时物理引擎、\n2D/3D 双视角同步观测、动态曲线探针与多角色 AI 教学智能体，", "E2E8F0", False, 15.5, FONT_SANS, FONT_SANS),
    ("让规律看得见、量得出、讲得清。", C_AMBER_BRIGHT, True, 15.5, FONT_SANS, FONT_SANS),
], line_pct=142, name="HeroLead")

hero_pillars = [
    ("01", "全学段课标对齐", "初中 36 探究 + 高中 24 开放", "人教版全册覆盖与习题可视化", C_CYAN_BRIGHT),
    ("02", "科研级实时仿真台", "2D/3D 双视角 · 曲线探针", "时间轴慢放 · 双采样 · CSV", C_EMERALD_MINT),
    ("03", "多角色 AI 协同矩阵", "光光 · 力力 · 小研错因辩论", "状态图步进引导 · 对话直控参数", C_AMBER_BRIGHT),
]
p_card_w = (782.0 - 28.0) / 3.0
for idx, (pnum, pt1, pt2, pt3, pcol) in enumerate(hero_pillars):
    cx = M + idx * (p_card_w + 14.0)
    cy = 324.0
    ppt.add_rect(cx, cy, p_card_w, 108, fill="132036", fill_alpha=0.95, stroke="2D4260", stroke_w=1.1, radius_pt=10, name=f"HeroPillar:{pnum}")
    ppt.add_rect(cx + 14, cy + 11, 30, 3.5, fill=pcol)
    ppt.add_text(cx + p_card_w - 44, cy + 7, 32, 18, pnum, size_pt=11.5, color=pcol, bold=True, font=FONT_MONO, latin_font=FONT_MONO, align="r")
    ppt.add_text(cx + 14, cy + 22, p_card_w - 28, 24, pt1, size_pt=15.5, color=C_INK_LIGHT, bold=True)
    ppt.add_text(cx + 14, cy + 50, p_card_w - 28, 20, pt2, size_pt=12.5, color=pcol, bold=True)
    ppt.add_text(cx + 14, cy + 75, p_card_w - 28, 20, pt3, size_pt=11.5, color="CBD5E1")

hero_shot_x, hero_shot_w = M + 806.0, CW - 806.0
draw_window_frame(hero_shot_x, 38, hero_shot_w, 394, os.path.join(ASSETS_DIR, "senior-home-current.png"),
                  "gewu-physics-lab / high-school-observatory  ·  Scheme C", is_dark=True)
ppt.add_pill(hero_shot_x + hero_shot_w - 252, 38 + 394 - 38, "实拍界面 · 高中物理数字观测站", 11.8,
             C_CYAN_BRIGHT, "0B0F17", bg_alpha=0.95, border=C_CYAN_BRIGHT, border_alpha=0.7, pad_x=14, pad_y=5, mono=False, bold=True)

# 2. KPI METRICS RIBBON (468 .. 578 pt)
KPI_Y, KPI_H = HERO_H, 110.0
ppt.add_rect(0, KPI_Y, W, KPI_H, fill="101A2B", name="KpiBg")
ppt.add_rect(0, KPI_Y, W, 2.0, fill=C_CYAN_BRIGHT, fill_alpha=0.55)
ppt.add_rect(0, KPI_Y + KPI_H - 1.5, W, 1.5, fill="0B0F17")

kpis = [
    ("60", "项虚拟物理实验", "初中 36 探究 + 高中 24 开放实验", C_CYAN_BRIGHT),
    ("13", "大核心知识模块", "人教版初高中全册课标对齐", C_EMERALD_MINT),
    ("3+", "角色 AI 教学矩阵", "光光 · 力力 · 小研 + 教师端", C_AMBER_BRIGHT),
    ("2D/3D", "双视图与曲线探针", "时间轴慢放 · 自动/手动双采样", C_INDIGO_BRIGHT),
    ("126", "项自动化测试覆盖", "~272 KB Gzip 首屏 · 离线运行", C_CYAN_BRIGHT),
]
kpi_col_w = CW / len(kpis)
for i, (knum, klbl, ksub, kcol) in enumerate(kpis):
    kx = M + i * kpi_col_w
    if i > 0:
        ppt.add_rect(kx, KPI_Y + 18, 1.2, KPI_H - 36, fill="334E73")
    ix = kx + (4 if i == 0 else 20)
    num_w = approx_text_w(knum, 38, mono=True) + 8
    ppt.add_text(ix, KPI_Y + 10, num_w + 14, 48, knum, size_pt=38, color=kcol, bold=True, font=FONT_MONO, latin_font=FONT_MONO, name=f"KpiNum:{knum}")
    ppt.add_text(ix + num_w + 4, KPI_Y + 26, kpi_col_w - num_w - 26, 26, klbl, size_pt=16.5, color=C_INK_LIGHT, bold=True, font=FONT_SANS, name=f"KpiLabel:{knum}")
    ppt.add_text(ix, KPI_Y + 67, kpi_col_w - 22, 24, ksub, size_pt=12.8, color="CBD5E1", font=FONT_SANS, name=f"KpiSub:{knum}")

# 3, 4, 5, 6: Bands 01, 02, 03 & Footer
add_bands12_v6(ppt, draw_section_header, draw_window_frame, M, CW, ASSETS_DIR, V2_ASSETS_DIR)
add_band3_and_footer_v6(ppt, draw_section_header, W, H, M, CW, ASSETS_DIR, QR_URL)

ppt.save(OUT_PPTX)
print(f"GENERATED_PPTX={OUT_PPTX}")
print(f"SHAPES_COUNT={len(ppt.shapes)}")
print(f"IMAGES_COUNT={len(ppt.media)}")

#!/usr/bin/env python3
"""Band 01 (Senior Lab) & Band 02 (Junior Lab + AI Matrix) for v6 High-Contrast Editable PPTX."""

import os
from pptx_ooxml_lib import approx_text_w

C_CARD_WHITE   = "FFFFFF"
C_CARD_TINT    = "F8FAFC"
C_BORDER       = "CBD5E1"
C_INK_DARK     = "0F172A"
C_INK_BODY     = "1E293B"
C_INK_LIGHT    = "FFFFFF"
C_CYAN         = "06B6D4"
C_CYAN_BRIGHT  = "22D3EE"
C_CYAN_DEEP    = "0E7490"
C_CYAN_SOFT    = "ECFEFF"
C_EMERALD      = "10B981"
C_EMERALD_MINT = "34D399"
C_EMERALD_SOFT = "ECFDF5"
C_EMERALD_DEEP = "047857"
C_AMBER_SOFT   = "FFFBEB"
C_AMBER_DEEP   = "B45309"
C_INDIGO_SOFT  = "EEF2FF"
C_INDIGO_DEEP  = "4338CA"
FONT_SANS      = "PingFang SC"
FONT_MONO      = "Menlo"


def add_bands12_v6(ppt, draw_section_header, draw_window_frame, M, CW, assets_dir, v2_assets_dir):
    # BAND 01 — 高中开放实验台
    B1_Y = 606.0
    draw_section_header(
        "01", "SENIOR LAB  ·  SCIENTIFIC INSTRUMENT WORKBENCH",
        "高中开放实验台：装置、参数、图像与读数实时联动",
        "严格对齐人教版高中物理六册（必修 1–3 + 选择性必修 1–3）并延伸习题场景可视化，打造磨砂炭黑科研级操作体验",
        "24 OPEN LABS · 7 DOMAINS", B1_Y, C_CYAN_DEEP
    )
    B1_CY = B1_Y + 114.0
    B1_LW = 885.0
    B1_RX = M + B1_LW + 28.0
    B1_RW = CW - B1_LW - 28.0

    draw_window_frame(M, B1_CY, B1_LW, 364, os.path.join(assets_dir, "senior-pendulum-current.png"),
                      "实验台实拍 · 单摆周期与重力加速度测定  |  2D/3D 双视角 + 实时摆角曲线 + 采样探针", is_dark=True)

    wb_caps = [
        ("2D / 3D 双视角", "VIEW", "自由切换平面测量标尺与立体空间视角，内置局部放大镜观测细节"),
        ("时间轴慢放拖回", "0.25×–2×", "高帧率确定性步进，支持随时暂停、倍速慢放与关键瞬间逐帧回看"),
        ("双模式数据采样", "AUTO / MAN", "支持一键模型自动采样或手动虚拟读数，直观对比理论与实验误差"),
        ("CSV 报告导出", "EXPORT", "本地自动沉淀多组实验记录表，一键导出标准 CSV 便于课堂分析"),
    ]
    cap_w = (B1_LW - 36.0) / 4.0
    cap_y = B1_CY + 376.0
    for i, (ct, ctag, cd) in enumerate(wb_caps):
        cx = M + i * (cap_w + 12.0)
        ppt.add_rect(cx, cap_y, cap_w, 82, fill=C_CARD_WHITE, stroke=C_BORDER, stroke_w=1.1, radius_pt=10, name=f"WbCap:{ct}")
        ppt.add_rect(cx + 12, cap_y + 10, 22, 3.2, fill=C_CYAN_DEEP)
        ppt.add_text(cx + cap_w - 108, cap_y + 6, 96, 13, ctag, size_pt=8.5, color=C_CYAN_DEEP, alpha=0.92, bold=True,
                     font=FONT_MONO, latin_font=FONT_MONO, align="r")
        ppt.add_text(cx + 12, cap_y + 21, cap_w - 24, 21, ct, size_pt=13.5, color=C_INK_DARK, bold=True, font=FONT_SANS)
        ppt.add_text(cx + 12, cap_y + 44, cap_w - 24, 34, cd, size_pt=10.8, color=C_INK_BODY, font=FONT_SANS, line_pct=126)

    ppt.add_rect(B1_RX, B1_CY, B1_RW, 458, fill=C_CARD_WHITE, stroke=C_BORDER, stroke_w=1.2, radius_pt=14, name="HsMatrixCard")
    ppt.add_rect(B1_RX, B1_CY, B1_RW, 44, grad=["0E1726", "162438"], grad_ang=0, radius_pt=10)
    ppt.add_rect(B1_RX, B1_CY + 30, B1_RW, 14, fill="131F31")
    ppt.add_text(B1_RX + 18, B1_CY + 10, 440, 24, "人教版六册 · 7 大领域 24 项开放实验", size_pt=15.5, color=C_INK_LIGHT, bold=True, font=FONT_SANS)
    ppt.add_pill(B1_RX + B1_RW - 148, B1_CY + 9.0, "+ 习题可视化引擎", 11.0, C_CYAN_BRIGHT, C_CYAN, bg_alpha=0.22,
                 border=C_CYAN_BRIGHT, border_alpha=0.6, pad_x=10, pad_y=3.5, bold=True)

    hs_domains = [
        ("运动与牛顿力学", "必修1 · 4项", "匀变速直线运动 · 探究加速度与力/质量关系 · 力的合成与分解 · 弹簧弹力", C_CYAN_DEEP),
        ("曲线运动与天体", "必修2 · 3项", "平抛运动轨迹分解 · 圆周向心力定量验证 · 万有引力与卫星轨道仿真", C_CYAN_DEEP),
        ("机械能与动量", "选必1 · 3项", "验证机械能守恒 · 动能定理定量探究 · 一维弹性/非弹性碰撞与动量守恒", C_EMERALD_DEEP),
        ("静电场与恒定电路", "必修3 · 4项", "库仑扭秤与电场线 · 电容器充放电曲线 · 伏安法测电阻 · 测电动势与内阻", C_AMBER_DEEP),
        ("磁场与电磁感应", "选必2 · 4项", "洛伦兹力与带电粒子偏转 · 法拉第电磁感应 · 楞次定律 · 交变电流波形", C_AMBER_DEEP),
        ("机械波与波动光学", "选必1 · 4项", "单摆测重力加速度 · 简谐波传播干涉 · 双缝干涉测波长 · 光的折射全反射", C_INDIGO_DEEP),
        ("热学与近代物理", "选必3 · 2项", "理想气体等温/等压定律 · 光电效应遏止电压与逸出功 · 氢原子能级跃迁", C_INDIGO_DEEP),
    ]
    dy = B1_CY + 52.0
    for idx, (dname, dtag, dexps, dcol) in enumerate(hs_domains):
        row_h = 49.0
        ppt.add_rect(B1_RX + 14, dy, B1_RW - 28, row_h, fill=C_CARD_TINT if idx % 2 == 0 else C_CARD_WHITE,
                     stroke="DCE4EE", stroke_w=0.95, radius_pt=8, name=f"HsDom:{dname}")
        ppt.add_rect(B1_RX + 24, dy + 9, 4.2, row_h - 18, fill=dcol)
        ppt.add_text(B1_RX + 36, dy + 4.5, 240, 20, dname, size_pt=13.5, color=C_INK_DARK, bold=True, font=FONT_SANS)
        pw = approx_text_w(dtag, 10.0, mono=True) + 18
        ppt.add_pill(B1_RX + B1_RW - 22 - pw, dy + 4.0, dtag, 10.0, dcol, dcol, bg_alpha=0.12,
                     border=dcol, border_alpha=0.35, pad_x=8, pad_y=2.0, mono=True, bold=True)
        ppt.add_text(B1_RX + 36, dy + 25.5, B1_RW - 58, 20, dexps, size_pt=11.5, color=C_INK_BODY, font=FONT_SANS)
        dy += row_h + 4.5

    ppt.add_rect(B1_RX + 14, dy + 2, B1_RW - 28, 24, fill="E2E8F0", stroke=C_BORDER, stroke_w=0.9, radius_pt=6)
    ppt.add_text(B1_RX + 14, dy + 2, B1_RW - 28, 24, "全册覆盖：必修 1–3 + 选择性必修 1–3 核心必做实验 · 支持自定义初始条件与误差对照",
                 size_pt=11.0, color=C_INK_DARK, bold=True, font=FONT_SANS, align="ctr", valign="ctr")

    # BAND 02 — 初中情景探究 & 多角色 AI 教学矩阵
    B2_Y = 1206.0
    draw_section_header(
        "02", "JUNIOR LAB & AI PEDAGOGY MATRIX",
        "初中情景探究与多角色 AI 教学协同",
        "左侧 6 大领域 36 项生活化实验闭环；右侧三大 AI 角色基于状态图引导、BKT 追踪与实验台直控实现启发式教学",
        "36 INQUIRY LABS · 3+ AI AGENTS", B2_Y, C_EMERALD_DEEP
    )
    B2_CY = B2_Y + 114.0
    B2_LW = 768.0
    B2_RX = M + B2_LW + 28.0
    B2_RW = CW - B2_LW - 28.0

    jr_win_w, jr_win_h = 472.0, 252.0
    draw_window_frame(M, B2_CY, jr_win_w, jr_win_h, os.path.join(assets_dir, "junior-optics-current.png"),
                      "初中实拍 · 光的色散与三棱镜光路", is_dark=False)

    jr_side_x = M + jr_win_w + 12.0
    jr_side_w = B2_LW - jr_win_w - 12.0
    ppt.add_rect(jr_side_x, B2_CY, jr_side_w, jr_win_h, fill="0D1924", stroke="26465C", stroke_w=1.2, radius_pt=12, name="JrHighlightsCard")
    ppt.add_text(jr_side_x + 14, B2_CY + 11, jr_side_w - 28, 15, "JUNIOR HIGHLIGHTS", size_pt=10.0, color=C_EMERALD_MINT, bold=True,
                 font=FONT_MONO, latin_font=FONT_MONO, kern_pt=1.0)
    ppt.add_text(jr_side_x + 14, B2_CY + 27, jr_side_w - 28, 22, "生活化实景探究亮点", size_pt=14.8, color=C_INK_LIGHT, bold=True, font=FONT_SANS)

    for hi, (ht, hd) in enumerate([
        ("实时光路折射演算", "三棱镜色散与单/复色光实时对比"),
        ("虚拟仪表精密读数", "天平、量筒、电流/电压表动态交互"),
        ("生活情境任务驱动", "从日常物理现象引出核心探究问题"),
        ("可视化草稿白板", "支持画受力图、光路图与电路简图"),
    ]):
        hy = B2_CY + 56.0 + hi * 47.0
        ppt.add_rect(jr_side_x + 12, hy, jr_side_w - 24, 41, fill="152938", stroke="284B62", stroke_w=0.9, radius_pt=7)
        ppt.add_rect(jr_side_x + 20, hy + 8, 3.4, 25, fill=C_EMERALD_MINT)
        ppt.add_text(jr_side_x + 29, hy + 4.5, jr_side_w - 46, 17, ht, size_pt=12.2, color=C_INK_LIGHT, bold=True, font=FONT_SANS)
        ppt.add_text(jr_side_x + 29, hy + 22, jr_side_w - 46, 16, hd, size_pt=10.6, color="CBD5E1", font=FONT_SANS)

    jr_domains = [
        ("光现象", "6 主题", "色散 · 反射折射 · 透镜成像"),
        ("声现象", "5 主题", "振动发声 · 音调响度 · 波形"),
        ("运动与力", "7 主题", "二力平衡 · 摩擦 · 杠杆浮力"),
        ("电与磁", "8 主题", "串并联 · 欧姆定律 · 电磁铁"),
        ("热与物态", "5 主题", "熔化凝固 · 沸腾曲线 · 比热容"),
        ("质量密度", "5 主题", "托盘天平 · 量筒排水测密度"),
    ]
    jr_cw, jr_ch = (B2_LW - 20.0) / 3.0, 52.0
    jr_gy = B2_CY + jr_win_h + 10.0
    for i, (jn, jt, jd) in enumerate(jr_domains):
        col, row = i % 3, i // 3
        cx = M + col * (jr_cw + 10.0)
        cy = jr_gy + row * (jr_ch + 8.0)
        ppt.add_rect(cx, cy, jr_cw, jr_ch, fill=C_CARD_WHITE, stroke=C_BORDER, stroke_w=1.1, radius_pt=8, name=f"JrDom:{jn}")
        ppt.add_rect(cx + 10, cy + 9, 3.8, 16, fill=C_EMERALD_DEEP)
        ppt.add_text(cx + 19, cy + 6.5, 115, 20, jn, size_pt=13.5, color=C_INK_DARK, bold=True, font=FONT_SANS)
        ppt.add_pill(cx + jr_cw - 60, cy + 6.0, jt, 9.8, C_EMERALD_DEEP, C_EMERALD_SOFT, border=C_EMERALD, border_alpha=0.45,
                     pad_x=6.5, pad_y=1.8, mono=True, bold=True)
        ppt.add_text(cx + 10, cy + 29, jr_cw - 20, 19, jd, size_pt=11.0, color=C_INK_BODY, font=FONT_SANS)

    loop_y = jr_gy + 2 * (jr_ch + 8.0) + 2.0
    ppt.add_rect(M, loop_y, B2_LW, 52, fill="0F1C24", stroke="224152", stroke_w=1.1, radius_pt=9, name="InquiryLoopBar")
    step_w = (B2_LW - 20.0) / 4.0
    for i, (st, sd) in enumerate([("01 提出问题", "生活情境导入"), ("02 控制变量", "主动调节参数"), ("03 记录证据", "读取仪表数据"), ("04 解释反思", "检验猜想结论")]):
        sx = M + 10 + i * step_w
        ppt.add_text(sx + 8, loop_y + 7, step_w - 22, 19, st, size_pt=13.0, color=C_EMERALD_MINT, bold=True, font=FONT_SANS)
        ppt.add_text(sx + 8, loop_y + 28, step_w - 22, 17, sd, size_pt=11.2, color="F1F5F9", font=FONT_SANS)
        if i < 3:
            ppt.add_text(sx + step_w - 16, loop_y + 15, 18, 22, "→", size_pt=15, color="94A3B8", bold=True, align="ctr")

    ai_roles = [
        ("光光 · 初中探究助教", "情景启发 · 题意定位 · 物理草稿白板",
         "结合当前初中实验状态提供苏格拉底式分步提问，支持按题目关键词精准定位实验，内置 BKT 掌握度追踪与可视化草稿白板。",
         ["AgentStateGraph 状态图", "题意精准定位实验", "BKT 掌握度追踪", "物理草稿白板"],
         C_AMBER_DEEP, C_AMBER_SOFT, os.path.join(v2_assets_dir, "guangguang.png")),
        ("力力 · 高中建模导师", "问力力 / 现场判断 / 速查工具三标签",
         "深度接入高中实验台实时状态，支持「对话直控实验台参数」、一键生成现场诊断与误差来源追问，并提供常用公式/量纲速查。",
         ["对话直控实验台参数", "现场判断与误差追问", "公式与量纲速查", "桌面/移动端全适配"],
         C_CYAN_DEEP, C_CYAN_SOFT, os.path.join(v2_assets_dir, "lili.png")),
        ("小研（AI 错因同伴）& 教师端", "同伴错因辩论 · 课例演示 · 班级任务",
         "AI 同伴「小研」主动提出典型物理迷思概念，引导学生在反驳与实测中建构真知；教师端提供大屏课例演示与班级探究任务分发。",
         ["AI 同伴迷思概念辩论", "大屏实验课例演示", "班级任务与报告收集", "本地离线兜底策略"],
         C_INDIGO_DEEP, C_INDIGO_SOFT, None),
    ]
    ai_ch, ai_gap = 136.0, 14.0
    for i, (rname, rsub, rdesc, rtags, racc, rsoft, rimg) in enumerate(ai_roles):
        cy = B2_CY + i * (ai_ch + ai_gap)
        ppt.add_rect(B2_RX, cy, B2_RW, ai_ch, fill=C_CARD_WHITE, stroke=C_BORDER, stroke_w=1.2, radius_pt=12, name=f"AIRole:{rname[:6]}")
        ppt.add_rect(B2_RX, cy + 14, 5.0, ai_ch - 28, fill=racc)
        ax, ay = B2_RX + 18, cy + 25
        if rimg:
            ppt.add_image(ax, ay, 84, 84, rimg, circle=True, aspect_fill=True, align_top=False,
                          border=racc, border_alpha=0.55, border_w=2.2, name=f"Avatar:{rname[:4]}")
        else:
            ppt.add_ellipse(ax, ay, 84, 84, fill="4F46E5", stroke="0E7490", stroke_w=2.0, name="PeerEmblemBg")
            ppt.add_ellipse(ax + 12, ay + 12, 60, 60, stroke="FFFFFF", stroke_alpha=0.4, stroke_w=1.4)
            p1, p2, p3 = (ax + 42, ay + 23), (ax + 24, ay + 60), (ax + 60, ay + 60)
            ppt.add_line(p1[0], p1[1], p2[0], p2[1], "FFFFFF", 2.0, 0.9)
            ppt.add_line(p2[0], p2[1], p3[0], p3[1], "FFFFFF", 2.0, 0.9)
            ppt.add_line(p3[0], p3[1], p1[0], p1[1], "FFFFFF", 2.0, 0.9)
            for px0, py0 in [p1, p2, p3]:
                ppt.add_ellipse(px0 - 5.5, py0 - 5.5, 11, 11, fill="FFFFFF")
        tx, tw = B2_RX + 116, B2_RW - 132
        ppt.add_text(tx, cy + 11, 340, 24, rname, size_pt=16.5, color=C_INK_DARK, bold=True, font=FONT_SANS)
        ppt.add_text(tx + 240, cy + 14, tw - 240, 19, rsub, size_pt=11.5, color=racc, bold=True, font=FONT_SANS, align="r")
        ppt.add_text(tx, cy + 39, tw, 49, rdesc, size_pt=12.5, color=C_INK_BODY, font=FONT_SANS, line_pct=130)
        tag_x = tx
        for tag in rtags:
            tag_x += ppt.add_pill(tag_x, cy + 96, tag, 10.6, racc, rsoft, border=racc, border_alpha=0.45,
                                  pad_x=10, pad_y=3.2, bold=True) + 7

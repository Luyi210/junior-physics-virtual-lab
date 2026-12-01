#!/usr/bin/env python3
"""Band 03 (Technical Logic Closed-Loop Diagram) & Footer for v6 High-Contrast Editable PPTX."""

from pptx_ooxml_lib import approx_text_w

C_INK_LIGHT     = "FFFFFF"
C_CYAN          = "06B6D4"
C_CYAN_BRIGHT   = "22D3EE"
C_CYAN_GLOW     = "67E8F9"
C_EMERALD_MINT  = "34D399"
C_AMBER_BRIGHT  = "FBBF24"
C_INDIGO_BRIGHT = "A5B4FC"
C_INDIGO_DEEP   = "4338CA"
FONT_DISPLAY    = "方正公文黑体"
FONT_SANS       = "PingFang SC"
FONT_MONO       = "Menlo"


def add_band3_and_footer_v6(ppt, draw_section_header, W, H, M, CW, assets_dir, qr_url):
    B3_Y = 1780.0
    draw_section_header(
        "03", "TECHNICAL LOGIC  ·  CLOSED-LOOP ARCHITECTURE DIAGRAM",
        "核心技术逻辑图：物理仿真与 AI 智能体闭环架构",
        "从多模态实验交互到确定性数值求解，再到 AgentStateGraph 教学推理与 agentLabControlBridge 参数回写，形成完整闭环",
        "4-STAGE CLOSED LOOP · 6 PACKAGES", B3_Y, C_INDIGO_DEEP
    )

    B3_PY = B3_Y + 114.0
    B3_PH = 430.0
    ppt.add_rect(M, B3_PY, CW, B3_PH, grad=["09101C", "0E1728", "0B1322"], grad_ang=35,
                 stroke="334E73", stroke_w=1.5, radius_pt=16, name="TechLogicPanel")
    ppt.add_rect(M + 1, B3_PY + 1, CW - 2, 34, fill="132035", radius_pt=8, name="TechPanelHeader")
    ppt.add_rect(M + 1, B3_PY + 34, CW - 2, 1.2, fill=C_CYAN_BRIGHT, fill_alpha=0.45)
    ppt.add_text(M + 22, B3_PY + 8, 740, 19, "DATA & CONTROL FLOW  ·  全链路闭环数据流与控制回写架构",
                 size_pt=11.8, color=C_CYAN_BRIGHT, bold=True, font=FONT_MONO, latin_font=FONT_MONO, kern_pt=1.2)
    ppt.add_text(M + CW - 600, B3_PY + 8, 578, 19, "REACT 19  ·  THREE.JS  ·  TYPESCRIPT MONOREPO  ·  ZERO-DEP STATE GRAPH",
                 size_pt=10.8, color="CBD5E1", font=FONT_MONO, latin_font=FONT_MONO, align="r", kern_pt=0.8)

    node_pad_x = 28.0
    arrow_gap = 46.0
    node_w = (CW - 2 * node_pad_x - 3 * arrow_gap) / 4.0
    node_y = B3_PY + 94.0
    node_h = 226.0
    stage_xs = [M + node_pad_x + i * (node_w + arrow_gap) for i in range(4)]

    # Entry trigger above Stage 1
    entry_mid_x = stage_xs[0] + node_w / 2.0
    fb_top_y = B3_PY + 56.0
    entry_lbl = "▶ 用户 / 教师操作与习题提问触发"
    entry_w = approx_text_w(entry_lbl, 11.8) + 28
    ppt.add_rect(entry_mid_x - entry_w / 2.0, fb_top_y - 14, entry_w, 28, fill="0E2233",
                 stroke=C_CYAN_BRIGHT, stroke_alpha=0.75, stroke_w=1.2, radius_pt=14, name="EntryTrigger")
    ppt.add_text(entry_mid_x - entry_w / 2.0, fb_top_y - 14, entry_w, 28, entry_lbl,
                 size_pt=11.8, color=C_CYAN_GLOW, bold=True, font=FONT_SANS, align="ctr", valign="ctr")
    ppt.add_line(entry_mid_x, fb_top_y + 14, entry_mid_x, node_y - 2, C_CYAN_BRIGHT, width_pt=2.2, alpha=0.9, arrow_end=True, name="EntryArrow")

    # Top Dashed Feedback Loop: Stage 4 -> up -> left -> down into Stage 2
    fb_sx = stage_xs[3] + node_w / 2.0
    fb_ex = stage_xs[1] + node_w / 2.0
    ppt.add_line(fb_sx, node_y - 2, fb_sx, fb_top_y, C_CYAN_BRIGHT, width_pt=2.4, alpha=0.9, dashed=True, name="FbUp")
    ppt.add_line(fb_sx, fb_top_y, fb_ex, fb_top_y, C_CYAN_BRIGHT, width_pt=2.4, alpha=0.9, dashed=True, name="FbTop")
    ppt.add_line(fb_ex, fb_top_y, fb_ex, node_y - 2, C_CYAN_BRIGHT, width_pt=2.4, alpha=0.9, dashed=True, arrow_end=True, name="FbDown")
    ppt.add_ellipse(fb_sx - 4.5, node_y - 6.5, 9, 9, fill=C_CYAN_BRIGHT, name="FbOriginDot")

    fb_lbl = "↺ 闭环参数回写通道（agentLabControlBridge）：AI 对话指令自动调节实验参数与观测视角"
    fb_bw = approx_text_w(fb_lbl, 12.0) + 34
    fb_bx = (fb_ex + fb_sx - fb_bw) / 2.0
    ppt.add_rect(fb_bx, fb_top_y - 14, fb_bw, 28, fill="0B1E2E", stroke=C_CYAN_BRIGHT, stroke_alpha=0.85, stroke_w=1.3, radius_pt=14, name="FeedbackBadge")
    ppt.add_text(fb_bx, fb_top_y - 14, fb_bw, 28, fb_lbl, size_pt=12.0, color=C_CYAN_GLOW, bold=True, font=FONT_SANS, align="ctr", valign="ctr")

    tech_stages = [
        ("STAGE 01", "apps/web · UI", "多模态交互入口",
         ["实验台参数操控与 2D/3D 视图切换", "自然语言提问与物理习题题意输入", "教师大屏课例演示与班级任务组织"],
         "React 19 · 方案 C · 桌面/移动适配", C_CYAN_BRIGHT),
        ("STAGE 02", "packages/physics", "确定性物理与渲染引擎",
         ["确定性数值积分（力学 / 电磁 / 波动）", "2D Canvas 精密标尺 + Three.js 懒加载 3D", "实时曲线探针 · 自动/手动双采样 · CSV"],
         "60 项实验 · 高帧率时间轴慢放拖回", C_EMERALD_MINT),
        ("STAGE 03", "packages/harness", "多角色 AI 教学引擎",
         ["零依赖 AgentStateGraph 状态图编排", "BKT 贝叶斯掌握度追踪与题意实验定位", "光光 / 力力 / 小研三角色启发式策略"],
         "苏格拉底引导 · 迷思概念同伴辩论", C_AMBER_BRIGHT),
        ("STAGE 04", "agentLabControlBridge", "教学反馈与直控回写",
         ["对话指令直接修改实验变量与视角", "现场实验诊断、误差追问与公式速查", "物理草稿白板与学情证据本地沉淀"],
         "可执行动作回写 · 闭环验证规律", C_INDIGO_BRIGHT),
    ]
    for i, (snum, spkg, stitle, sbullets, sfoot, sacc) in enumerate(tech_stages):
        sx = stage_xs[i]
        ppt.add_rect(sx, node_y, node_w, node_h, fill="131F33", stroke=sacc, stroke_alpha=0.6, stroke_w=1.4, radius_pt=12, name=f"StageCard:{snum}")
        ppt.add_rect(sx + 14, node_y + 10, 44, 3.8, fill=sacc)
        ppt.add_text(sx + 14, node_y + 19, 100, 17, snum, size_pt=11.2, color=sacc, bold=True, font=FONT_MONO, latin_font=FONT_MONO)
        pkg_w = approx_text_w(spkg, 10.0, mono=True) + 18
        ppt.add_rect(sx + node_w - pkg_w - 12, node_y + 16, pkg_w, 21, fill=sacc, fill_alpha=0.16, stroke=sacc, stroke_alpha=0.5, stroke_w=0.9, radius_pt=5)
        ppt.add_text(sx + node_w - pkg_w - 12, node_y + 16, pkg_w, 21, spkg, size_pt=10.0, color=sacc, bold=True,
                     font=FONT_MONO, latin_font=FONT_MONO, align="ctr", valign="ctr")
        ppt.add_text(sx + 14, node_y + 44, node_w - 28, 25, stitle, size_pt=17.0, color=C_INK_LIGHT, bold=True, font=FONT_SANS)
        ppt.add_rect(sx + 14, node_y + 74, node_w - 28, 1.0, fill="2D4260")
        for bi, btxt in enumerate(sbullets):
            by = node_y + 84 + bi * 35
            ppt.add_ellipse(sx + 16, by + 6.5, 5.8, 5.8, fill=sacc)
            ppt.add_text(sx + 28, by, node_w - 40, 31, btxt, size_pt=12.6, color="F1F5F9", font=FONT_SANS)
        ppt.add_rect(sx + 12, node_y + node_h - 35, node_w - 24, 25, fill="0B1526", stroke="334E73", stroke_w=0.9, radius_pt=6)
        ppt.add_text(sx + 12, node_y + node_h - 35, node_w - 24, 25, sfoot, size_pt=10.8, color="E2E8F0", bold=True,
                     font=FONT_SANS, align="ctr", valign="ctr", name=f"StageFoot:{snum}")

    arrow_y = node_y + node_h / 2.0
    for i, (acol, albl) in enumerate([(C_CYAN_BRIGHT, "参数/提问"), (C_EMERALD_MINT, "状态快照"), (C_AMBER_BRIGHT, "教学决策")]):
        x1 = stage_xs[i] + node_w + 4
        x2 = stage_xs[i + 1] - 4
        ppt.add_line(x1, arrow_y, x2, arrow_y, acol, width_pt=2.6, arrow_end=True, name=f"StageArrow:{i+1}")
        ppt.add_text(x1 - 10, arrow_y - 24, (x2 - x1) + 20, 18, albl, size_pt=10.5, color=acol, bold=True, font=FONT_SANS, align="ctr")

    # Bottom Foundation Bus
    bus_y = node_y + node_h + 24.0
    bus_h = 70.0
    bus_w = CW - 2 * node_pad_x
    for sx in stage_xs:
        mx = sx + node_w / 2.0
        ppt.add_line(mx, bus_y, mx, node_y + node_h, "3D5980", width_pt=1.6, name="BusTick")
    ppt.add_rect(M + node_pad_x, bus_y, bus_w, bus_h, fill="111D30", stroke="334E73", stroke_w=1.2, radius_pt=10, name="FoundationBus")

    bus_items = [
        ("packages/knowledge", "人教版初高中课标知识图谱与错因库", C_CYAN_BRIGHT),
        ("packages/contracts", "TypeScript Monorepo 6 子包统一契约", C_EMERALD_MINT),
        ("工程质量与性能", "126 项前端自动化测试 · ~272 KB Gzip 首屏", C_AMBER_BRIGHT),
        ("跨端与离线兜底", "纯浏览器零安装 · 桌面/平板/手机离线运行", C_INDIGO_BRIGHT),
    ]
    bus_col_w = bus_w / 4.0
    for i, (bt, bd, bc) in enumerate(bus_items):
        bx = M + node_pad_x + i * bus_col_w
        if i > 0:
            ppt.add_rect(bx, bus_y + 13, 1.0, bus_h - 26, fill="2D4260")
        ppt.add_rect(bx + 16, bus_y + 14, 3.8, 42, fill=bc)
        ppt.add_text(bx + 28, bus_y + 12, bus_col_w - 38, 19, bt, size_pt=12.5, color=bc, bold=True, font=FONT_MONO, latin_font=FONT_MONO)
        ppt.add_text(bx + 28, bus_y + 35, bus_col_w - 38, 22, bd, size_pt=12.0, color="E2E8F0", font=FONT_SANS)

    # Bottom Exhibition Footer
    FOOT_Y = 2348.0
    FOOT_H = H - FOOT_Y
    ppt.add_rect(0, FOOT_Y, W, FOOT_H, grad=["070B12", "101A2B"], grad_ang=20, name="FooterBg")
    ppt.add_rect(0, FOOT_Y, W, 4.0, fill=C_CYAN_BRIGHT)

    ppt.add_text(M, FOOT_Y + 26, 1080, 50, "扫码立即在线体验 · 格物实验室", size_pt=40, color=C_INK_LIGHT, bold=True,
                 font=FONT_DISPLAY, latin_font=FONT_DISPLAY, kern_pt=1.5, name="FooterCTA")
    ppt.add_text(M, FOOT_Y + 84, 1100, 25, "无需下载安装 · 浏览器即开即用 · 支持桌面端、平板与手机访问 · 游客可直接探索全部初高中物理实验",
                 size_pt=15.0, color="E2E8F0", font=FONT_SANS)

    fx = M
    fx += ppt.add_pill(fx, FOOT_Y + 124, qr_url, 13.0, C_CYAN_GLOW, C_CYAN, bg_alpha=0.18,
                       border=C_CYAN_BRIGHT, border_alpha=0.55, pad_x=15, pad_y=8, mono=True, bold=True) + 12
    fx += ppt.add_pill(fx, FOOT_Y + 124, "初中 36 探究 · 高中 24 开放实验", 12.5, "FFFFFF", "1E293B",
                       border="475569", pad_x=14, pad_y=8, bold=True) + 12
    fx += ppt.add_pill(fx, FOOT_Y + 124, "零安装 · 跨端离线可用", 12.5, C_AMBER_BRIGHT, C_AMBER_BRIGHT, bg_alpha=0.16,
                       border=C_AMBER_BRIGHT, border_alpha=0.5, pad_x=14, pad_y=8, bold=True) + 12
    ppt.add_pill(fx, FOOT_Y + 124, "60×90cm 矢量印刷版", 12.5, C_EMERALD_MINT, C_EMERALD_MINT, bg_alpha=0.16,
                 border=C_EMERALD_MINT, border_alpha=0.5, pad_x=14, pad_y=8, bold=True)

    qr_size = 158.0
    qr_x = W - M - qr_size
    qr_y = FOOT_Y + (FOOT_H - qr_size) / 2.0
    ppt.add_rect(qr_x, qr_y, qr_size, qr_size, fill="FFFFFF", stroke=C_CYAN_BRIGHT, stroke_alpha=0.75, stroke_w=2.2, radius_pt=14, name="QRCard")
    ppt.add_image(qr_x + 12, qr_y + 12, qr_size - 24, qr_size - 24, f"{assets_dir}/qr-gewu-lab.png", aspect_fill=False, name="QRCode")
    ppt.add_text(qr_x - 168, qr_y + qr_size / 2.0 - 26, 152, 52, "手机扫码直达\n在线虚拟实验台",
                 size_pt=14.5, color="E2E8F0", bold=True, font=FONT_SANS, align="r", line_pct=130)

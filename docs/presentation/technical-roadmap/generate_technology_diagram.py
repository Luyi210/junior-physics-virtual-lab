"""Create a transparent vector technology architecture figure for a poster."""

from html import escape
from pathlib import Path


OUTPUT = Path(__file__).resolve().parent / "格物实验室_技术栈逻辑图.svg"
W, H = 5200, 2950
INK = "#19374B"
TEXT = "#27495B"
MUTED = "#607986"
RULE = "#C5D6DC"
TEAL = "#087E83"
BLUE = "#326DB0"
GREEN = "#278067"
AMBER = "#94600E"
PURPLE = "#7659A5"
S = []


def add(s):
    S.append(s)


def rect(x, y, w, h, *, r=25, stroke=RULE, sw=3, fill="#FFFFFF", dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" '
        f'fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')


def line(d, color=RULE, width=4, dash=None, arrow=False):
    ds = f' stroke-dasharray="{dash}"' if dash else ""
    marker = ' marker-end="url(#arrow)"' if arrow else ""
    add(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{width}" '
        f'stroke-linecap="round" stroke-linejoin="round"{ds}{marker}/>')


def circle(cx, cy, r, *, stroke=RULE, sw=3, fill="#FFFFFF"):
    add(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>')


def text(x, y, value, *, size=33, color=INK, weight=400, anchor="start", font="CN", extra=""):
    add(f'<text x="{x}" y="{y}" font-family="{font}" font-size="{size}" '
        f'font-weight="{weight}" fill="{color}" text-anchor="{anchor}" {extra}>'
        f'{escape(value)}</text>')


def chip(x, y, w, label, color, *, h=62, fill="#FFFFFF", dash=None):
    rect(x, y, w, h, r=h/2, stroke=color, sw=2, fill=fill, dash=dash)
    text(x+w/2, y+h*.67, label, size=28, color=color, weight=700, anchor="middle")


def panel_header(x, y, number, title, subtitle, color):
    rect(x, y, 56, 56, r=17, fill=color, stroke=color, sw=0)
    text(x+28, y+40, number, size=28, color="#FFFFFF", weight=700, anchor="middle", font="LATIN")
    text(x+78, y+40, title, size=46, color=INK, weight=700)
    text(x+78, y+87, subtitle, size=29, color=MUTED)


def core_node(x, y, w, color, symbol, name, title, rows):
    rect(x, y, w, 405, r=23, stroke="#B9D0D6", sw=3)
    rect(x, y, w, 10, r=5, stroke=color, sw=0, fill=color)
    circle(x+73, y+78, 39, stroke=color, sw=3)
    text(x+73, y+91, symbol, size=39, color=color, weight=700, anchor="middle")
    text(x+132, y+67, name, size=28, color=color, weight=700, font="LATIN")
    text(x+132, y+119, title, size=38, color=INK, weight=700)
    line(f"M{x+46} {y+151} H{x+w-46}", "#DCE7EA", 2)
    for i, row in enumerate(rows):
        circle(x+61, y+216+i*55, 6, stroke=color, sw=0, fill=color)
        text(x+85, y+226+i*55, row, size=29, color=TEXT)


add(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" role="img" aria-labelledby="title desc">')
add('<title id="title">格物实验室技术栈与逻辑关系</title>')
add('<desc id="desc">透明矢量技术架构图。用户从电脑或手机进入 React、TypeScript、Vite 网页。网页使用 SVG、Canvas、Konva 的二维渲染和 Three.js、React Three Fiber、Drei 的三维渲染，并引用物理计算、知识、辅导规则和数据契约。记录可留在浏览器，学校级数据与 DeepSeek 增强需要独立 Node.js API、数据库和服务器部署。</desc>')
add('''<defs>
  <marker id="arrow" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="11" markerHeight="11" orient="auto"><path d="M1 1 L11 6 L1 11" fill="none" stroke="#567E89" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></marker>
  <style><![CDATA[
    @font-face{font-family:CN;src:local('Hiragino Sans GB'),local('STHeiti'),local('PingFang SC')}
    @font-face{font-family:LATIN;src:local('Helvetica Neue'),local('Arial')}
  ]]></style>
</defs>''')

# Title; the canvas has no background rectangle.
rect(130, 86, 12, 140, r=6, stroke=TEAL, sw=0, fill=TEAL)
text(178, 130, "TECHNICAL ARCHITECTURE", size=30, color=TEAL, weight=700, font="LATIN", extra='letter-spacing="2"')
text(178, 220, "格物实验室｜技术栈与逻辑关系", size=77, color=INK, weight=750)
text(180, 283, "浏览器实时仿真  ·  共享物理内核  ·  可扩展教学后台", size=35, color=MUTED)
chip(4260, 122, 345, "公开演示已上线", GREEN)
chip(4630, 122, 430, "教学后台待部署", AMBER, dash="12 8")
line("M130 346 H5070", RULE, 3)

# Left: user devices, hand-drawn as vector line icons.
panel_header(130, 445, "1", "访问端", "学生 · 教师 · 访客", TEAL)
rect(160, 638, 493, 318, r=18, stroke=INK, sw=7)
rect(182, 660, 449, 266, r=8, stroke="#B9CCD3", sw=3)
line("M135 981 H678 L633 1023 H180 Z", INK, 7)
circle(516, 826, 72, stroke=TEAL, sw=6)
line("M471 826 H561 M516 781 V871", TEAL, 5)
rect(488, 1090, 168, 304, r=24, stroke=INK, sw=7)
rect(506, 1120, 132, 228, r=6, stroke="#B9CCD3", sw=3)
circle(572, 1370, 9, stroke=INK, sw=2)
text(160, 1494, "桌面 / 手机浏览器", size=37, color=INK, weight=700)
text(160, 1555, "实验操作与教学管理", size=31, color=MUTED)
line("M685 1050 H840", TEAL, 7, arrow=True)

# Centre: web application as a single composition containing the two view technologies.
rect(900, 445, 2330, 1450, r=35, stroke=TEAL, sw=5)
rect(900, 445, 2330, 134, r=34, stroke=TEAL, sw=0, fill=TEAL)
circle(953, 512, 10, stroke="#FFFFFF", sw=0, fill="#FFFFFF")
circle(986, 512, 10, stroke="#FFFFFF", sw=0, fill="#FFFFFF")
circle(1019, 512, 10, stroke="#FFFFFF", sw=0, fill="#FFFFFF")
text(1075, 525, "apps/web", size=45, color="#FFFFFF", weight=700, font="LATIN")
text(3100, 525, "浏览器应用", size=34, color="#FFFFFF", weight=600, anchor="end")
text(980, 653, "React 19", size=43, color=INK, weight=700, font="LATIN")
text(1275, 653, "+ TypeScript + Vite 7", size=40, color=INK, weight=600, font="LATIN")
text(980, 713, "页面与状态：React Router  ·  Zustand", size=32, color=MUTED)
line("M980 748 H3150", RULE, 2)

# Two rendering tracks inside the browser. The graphics are conceptual icons,
# not synthetic experiment data.
rect(980, 792, 1030, 676, r=22, stroke="#A7D4D3", sw=3)
rect(2120, 792, 1030, 676, r=22, stroke="#B5C8E4", sw=3)
chip(1022, 825, 188, "2D", TEAL)
text(1234, 870, "二维仿真", size=42, color=INK, weight=700)
chip(2162, 825, 188, "3D", BLUE)
text(2374, 870, "三维场景", size=42, color=INK, weight=700)

# Vector line art for a 2D physical display.
line("M1070 1195 H1900 M1160 1255 V965", "#9BB8BE", 3)
line("M1100 1128 C1190 1010 1280 1010 1370 1128 S1550 1246 1640 1128 S1820 1010 1910 1128", TEAL, 8)
for x, y in ((1190,1037),(1370,1128),(1550,1219),(1730,1037)):
    circle(x, y, 10, stroke=TEAL, sw=2, fill="#FFFFFF")
text(1495, 1342, "SVG · Canvas · Konva", size=34, color=TEAL, weight=700, anchor="middle", font="LATIN")
text(1495, 1407, "手机默认二维 · 读数与曲线", size=30, color=MUTED, anchor="middle")

# Vector wireframe cube for the 3D rendering track.
line("M2510 1016 L2690 936 L2860 1018 L2680 1100 Z", BLUE, 6)
line("M2510 1016 V1196 L2680 1282 V1100 M2860 1018 V1198 L2680 1282", BLUE, 6)
line("M2510 1196 L2690 1115 L2860 1198", "#9AB5D6", 4)
circle(2680, 1100, 13, stroke=BLUE, sw=3, fill="#FFFFFF")
text(2634, 1342, "Three.js · React Three Fiber · Drei", size=32, color=BLUE, weight=700, anchor="middle", font="LATIN")
text(2634, 1407, "桌面三维观察 · 按需加载", size=30, color=MUTED, anchor="middle")

line("M980 1535 H3150", RULE, 2)
text(980, 1611, "实验上下文", size=34, color=TEAL, weight=700)
text(1240, 1611, "参数 / 时钟 → 物理状态 → 读数 / 图表 → 助手提示", size=32, color=TEXT)
chip(980, 1690, 300, "初中 6 领域", TEAL)
chip(1302, 1690, 300, "高中 24 实验", BLUE)
chip(1624, 1690, 298, "光光 · 力力", AMBER)
chip(1944, 1690, 370, "学生 · 教师空间", PURPLE)
text(980, 1837, "实验展示与操作由网页负责；数值模型独立计算", size=31, color=MUTED)

# Shared core under the app. Each dependency is an actual package boundary.
line("M2065 1895 V2027", TEAL, 5, arrow=True)
text(900, 2060, "共享计算与教学模块", size=40, color=INK, weight=700)
text(900, 2110, "packages/* 不依赖页面实现", size=28, color=MUTED, font="LATIN")
core_node(900, 2185, 552, TEAL, "ƒ", "packages/physics", "物理计算", ["初高中仿真模型", "参数 / 单位 / 边界", "测量与曲线分析"])
core_node(1492, 2185, 552, BLUE, "K", "packages/knowledge", "知识内容", ["实验目录与教材", "概念图谱与生活案例", "检索依据"])
core_node(2084, 2185, 552, AMBER, "H", "packages/harness", "辅导规则", ["光光 / 力力本地判断", "操作证据与三级提示", "在线异常时回退"])
core_node(2676, 2185, 552, PURPLE, "{}", "packages/contracts", "数据契约", ["前后端共用类型", "任务 / 报告约束", "减少数据口径偏差"])

# Right: local and remote paths have distinct connection styles and status.
line("M3230 1070 H3445", GREEN, 6, arrow=True)
rect(3520, 445, 1550, 803, r=31, stroke=GREEN, sw=4)
panel_header(3570, 503, "3", "本机演示", "当前公开网页路径", GREEN)
line("M3570 631 H5018", "#D4E3E1", 2)
text(3570, 711, "localStorage · IndexedDB", size=40, color=GREEN, weight=700, font="LATIN")
text(3570, 781, "实验档案 / 本机笔记 / CSV 导出", size=31, color=TEXT)
text(3570, 856, "光光与力力的本地规则即时可用", size=31, color=TEXT)
line("M3570 920 H5018", "#D4E3E1", 2)
text(3570, 1007, "GitHub Actions → GitHub Pages", size=36, color=INK, weight=700, font="LATIN")
text(3570, 1071, "类型 / 测试 / 知识评估 / 构建 / 发布", size=31, color=MUTED)
chip(3570, 1121, 300, "已上线", GREEN)
text(3900, 1165, "同一浏览器内体验，不跨设备同步", size=29, color=MUTED)

line("M3230 1765 H3445", AMBER, 6, dash="17 13", arrow=True)
rect(3520, 1420, 1550, 1170, r=31, stroke=AMBER, sw=4, dash="20 13")
panel_header(3570, 1478, "4", "独立教学后台", "代码已实现，尚需服务器部署", AMBER)
line("M3570 1608 H5018", "#E8DDC8", 2)
text(3570, 1689, "apps/api · Node.js 24", size=42, color=AMBER, weight=700, font="LATIN")
text(3570, 1760, "学校账号 / 班级 / 任务 / 报告 / 反馈", size=31, color=TEXT)
line("M3570 1805 H5018", "#E8DDC8", 2)
rect(3570, 1855, 690, 395, r=24, stroke="#D6C3A0", sw=2)
rect(4300, 1855, 718, 395, r=24, stroke="#D6C3A0", sw=2)
text(3615, 1930, "数据存储", size=34, color=INK, weight=700)
text(3615, 2003, "SQLite", size=33, color=AMBER, weight=700, font="LATIN")
text(3615, 2057, "或 PostgreSQL", size=33, color=AMBER, weight=700, font="LATIN")
text(3615, 2141, "账号 / 课堂 / 学习记录", size=28, color=MUTED)
text(4345, 1930, "知识与模型", size=34, color=INK, weight=700)
text(4345, 2003, "知识图谱 · RAG", size=31, color=AMBER, weight=700)
text(4345, 2057, "DeepSeek SDK", size=31, color=AMBER, weight=700, font="LATIN")
text(4345, 2141, "在线增强按需配置", size=28, color=MUTED)
line("M3570 2310 H5018", "#E8DDC8", 2)
text(3570, 2390, "部署路径  腾讯云 · HTTPS · Nginx", size=34, color=INK, weight=700)
text(3570, 2450, "physics.xianghuiacademy.cn", size=30, color=AMBER, font="LATIN")
text(3570, 2530, "学校数据与在线助手需完成联调和验收", size=28, color=MUTED)

# Footer status; no boxed page background, no raster graphics.
line("M130 2750 H5070", RULE, 3)
text(130, 2820, "技术主线", size=31, color=TEAL, weight=700)
text(300, 2820, "React 网页 → physics 计算 → SVG / Canvas / Three.js 呈现 → harness / knowledge 解释 → 本机存储或 Node API", size=31, color=INK)
text(130, 2890, "说明：二维 / 三维是呈现方式；真实学校账号、跨设备教学数据与在线模型服务依赖右侧待部署后台。", size=28, color=MUTED)
text(5070, 2890, "SOURCE-BASED  ·  2026-11-21", size=25, color=MUTED, weight=600, anchor="end", font="LATIN")

add('</svg>')
OUTPUT.write_text("\n".join(S), encoding="utf-8")
print(OUTPUT)

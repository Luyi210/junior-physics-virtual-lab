"""Generate the reference-inspired layered technology architecture as SVG.

The full canvas is transparent. All text, rules, arrows and cells are vectors.
"""

from html import escape
from pathlib import Path


OUT = Path(__file__).resolve().parent / "格物实验室_分层技术架构大图_大字版.svg"
W, H = 6500, 4200
INK = "#1B3447"
MUTED = "#536A7B"
BLUE = "#377EAC"
TEAL = "#16858B"
CORAL = "#BB6A6B"
VIOLET = "#73649A"
GREEN = "#5F8E53"
AMBER = "#916318"
S = []


def add(s):
    S.append(s)


def box(x, y, w, h, fill="#FFFFFF", stroke="#B6CBD3", sw=2, r=12, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" '
        f'fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')


def line(d, color="#A8BFC8", sw=3, dash=None):
    ds = f' stroke-dasharray="{dash}"' if dash else ""
    add(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{sw}" '
        f'stroke-linecap="round" stroke-linejoin="round"{ds}/>')


def txt(x, y, s, size=32, color=INK, weight=400, anchor="start", font="CN", extra=""):
    add(f'<text x="{x}" y="{y}" fill="{color}" font-size="{size}" font-weight="{weight}" '
        f'font-family="{font}" text-anchor="{anchor}" {extra}>{escape(s)}</text>')


def cell(x, y, w, h, title, detail="", *, color=INK, fill="#FFFFFF", stroke="#BED0D5", title_size=60, detail_size=48):
    box(x, y, w, h, fill, stroke, 2, 10)
    if detail:
        txt(x+w/2, y+h/2-28, title, title_size, color, 700, "middle")
        txt(x+w/2, y+h/2+68, detail, detail_size, MUTED, 400, "middle")
    else:
        txt(x+w/2, y+h/2+20, title, title_size, color, 700, "middle")


def layer_label(x, y, number, label, color):
    box(x, y, 82, 82, color, color, 0, 41)
    txt(x+41, y+57, number, 38, "#FFFFFF", 750, "middle", "LATIN")
    txt(x+106, y+64, label, 66, INK, 750)


def up_arrow(cx, bottom, top, color=INK):
    add(f'<path d="M{cx-17} {bottom} V{top+34} H{cx-45} L{cx} {top} L{cx+45} {top+34} '
        f'H{cx+17} V{bottom} Z" fill="{color}"/>')


add(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" role="img" aria-labelledby="title desc">')
add('<title id="title">格物实验室分层技术架构大图</title>')
add('<desc id="desc">分层平台架构图。自下而上依次为工程底座、数据与服务、共享物理与教学模型、仿真呈现与交互、前端应用。右侧是当前上线状态。公开演示已在 GitHub Pages 运行；Node API、数据库和在线模型的正式服务仍需部署。</desc>')
add('''<defs><style><![CDATA[
  @font-face{font-family:CN;src:local('Hiragino Sans GB'),local('STHeiti'),local('PingFang SC')}
  @font-face{font-family:LATIN;src:local('Helvetica Neue'),local('Arial')}
]]></style></defs>''')

# No page background: the architecture uses white and pastel interior cells only.
txt(3250, 142, "格物实验室 · 分层技术架构", 81, INK, 750, "middle")
txt(3250, 208, "PHYSICS LAB  /  LAYERED TECHNOLOGY ARCHITECTURE", 29, BLUE, 700, "middle", "LATIN", 'letter-spacing="3"')
line("M150 261 H6350", "#C6D4D9", 3)

# Deliberate vertical dependency arrows echo the supplied example.
for bottom, top in ((864,786),(1650,1570),(2470,2388),(3280,3195)):
    up_arrow(325, bottom, top)
txt(318, 692, "技术能力", 48, MUTED, 500, "middle")
txt(318, 752, "向上支撑", 48, MUTED, 500, "middle")

# 1. Frontend application band.
layer_label(150, 351, "05", "前端应用", BLUE)
txt(5230, 409, "apps/web", 53, BLUE, 700, "end", "LATIN")
top_items = [
    ("初中实验空间", "六领域 · 21 个课堂入口"),
    ("高中实验室", "24 项开放实验"),
    ("光光 / 力力", "实验状态驱动的辅导"),
    ("学生记录", "本机档案与课堂报告"),
    ("教师工作台", "班级 · 备课 · 反馈"),
]
for i, (title, detail) in enumerate(top_items):
    cell(500+i*958, 472, 936, 286, title, detail, color=INK, stroke=BLUE, title_size=66, detail_size=51)
add('<path d="M5308 584 H5385 V565 L5435 615 L5385 665 V646 H5308 Z" fill="#1B3447"/>')

# 2. Presentation and interaction with a deliberately dashed region boundary.
box(150, 861, 5180, 713, "#F5FAFB", CORAL, 5, 14, "17 11")
layer_label(190, 892, "04", "仿真呈现与交互", CORAL)
txt(5245, 949, "浏览器端运行", 48, CORAL, 700, "end")
line("M2710 998 V1525", "#D6E4E7", 3, "8 9")
txt(1515, 1048, "二维可视化 / 移动端适配", 61, INK, 700, "middle")
txt(4000, 1048, "三维可视化 / 实验操作", 61, INK, 700, "middle")
two_d = [
    ("SVG + Canvas", "装置、图表和动态绘制"),
    ("Konva", "可拖动器材与光具座"),
    ("二维回退", "手机默认二维；低性能设备适配"),
    ("实时反馈", "参数、读数、曲线同步更新"),
]
three_d = [
    ("Three.js", "WebGL 三维场景"),
    ("React Three Fiber", "React 场景组件"),
    ("Drei", "相机与交互辅助"),
    ("仿真时钟", "时间控制与状态推进"),
]
for i, (title, detail) in enumerate(two_d):
    col, row = i%2, i//2
    cell(500+col*1080, 1105+row*218, 1038, 193, title, detail, color=TEAL, stroke="#B9D9DC", title_size=60, detail_size=47)
for i, (title, detail) in enumerate(three_d):
    col, row = i%2, i//2
    cell(2780+col*1180, 1105+row*218, 1130, 193, title, detail, color=BLUE, stroke="#C8D7E7", title_size=60, detail_size=47)

# 3. Shared models. Each technology package has two explicit responsibilities.
box(150, 1656, 5180, 741, "#EAF6F7", "#8DC5CC", 3, 14)
layer_label(190, 1686, "03", "共享模型与教学决策", TEAL)
txt(5245, 1743, "前后端按需共用", 48, TEAL, 700, "end")
modules = [
    ("packages/physics", "纯物理计算", "初中六领域模型", "高中 24 项模型 / 测量分析", TEAL),
    ("packages/knowledge", "教材与知识图谱", "实验目录与课程关联", "概念图谱 / 生活案例", BLUE),
    ("packages/harness", "光光与力力规则", "操作证据与异常诊断", "三级提示 / 本地回退", AMBER),
    ("packages/contracts", "共享数据契约", "请求响应与类型", "身份 / 任务 / 报告约定", VIOLET),
]
for i, (package, heading, a, b, color) in enumerate(modules):
    x=500+i*1195
    box(x, 1823, 1152, 500, "#FFFFFF", "#B8D2D7", 2, 12)
    box(x, 1823, 1152, 78, color, color, 0, 10)
    txt(x+576, 1877, package, 49, "#FFFFFF", 700, "middle", "LATIN")
    txt(x+576, 1967, heading, 59, INK, 700, "middle")
    cell(x+38, 2004, 1076, 129, a, color=color, stroke="#D3E2E6", title_size=58)
    cell(x+38, 2151, 1076, 129, b, color=color, stroke="#D3E2E6", title_size=58)

# 4. Current local path versus backend path, distinctly marked.
box(150, 2478, 5180, 721, "#F4F2F8", "#C7BCD8", 3, 14)
layer_label(190, 2508, "02", "数据与服务", VIOLET)
line("M2740 2618 V3151", "#DAD5E6", 3, "9 9")
txt(1610, 2639, "公开演示路径", 62, INK, 700, "middle")
txt(4020, 2639, "学校级正式服务路径", 62, INK, 700, "middle")
box(2350, 2577, 285, 62, "#FFFFFF", GREEN, 2, 31)
txt(2492, 2623, "已上线", 42, GREEN, 700, "middle")
box(4790, 2577, 292, 62, "#FFFFFF", AMBER, 2, 31, "10 8")
txt(4936, 2623, "待部署", 42, AMBER, 700, "middle")
local = [
    ("localStorage", "本机实验档案"),
    ("IndexedDB", "本地项目与记录"),
    ("CSV 导出", "数据备份与分享"),
    ("GitHub Pages", "前端静态网站"),
]
remote = [
    ("apps/api · Node.js 24", "学校账号 / 班级 / 任务"),
    ("SQLite / PostgreSQL", "教学数据与学习报告"),
    ("知识图谱 / RAG", "上下文检索与解释"),
    ("DeepSeek SDK", "可选在线对话增强"),
]
for i, (title, detail) in enumerate(local):
    col,row=i%2,i//2
    cell(500+col*1080, 2702+row*210, 1038, 195, title, detail, color=GREEN, stroke="#BED8CD", title_size=60, detail_size=48)
for i, (title, detail) in enumerate(remote):
    col,row=i%2,i//2
    cell(2780+col*1180, 2702+row*210, 1130, 195, title, detail, color=AMBER, stroke="#DACDB8", title_size=60, detail_size=48)

# 5. Engineering base: verifies and delivers the layers above.
box(150, 3294, 6200, 720, "#F1F8EF", GREEN, 5, 15, "20 12")
layer_label(190, 3326, "01", "工程底座", GREEN)
txt(6260, 3382, "从代码仓库到可运行网页", 48, GREEN, 700, "end")
foundation = [
    ("React 19 + Vite 7", "交互界面与构建"),
    ("TypeScript 5.8", "类型与接口约束"),
    ("npm workspaces", "模块化单仓库"),
    ("React Router + Zustand", "页面路由与状态"),
    ("Vitest + node:test", "前后端自动测试"),
    ("GitHub Actions", "检查、构建与发布"),
    ("Linux 部署模板", "Nginx / systemd / HTTPS"),
]
for i, (title, detail) in enumerate(foundation):
    cell(500+i*825, 3525, 800, 302, title, detail, color=GREEN, stroke="#AAC9A6", title_size=52, detail_size=44)

# Right-side status rail occupies the same role as the sample's monitoring rail.
box(5450, 351, 900, 2848, "#FDF0EF", "#E2ABA7", 3, 15)
txt(5900, 425, "质量与上线状态", 64, INK, 750, "middle")
line("M5500 457 H6300", "#E5C5C2", 2)
status_rows = [
    ("静态演示", "初中 / 高中 / 教师演示已上线", GREEN),
    ("自动检查", "类型 · 测试 · 架构 · 知识评估", BLUE),
    ("本地智能辅导", "光光 / 力力规则可直接使用", TEAL),
    ("真实学校数据", "账号 · 班级 · 报告需启动 API", AMBER),
    ("在线模型服务", "密钥与后台配置后启用", AMBER),
    ("正式子域名", "DNS / HTTPS / 服务器待联调", AMBER),
]
for i, (title, detail, color) in enumerate(status_rows):
    y=502+i*417
    box(5500, y, 800, 367, "#FFFFFF", "#E2C5C1", 2, 9)
    box(5500, y, 10, 367, color, color, 0, 3)
    txt(5548, y+96, title, 58, color, 700)
    line(f"M5548 {y+117} H6252", "#E6D2CF", 2)
    txt(5548, y+196, detail, 44, MUTED)
    if i in (3,4,5):
        box(5548, y+245, 230, 63, "#FFFFFF", color, 2, 31, "10 8")
        txt(5663, y+291, "待部署", 43, color, 700, "middle")
    else:
        box(5548, y+245, 230, 63, "#FFFFFF", color, 2, 31)
        txt(5663, y+291, "当前可用", 43, color, 700, "middle")

# Key, source note and deployment boundary.
txt(190, 4092, "图例：实线为当前公开演示；虚线为待部署后台。物理数值由纯计算模型给出。", 43, MUTED)
txt(6310, 4092, "SOURCE-BASED  ·  2026-11-21", 25, MUTED, 600, "end", "LATIN")
add('</svg>')
OUT.write_text("\n".join(S), encoding="utf-8")
print(OUT)

"""Draw the physics lab architecture as a transparent, poster-ready SVG.

The figure is an editorial schematic: connections indicate the main information
flow, while labels are checked against the current repository architecture.
"""

from html import escape
from pathlib import Path


OUT = Path(__file__).resolve().parent / "格物实验室_学术海报技术逻辑图.svg"
W, H = 5200, 3310
INK = "#183349"
MUTED = "#547082"
LINE = "#ADC4CC"
TEAL = "#147F7A"
BLUE = "#3B70B1"
AMBER = "#98600B"
PURPLE = "#76589C"
S = []


def emit(value):
    S.append(value)


def rect(x, y, w, h, *, r=24, fill="#FFFFFF", stroke=LINE, sw=3, dash=None):
    extra = f' stroke-dasharray="{dash}"' if dash else ""
    emit(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" '
         f'fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{extra}/>')


def path(d, *, color=LINE, sw=4, dash=None, arrow=False):
    extra = f' stroke-dasharray="{dash}"' if dash else ""
    marker = ' marker-end="url(#arrow)"' if arrow else ""
    emit(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{sw}" '
         f'stroke-linecap="round" stroke-linejoin="round"{extra}{marker}/>')


def circle(cx, cy, radius, *, fill="#FFFFFF", stroke=LINE, sw=3):
    emit(f'<circle cx="{cx}" cy="{cy}" r="{radius}" fill="{fill}" '
         f'stroke="{stroke}" stroke-width="{sw}"/>')


def text(x, y, value, *, size=34, color=INK, weight=400, anchor="start", family="CN", ls=None):
    letter = f' letter-spacing="{ls}"' if ls is not None else ""
    emit(f'<text x="{x}" y="{y}" fill="{color}" font-family="{family}" '
         f'font-size="{size}" font-weight="{weight}" text-anchor="{anchor}"{letter}>'
         f'{escape(value)}</text>')


def tag(x, y, value, color, *, w, light="#FFFFFF", h=62):
    rect(x, y, w, h, r=h/2, fill=light, stroke=color, sw=2)
    text(x+w/2, y+h*0.68, value, size=28, color=color, weight=700, anchor="middle")


def section_label(x, y, number, label, color=TEAL):
    circle(x+27, y-12, 27, fill=color, stroke=color, sw=0)
    text(x+27, y-2, number, size=27, color="#FFFFFF", weight=700, anchor="middle", family="LATIN")
    text(x+74, y, label, size=36, color=INK, weight=700)


def feature_card(x, accent, number, title, subtitle, icon, lines, chips):
    y, w, h = 860, 1180, 610
    rect(x, y, w, h, r=29, fill="#FFFFFF", stroke="#C6D6DD", sw=3)
    rect(x, y, w, 14, r=7, fill=accent, stroke=accent, sw=0)
    circle(x+88, y+95, 52, fill="#FFFFFF", stroke=accent, sw=4)
    text(x+88, y+111, icon, size=48, color=accent, weight=700, anchor="middle")
    text(x+166, y+84, f"0{number}", size=29, color=accent, weight=700, family="LATIN")
    text(x+166, y+139, title, size=49, color=INK, weight=700)
    text(x+58, y+211, subtitle, size=31, color=MUTED)
    path(f"M{x+58} {y+243} H{x+w-58}", color="#D8E4E8", sw=2)
    for i, value in enumerate(lines):
        circle(x+78, y+303+i*60, 7, fill=accent, stroke=accent, sw=0)
        text(x+111, y+313+i*60, value, size=31, color=INK)
    for i, (value, ww) in enumerate(chips):
        tag(x+58+sum(v[1]+18 for v in chips[:i]), y+521, value, accent, w=ww, light="#FFFFFF", h=55)


def core_card(x, accent, name, title, lines, icon):
    y, w, h = 1862, 962, 412
    rect(x, y, w, h, r=24, fill="#FFFFFF", stroke="#C9D9DF", sw=3)
    rect(x+31, y+34, 72, 72, r=18, fill="#FFFFFF", stroke=accent, sw=3)
    text(x+67, y+86, icon, size=41, color=accent, weight=700, anchor="middle")
    text(x+124, y+73, name, size=29, color=accent, weight=700, family="LATIN")
    text(x+124, y+126, title, size=37, color=INK, weight=700)
    path(f"M{x+36} {y+156} H{x+w-36}", color="#D9E4E8", sw=2)
    for i, value in enumerate(lines):
        text(x+40, y+220+i*52, value, size=29, color=INK)


emit(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" role="img" aria-labelledby="title desc">')
emit('<title id="title">格物实验室：学术海报技术逻辑图</title>')
emit('<desc id="desc">透明底矢量图。学生和教师通过 React 网页进入初中、高中、助手与教学空间；实验上下文连接物理、知识、辅导、数据契约和本机数据模块。当前 GitHub Pages 提供静态演示，学校账号、跨设备报告与在线模型需要独立教学后台部署。</desc>')
emit('''<defs>
  <marker id="arrow" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto" viewBox="0 0 12 12"><path d="M1 1 L11 6 L1 11" fill="none" stroke="#5D8490" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></marker>
  <style><![CDATA[
  @font-face{font-family:CN;src:local('Hiragino Sans GB'),local('STHeiti'),local('PingFang SC')}
  @font-face{font-family:LATIN;src:local('Helvetica Neue'),local('Arial')}
  ]]></style>
</defs>''')

# Header: the canvas deliberately has no page/background rectangle.
rect(130, 88, 13, 151, r=6, fill=TEAL, stroke=TEAL, sw=0)
text(182, 138, "GEWU PHYSICS LAB  /  SYSTEM ARCHITECTURE", size=29, color=TEAL, weight=700, family="LATIN", ls=2)
text(182, 223, "格物实验室｜虚拟实验教学平台技术逻辑图", size=68, color=INK, weight=750)
text(184, 284, "交互实验  →  物理模型  →  证据与辅导  →  学习记录  →  教学反馈", size=34, color=MUTED)
tag(3950, 147, "公开演示可用", TEAL, w=305, h=65)
tag(4280, 147, "需教学后台上线", AMBER, w=365, h=65)
tag(4670, 147, "待部署与验收", PURPLE, w=360, h=65)
path("M130 340 H5070", color="#BDCDD3", sw=3)

# User/application entry.
section_label(130, 422, "1", "用户访问与统一入口")
tag(130, 490, "学生 / 访客", TEAL, w=300, h=73)
tag(455, 490, "教师", BLUE, w=210, h=73)
tag(690, 490, "电脑 / 手机浏览器", PURPLE, w=400, h=73)
path("M1110 526 H1280", color="#7294A1", sw=5, arrow=True)
rect(1320, 459, 2570, 182, r=30, fill="#FFFFFF", stroke=TEAL, sw=4)
circle(1400, 550, 50, fill="#FFFFFF", stroke=TEAL, sw=4)
for angle in (0, 60, 120):
    emit(f'<ellipse cx="1400" cy="550" rx="29" ry="11" fill="none" stroke="{TEAL}" '
         f'stroke-width="3" transform="rotate({angle} 1400 550)"/>')
circle(1400, 550, 5, fill=TEAL, stroke=TEAL, sw=0)
text(1490, 531, "统一网页入口  ·  apps/web", size=43, color=INK, weight=700)
text(1490, 589, "React 19  +  TypeScript  +  Vite 7  +  React Router  +  Zustand", size=34, color=MUTED, family="LATIN")
tag(4010, 504, "响应式页面", BLUE, w=280, h=68)
tag(4315, 504, "手机二维优先", BLUE, w=350, h=68)
tag(4690, 504, "桌面可用三维", BLUE, w=350, h=68)

# Web entry to four experience lanes; solid spine makes the topology explicit.
path("M2600 642 V753", color="#7294A1", sw=5)
path("M720 753 H4500", color="#7294A1", sw=5)
for cx in (720, 1980, 3240, 4500):
    circle(cx, 753, 11, fill="#FFFFFF", stroke="#7294A1", sw=5)
    path(f"M{cx} 764 V826", color="#7294A1", sw=4, arrow=True)
section_label(130, 804, "2", "产品功能层")

feature_card(130, TEAL, 1, "初中实验空间", "六大领域 · 自由探索 · 装置交互", "光", [
    "光学 / 声学 / 力学 / 电学",
    "热学 / 质量与密度测量",
    "拖动、调参、读数、撤销与导出",
], [("21 个课堂入口", 310), ("二维 / 三维", 260)])
feature_card(1390, BLUE, 2, "高中实验室", "24 项开放实验 · 独立工作台", "∑", [
    "运动与力 / 电磁 / 光 / 热 / 近代物理",
    "时钟、参数、图表与仪器读数",
    "自动采样、手动测量与拟合分析",
], [("24 项实验", 245), ("手机二维优先", 310)])
feature_card(2650, AMBER, 3, "光光 + 力力", "依照当前实验状态的辅导助手", "✦", [
    "识别装置条件与操作证据",
    "三级提示：观察 → 操作 → 自检",
    "追问、错误提醒与生活情境解释",
], [("本地规则可用", 295), ("在线 AI 需后台", 340)])
feature_card(3910, PURPLE, 4, "教学协同空间", "学生记录 · 教师课堂 · 反馈闭环", "课", [
    "班级、课例、任务与课堂活动",
    "预测、数据、结论、疑问与报告",
    "教师反馈、版本修订与权限隔离",
], [("公开站为演示", 285), ("真实数据需后台", 355)])

# Experiment state bus is the semantic pivot between UI and pure modules.
for cx in (720, 1980, 3240, 4500):
    path(f"M{cx} 1470 V1547", color="#9BB4BB", sw=4)
path("M720 1547 H4500", color="#9BB4BB", sw=4)
path("M2600 1547 V1585", color="#5D8490", sw=5, arrow=True)
rect(1170, 1628, 2860, 132, r=66, fill="#FFFFFF", stroke=INK, sw=4)
circle(1264, 1694, 38, fill=INK, stroke=INK, sw=0)
text(1264, 1709, "↔", size=39, color="#FFFFFF", weight=700, anchor="middle")
text(1345, 1713, "统一实验上下文：参数  ·  运行状态  ·  模型读数  ·  学生操作证据", size=38, color=INK, weight=700)
text(130, 1690, "界面只呈现、操作与保存；", size=31, color=MUTED)
text(130, 1735, "物理结果由纯模型给出", size=31, color=MUTED)
text(4095, 1690, "助手读取受校验的状态；", size=31, color=MUTED)
text(4095, 1735, "旧回答不充当新测量", size=31, color=MUTED)

section_label(130, 1815, "3", "共享计算与教学能力")
path("M2600 1760 V1837", color="#7294A1", sw=4)
path("M612 1837 H4590", color="#7294A1", sw=4)
for cx in (611, 1609, 2607, 3605, 4603):
    path(f"M{cx} 1837 V1853", color="#7294A1", sw=4, arrow=True)

core_card(130, TEAL, "packages/physics", "独立物理计算引擎", [
    "初高中参数、公式与边界约束",
    "仿真状态、有效读数与单位",
    "曲线、控制变量与测量分析",
], "ƒ")
core_card(1128, BLUE, "packages/knowledge", "教材与知识网络", [
    "实验目录、课程关联与概念图谱",
    "物理原理、生活联系和知识检索",
    "初高中共用的内容来源",
], "K")
core_card(2126, AMBER, "packages/harness", "实验辅导决策", [
    "光光 / 力力的本地诊断规则",
    "三级提示、异常条件与追问",
    "证据校验和离线回退",
], "H")
core_card(3124, PURPLE, "packages/contracts", "共享数据契约", [
    "前后端统一类型与请求结构",
    "账号、任务、报告与实验约束",
    "保证模块边界与数据口径",
], "C")
core_card(4122, BLUE, "apps/web/src/data", "前端记录与同步", [
    "浏览器本机记录、档案与 CSV",
    "任务事件、身份作用域与恢复",
    "按需调用独立教学后台",
], "D")

# Deployment: two branches, visibly different status. Avoid claiming live API.
section_label(130, 2390, "4", "数据路径与交付状态")
path("M4603 2274 V2340", color="#7294A1", sw=4)
path("M1350 2340 H4470", color="#7294A1", sw=4)
path("M1350 2340 V2450", color=TEAL, sw=5, arrow=True)
path("M3850 2340 V2450", color=AMBER, sw=5, dash="16 12", arrow=True)

rect(130, 2480, 2390, 520, r=30, fill="#FFFFFF", stroke=TEAL, sw=4)
rect(130, 2480, 2390, 14, r=7, fill=TEAL, stroke=TEAL, sw=0)
text(185, 2564, "A  当前公开演示", size=43, color=TEAL, weight=700)
tag(2030, 2513, "已运行", TEAL, w=375, h=62)
text(185, 2640, "GitHub Actions → 类型 / 测试 / 知识评估 / 构建 → GitHub Pages", size=31, color=INK)
text(185, 2710, "浏览器本机：localStorage / IndexedDB / CSV；本地规则辅导", size=31, color=INK)
text(185, 2780, "初中、高中和教师演示页可直接打开；记录留在当前浏览器", size=31, color=INK)
path("M185 2822 H2455", color="#D1E1E4", sw=2)
text(185, 2890, "网址  luyi210.github.io/junior-physics-virtual-lab/", size=30, color=TEAL, family="LATIN")
text(185, 2947, "不提供真实学校账号、跨设备同步或在线模型服务", size=28, color=MUTED)

rect(2680, 2480, 2390, 520, r=30, fill="#FFFFFF", stroke=AMBER, sw=4, dash="18 12")
rect(2680, 2480, 2390, 14, r=7, fill=AMBER, stroke=AMBER, sw=0)
text(2735, 2564, "B  独立教学后台", size=43, color=AMBER, weight=700)
tag(4585, 2513, "待部署", AMBER, w=370, h=62)
text(2735, 2640, "Node.js 24 API → 学校 / 班级 / 任务 / 报告 / 教师反馈", size=31, color=INK)
text(2735, 2710, "SQLite 或 PostgreSQL → 知识图谱 / RAG → 可选在线模型", size=31, color=INK)
text(2735, 2780, "腾讯云：DNS / HTTPS / Nginx / 独立 Web + API 服务", size=31, color=INK)
path("M2735 2822 H5005", color="#E8DFD0", sw=2)
text(2735, 2890, "预定域名  physics.xianghuiacademy.cn", size=30, color=AMBER, family="LATIN")
text(2735, 2947, "服务器联调、实际账号和手机端到端验收尚未完成", size=28, color=MUTED)

# Compact technical legend; the research app is separate from the teaching runtime.
path("M130 3075 H5070", color="#BDCDD3", sw=3)
text(130, 3152, "主流程：用户 → 网页 → 实验功能 → 共享模型与规则 → 本机记录 / 教学后台", size=31, color=INK, weight=700)
text(130, 3213, "图示说明：实线表示当前可用路径，虚线表示需部署路径；初中 21 个课堂入口，高中 24 项开放实验。", size=28, color=MUTED)
text(5070, 3213, "独立支线：apps/optics-research（光学论文研究应用）", size=27, color=MUTED, anchor="end")

emit('</svg>')
OUT.write_text("\n".join(S), encoding="utf-8")
print(OUT)

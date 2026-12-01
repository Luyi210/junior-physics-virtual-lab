"""Generate a transparent, editable mind map for an academic poster."""

from html import escape
from pathlib import Path


OUT = Path(__file__).resolve().parent / "格物实验室_产品技术思维导图.svg"
W, H = 6500, 4700
INK = "#1B3447"
MUTED = "#526B7B"
PALETTE = {
    "junior": "#087F79",
    "senior": "#326FA7",
    "assistant": "#96600A",
    "teaching": "#7653A0",
    "technology": "#426784",
    "data": "#2E7C5D",
}
S = []


def add(value):
    S.append(value)


def text(x, y, value, size, color=INK, weight=400, anchor="start", family="CN", extra=""):
    add(f'<text x="{x}" y="{y}" font-family="{family}" font-size="{size}" '
        f'font-weight="{weight}" fill="{color}" text-anchor="{anchor}" {extra}>'
        f'{escape(value)}</text>')


def path(d, color, width, opacity=1, dash=None):
    dashes = f' stroke-dasharray="{dash}"' if dash else ""
    add(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{width}" '
        f'opacity="{opacity}" stroke-linecap="round" stroke-linejoin="round"{dashes}/>')


def circle(x, y, r, fill, stroke="none", sw=0, opacity=1):
    add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" stroke="{stroke}" '
        f'stroke-width="{sw}" opacity="{opacity}"/>')


def rect(x, y, w, h, r, fill, stroke="none", sw=0, opacity=1, dash=None):
    dashes = f' stroke-dasharray="{dash}"' if dash else ""
    add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" '
        f'fill="{fill}" stroke="{stroke}" stroke-width="{sw}" opacity="{opacity}"{dashes}/>')


def ellipse(cx, cy, rx, ry, fill, stroke="none", sw=0, opacity=1):
    add(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{fill}" '
        f'stroke="{stroke}" stroke-width="{sw}" opacity="{opacity}"/>')


def connector(a, b, color, width=7, dash=None):
    x1, y1 = a
    x2, y2 = b
    dx, dy = x2-x1, y2-y1
    if abs(dx) > abs(dy):
        c1 = (x1+dx*.44, y1)
        c2 = (x2-dx*.44, y2)
    else:
        c1 = (x1, y1+dy*.44)
        c2 = (x2, y2-dy*.44)
    path(f'M{x1:.1f} {y1:.1f} C{c1[0]:.1f} {c1[1]:.1f} '
         f'{c2[0]:.1f} {c2[1]:.1f} {x2:.1f} {y2:.1f}', color, width, .77, dash)


def leaf(cx, cy, title, detail, color, w=650, h=132, pending=False):
    rect(cx-w/2, cy-h/2, w, h, h/2, "#FFFFFF", color, 3, 1, "13 9" if pending else None)
    circle(cx-w/2+32, cy, 7, color)
    text(cx+10, cy-5, title, 35, INK, 700, "middle")
    text(cx+10, cy+38, detail, 27, MUTED, 400, "middle")


def root(cx, cy, number, title, subtitle, color, w=680, h=186):
    rect(cx-w/2, cy-h/2, w, h, 93, color)
    circle(cx-w/2+64, cy, 41, "none", "#FFFFFF", 3, .9)
    text(cx-w/2+64, cy+11, number, 32, "#FFFFFF", 700, "middle", "LATIN")
    text(cx+30, cy-7, title, 51, "#FFFFFF", 700, "middle")
    text(cx+30, cy+46, subtitle, 28, "#FFFFFF", 400, "middle", extra='opacity="0.92"')


def make_cluster(key, root_data, leaves):
    cx, cy, number, title, subtitle = root_data
    color = PALETTE[key]
    for leaf_data in leaves:
        lx, ly = leaf_data[:2]
        connector((cx, cy), (lx, ly), color, 6, "10 10" if (len(leaf_data)>6 and leaf_data[6]) else None)
    for leaf_data in leaves:
        leaf(*leaf_data[:4], color, *leaf_data[4:])
    root(cx, cy, number, title, subtitle, color)


add(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" role="img" aria-labelledby="title desc">')
add('<title id="title">格物实验室产品技术思维导图</title>')
add('<desc id="desc">透明底放射式思维导图。中心是格物实验室，六个主枝分别为初中实验、高中实验、光光和力力、教学协同、技术底座、数据与部署。子枝列出主要功能和实现技术，虚线表示待部署的服务器能力。</desc>')
add('''<defs><style><![CDATA[
  @font-face{font-family:CN;src:local('Hiragino Sans GB'),local('STHeiti'),local('PingFang SC')}
  @font-face{font-family:LATIN;src:local('Helvetica Neue'),local('Arial')}
]]></style></defs>''')

# Editorial heading, outside the mind map. There is intentionally no canvas fill.
rect(122, 80, 12, 143, 6, INK)
text(173, 130, "GEWU PHYSICS LAB  /  PRODUCT × TECHNOLOGY", 30, PALETTE["junior"], 700, family="LATIN", extra='letter-spacing="2"')
text(173, 222, "格物实验室 · 产品技术思维导图", 82, INK, 750)
text(174, 287, "虚拟实验  ×  物理模型  ×  智能辅导  ×  教学协同", 37, MUTED)
path("M122 346 H6380", "#B6C8D0", 3)

# Primary branches are drawn behind the centre and all leaf nodes.
CC = (3250, 2400)
primary = [
    ((1950,1120), PALETTE["junior"]),
    ((4550,1120), PALETTE["senior"]),
    ((5400,2400), PALETTE["assistant"]),
    ((4550,3700), PALETTE["teaching"]),
    ((1950,3700), PALETTE["technology"]),
    ((1000,2400), PALETTE["data"]),
]
for target, color in primary:
    connector(CC, target, color, 20)

clusters = [
    ("junior", (1950,1120,"01","初中实验","6 领域 · 21 个课堂入口"), [
        (900,550,"光学","反射 · 折射 · 透镜",650),
        (1800,500,"声学","振动 · 传播 · 音调",650),
        (2800,550,"力学","运动 · 杠杆 · 浮力",650),
        (680,1100,"电学","串并联 · 欧姆 · 电功率",720),
        (920,1640,"热学","沸腾 · 蒸发 · 温度曲线",700),
        (2050,1690,"测量与操作","天平 · 密度 · 拖动调参",750),
    ]),
    ("senior", (4550,1120,"02","高中实验","24 项开放 · 独立工作台"), [
        (3700,550,"运动与力","小车 · 平抛 · 动量",680),
        (4650,500,"电磁与电路","电源 · 感应 · 变压器",720),
        (5700,550,"振动与光","单摆 · 双缝 · 折射",680),
        (5850,1120,"热学与近代","气体 · 光电 · 带电粒子",690),
        (5500,1650,"实验交互","2D / 3D · 时钟 · 仪表",670),
        (4450,1690,"学习证据","手动读数 · 拟合 · CSV",680),
    ]),
    ("assistant", (5400,2400,"03","光光 + 力力","实验状态驱动的辅导"), [
        (6000,1950,"光光","初中装置与操作辅导",620),
        (6120,2250,"力力","高中 24 项实验辅导",620),
        (6120,2550,"三级提示","观察 → 操作 → 自检",620),
        (5950,2870,"诊断与追问","条件 · 读数 · 错误提醒",650),
        (5100,3100,"回答策略","本地规则 / DeepSeek 增强",700),
    ]),
    ("teaching", (4550,3700,"04","教学协同","学生 · 教师 · 课堂"), [
        (3500,3240,"学生","任务 · 笔记 · 实验报告",650),
        (5200,3280,"教师","班级 · 课例 · 课堂",650),
        (5850,3600,"反馈","版本 · 修订 · 权限",620),
        (5800,4210,"演示模式","公开站使用样例数据",670),
        (4650,4450,"正式教学","学校账号与跨设备同步",700,132,True),
        (3550,4220,"报告证据","预测 · 数据 · 结论 · 疑问",690),
    ]),
    ("technology", (1950,3700,"05","技术底座","前端渲染 · 共享模块"), [
        (800,3250,"网页框架","React 19 · TypeScript · Vite 7",750),
        (1650,3200,"状态与导航","React Router · Zustand",700),
        (2650,3240,"二维渲染","SVG · Canvas · Konva",700),
        (2900,3700,"三维渲染","Three.js · R3F · Drei",700),
        (2750,4440,"物理计算","packages/physics",680),
        (1650,4450,"共享教学能力","knowledge · harness · contracts",760),
        (700,4220,"独立研究支线","apps/optics-research",730),
    ]),
    ("data", (1000,2400,"06","数据与部署","本机演示 · 独立后台"), [
        (500,1870,"本机记录","localStorage · IndexedDB · CSV",700),
        (380,2200,"公开演示","GitHub Actions → Pages",600),
        (380,2520,"教学 API","Node.js 24 · 身份与班级",620,132,True),
        (500,2850,"数据与检索","SQLite / PostgreSQL · 知识图谱/RAG",700,132,True),
        (1150,3020,"正式部署","腾讯云子域名 · HTTPS · Nginx",760,132,True),
    ]),
]

for key, root_data, leaves in clusters:
    make_cluster(key, root_data, leaves)

# The hub is the visual anchor. Three nested rings suggest connected systems,
# without implying an astronomical or physical scale.
circle(*CC, 472, "none", "#CAD8DE", 4)
circle(*CC, 438, "#FFFFFF", INK, 8)
circle(*CC, 377, "none", "#DCE7EA", 3)
for x, y, color in [
    (2943,2093,PALETTE["junior"]), (3557,2093,PALETTE["senior"]),
    (3687,2400,PALETTE["assistant"]), (3557,2707,PALETTE["teaching"]),
    (2943,2707,PALETTE["technology"]), (2813,2400,PALETTE["data"]),
]:
    circle(x, y, 19, color, "#FFFFFF", 5)
text(3250, 2278, "GEWU  /  PHYSICS LAB", 33, PALETTE["junior"], 700, "middle", "LATIN", 'letter-spacing="1.8"')
text(3250, 2408, "格物实验室", 89, INK, 750, "middle")
text(3250, 2490, "初中 + 高中虚拟物理实验", 42, MUTED, 500, "middle")
path("M3040 2532 H3460", "#CFDEE2", 3)
text(3250, 2600, "交互 · 仿真 · 证据 · 辅导", 33, MUTED, 500, "middle")

# Reading key: colour identifies branches, dash identifies a deployment state.
rect(4300, 87, 1050, 94, 47, "#FFFFFF", "#BFCED4", 2)
circle(4350, 134, 13, PALETTE["junior"])
text(4390, 145, "彩色曲线＝功能分支", 28, INK)
path("M4800 134 H4880", PALETTE["data"], 5, dash="11 8")
text(4910, 145, "虚线＝待部署", 28, INK)

text(125, 4625, "依据当前仓库代码绘制｜公开网页可体验本地实验；学校账号、云端记录与在线模型仍需独立后台。", 29, MUTED)
text(6380, 4625, "SOURCE-BASED  ·  2026-11-21", 27, MUTED, 600, "end", "LATIN")
add('</svg>')
OUT.write_text("\n".join(S), encoding="utf-8")
print(OUT)

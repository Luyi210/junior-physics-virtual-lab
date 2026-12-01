"""Generate the full, source-based product and technology map as SVG."""

from html import escape
from pathlib import Path
import re


OUT = Path(__file__).resolve().parent / "格物实验室_产品技术全景图.svg"
W, H = 5000, 4540
P = []


def add(s):
    P.append(s)


def rect(x, y, w, h, fill, stroke="#254459", radius=28, sw=2, extra=""):
    add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{radius}" '
        f'fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>')


def line(x1, y1, x2, y2, color="#43637A", sw=3, dash=None, arrow=False):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    marker = ' marker-end="url(#arrow)"' if arrow else ""
    add(f'<path d="M{x1} {y1} L{x2} {y2}" fill="none" stroke="{color}" '
        f'stroke-width="{sw}" stroke-linecap="round"{d}{marker}/>')


def txt(x, y, value, size=30, color="#D9E8F2", weight=400, anchor="start", family="CN"):
    add(f'<text x="{x}" y="{y}" fill="{color}" font-family="{family}" '
        f'font-size="{size}" font-weight="{weight}" text-anchor="{anchor}">{escape(value)}</text>')


def chip(x, y, value, color="#70E5D5", bg="#103D45", w=None):
    width = w or (len(value) * 26 + 42)
    rect(x, y, width, 46, bg, "none", 23, 0)
    txt(x + width / 2, y + 33, value, 23, color, 700, "middle")


def section(y, number, heading, note):
    txt(105, y, number, 27, "#6AE8DA", 700)
    txt(190, y, heading, 41, "#F4FAFF", 700)
    txt(670, y, note, 27, "#99B1C1")
    line(105, y + 24, 4895, y + 24, "#27485C", 2)


def card(x, y, w, h, accent, eyebrow, title, subtitle, rows, status=None, fill="#0D2131"):
    rect(x, y, w, h, fill, "#28485C", 28, 2)
    rect(x, y, 9, h, accent, "none", 4, 0)
    txt(x + 48, y + 56, eyebrow, 24, accent, 700)
    txt(x + 48, y + 119, title, 43, "#F4FAFF", 700)
    txt(x + 48, y + 164, subtitle, 24, "#A9C0D0")
    if status:
        chip(x + w - status[2] - 35, y + 31, status[0], status[1], status[3], status[2])
    line(x + 48, y + 194, x + w - 48, y + 194, "#34566A", 2)
    yy = y + 252
    for row in rows:
        txt(x + 52, yy, "•", 29, accent, 700)
        txt(x + 84, yy, row, 29, "#DCEAF2")
        yy += 51


def core_card(x, y, w, accent, name, subtitle, rows):
    rect(x, y, w, 505, "#102737", "#315368", 25, 2)
    rect(x, y, w, 9, accent, "none", 4, 0)
    txt(x + 39, y + 68, name, 34, accent, 700, family="LATIN")
    txt(x + 39, y + 112, subtitle, 26, "#F1FAFF", 650)
    line(x + 39, y + 141, x + w - 39, y + 141, "#35546A", 2)
    yy = y + 197
    for row in rows:
        txt(x + 43, yy, "›", 32, accent, 700)
        txt(x + 76, yy, row, 27, "#D4E4EF")
        yy += 48


add(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">')
add('''<defs>
  <radialGradient id="bg" cx="52%" cy="14%" r="100%"><stop stop-color="#112D42"/><stop offset="0.45" stop-color="#0B1C2B"/><stop offset="1" stop-color="#07121F"/></radialGradient>
  <linearGradient id="flow" x1="0" x2="1"><stop stop-color="#1A5A68"/><stop offset="0.5" stop-color="#184B76"/><stop offset="1" stop-color="#483D75"/></linearGradient>
  <linearGradient id="live" x1="0" x2="1"><stop stop-color="#0B3A43"/><stop offset="1" stop-color="#102E43"/></linearGradient>
  <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#59CDBF"/></marker>
  <style><![CDATA[
    @font-face{font-family:CN;src:local('STHeiti'),local('Hiragino Sans GB'),local('PingFang SC')}
    @font-face{font-family:LATIN;src:local('Helvetica Neue'),local('Arial')}
  ]]></style>
</defs>''')
rect(0, 0, W, H, "url(#bg)", "none", 0, 0)
add('<circle cx="4520" cy="90" r="340" fill="#2D7BA0" opacity="0.07"/>')
add('<circle cx="340" cy="2650" r="360" fill="#7B5CBF" opacity="0.045"/>')

# Title and status key.
txt(105, 94, "PHYSICS LAB  /  PRODUCT × TECHNOLOGY MAP", 29, "#72EAD9", 700, family="LATIN")
txt(105, 178, "格物实验室 · 产品与技术全景图", 66, "#F7FCFF", 750)
txt(107, 230, "从实验交互、物理模型、智能辅导到课堂数据与发布部署｜依据当前仓库代码绘制", 30, "#A8C2D2")
chip(3610, 130, "已在公开演示站运行", "#8CE9D6", "#124642", 340)
chip(3980, 130, "代码已实现，需后台上线", "#FFD08C", "#584323", 415)
chip(4425, 130, "规划中的上线环节", "#B8C4E2", "#313B5A", 390)

# The actual user-facing loop.
section(323, "01", "用户与学习闭环", "一次操作怎样变成可观察、可解释、可保存的实验过程")
rect(105, 369, 4790, 124, "url(#flow)", "#387F93", 22, 2)
loop = ["电脑 / 手机打开网页", "选实验 · 调参数", "物理模型实时求值", "二维 / 三维装置 + 读数", "光光 / 力力提示", "记录 · 报告 · 反馈"]
loop_x = [160, 950, 1740, 2560, 3400, 4200]
for i, value in enumerate(loop):
    txt(loop_x[i], 449, value, 31, "#F4FAFF", 700)
    if i < len(loop)-1:
        txt(loop_x[i]+690, 449, "→", 42, "#88E9DC", 700)

# Four feature groups.
section(586, "02", "用户看得见的完整功能", "首页统一入口；初中、高中和教师空间在同一网页内")
card(105, 635, 1150, 666, "#68E6D4", "JUNIOR / 学生实验", "初中探索空间", "六大领域，按主题自由进入", [
    "光学：透镜、成像、光具座、视力矫正",
    "声学：频率、振幅、传播与波形",
    "力学：杠杆、运动、浮力等装置",
    "电学：串并联、电流、电压与开关",
    "热学：加热、温度变化与曲线",
    "测量：天平、量筒、密度与读数",
    "拖动、调参、复位、撤销与数据导出",
], ("公开可体验", "#8CE9D6", 220, "#124642"))
card(1300, 635, 1150, 666, "#87AEFF", "SENIOR / 高中实验", "高中实验室", "24 项开放实验 · 独立工作台", [
    "运动、力、电磁、光学与近代物理",
    "单摆、碰撞、电表、折射等重点器材",
    "参数、时钟、装置、图表、状态读数",
    "自动采样与手动读数分别记录",
    "控制变量、拟合和测量分析",
    "电脑三维观察；手机默认二维",
    "本地档案、CSV 与生活联系讲解",
], ("公开可体验", "#8CE9D6", 220, "#124642"))
card(2495, 635, 1150, 666, "#FFC58A", "AI TUTORS / 实验辅导", "光光 + 力力", "结合当前实验状态的分步引导", [
    "光光：初中实验与器材操作辅导",
    "力力：高中 24 项实验专属辅导",
    "读取参数、状态、读数及操作证据",
    "三级提示：观察 → 操作 → 自检",
    "错误条件提醒、追问、生活案例",
    "本地规则在演示站可用",
    "在线模型增强需后台与密钥服务",
], ("本地规则可用", "#8CE9D6", 240, "#124642"))
card(3690, 635, 1205, 666, "#D8A5F2", "TEACHING / 教学协同", "学生 + 教师工作台", "演示页可看完整教学流程", [
    "学生：任务入口、实验笔记、报告",
    "教师：总览、班级、备课、课堂",
    "任务布置、学习记录、报告与反馈",
    "学校账号、权限与班级隔离",
    "当前公开站为演示模式和样例数据",
    "真实账号、跨设备同步需启动 API",
    "原始仪器记录须明确选择后入报告",
], ("教学后台待上线", "#FFD08C", 270, "#584323"))

# Frontend stack and shared core.
section(1395, "03", "技术组合与核心模块", "视图展示和物理计算分离；前端、后台按数据契约共用核心包")
rect(105, 1445, 4790, 137, "#0F2D3B", "#32717A", 23, 2)
txt(151, 1500, "apps/web  ·  React 19 + TypeScript + Vite 7", 35, "#8DEBDE", 700, family="LATIN")
txt(151, 1548, "React Router / Zustand 组织路由与状态；SVG / Canvas / Konva 绘图；Three.js + React Three Fiber / Drei 呈现可用的三维实验场景；响应式布局与二维回退。", 29, "#E0EEF5")
core_card(105, 1625, 920, "#76E5DA", "packages/physics", "可信的物理计算层", [
    "初中六领域纯计算模型",
    "高中 24 项参数与仿真",
    "边界、单位、状态有效性",
    "测量值和理论值区分",
    "曲线、拟合与证据分析",
    "不依赖页面或大模型",
])
core_card(1073, 1625, 920, "#F7BF7F", "packages/knowledge", "课程知识与生活联系", [
    "初高中实验目录",
    "教材内容与概念图谱",
    "生活情境和原理讲解",
    "课堂实验注册表",
    "知识检索与依据组织",
    "前后端读取同一知识源",
])
core_card(2041, 1625, 920, "#A7BFFF", "packages/harness", "光光、力力的辅导规则", [
    "实验上下文校验",
    "操作证据与错误诊断",
    "分级提示和追问规则",
    "本地回退与边界说明",
    "助手与实验状态桥接",
    "禁止旧答复替代新测量",
])
core_card(3009, 1625, 920, "#D4A7F5", "packages/contracts", "统一的数据约定", [
    "前后端共享类型",
    "请求与响应结构",
    "实验、任务与报告约束",
    "减少页面与 API 口径偏差",
    "支撑身份隔离和同步",
    "辅助架构边界检查",
])
core_card(3977, 1625, 918, "#93D4E8", "apps/optics-research", "独立的光学研究工具", [
    "光学论文相关研究应用",
    "与教学网页分开维护",
    "不属于学生实验入口",
    "可为后续课程研究提供资料",
    "同仓库独立应用",
    "不作为已上线教学能力",
])

# Data and backend.
section(2230, "04", "数据与智能服务", "公开演示站保存本机数据；学校级协作需要独立 API 与数据库")
rect(105, 2276, 1500, 635, "#0D2B35", "#387A79", 27, 2)
txt(151, 2342, "A  当前公开演示：浏览器本机", 39, "#8DEAD6", 700)
line(151, 2366, 1559, 2366, "#316966", 2)
for i, s in enumerate([
    "GitHub Pages 承载前端静态文件",
    "localStorage / IndexedDB 保存本机记录",
    "访客与演示身份分开呈现",
    "实验操作、读数、笔记与 CSV 导出",
    "光光 / 力力本地规则无需云端模型",
    "刷新、换设备不会自动同步学校数据",
    "教师区显示演示流程与样例内容",
]):
    txt(159, 2430 + i*62, "• " + s, 29, "#DDEBF1")
chip(1324, 2305, "已运行", "#8CE9D6", "#124642", 230)

rect(1650, 2276, 1700, 635, "#2D2A24", "#8D6C40", 27, 2)
txt(1695, 2342, "B  已开发的教学后台：apps/api", 39, "#FFD395", 700)
line(1696, 2366, 3304, 2366, "#7B6545", 2)
for i, s in enumerate([
    "Node.js 24 服务：账号、学校、班级与权限",
    "课堂任务、会话、学习报告及教师反馈",
    "请求鉴权、数据隔离、限流和异常降级",
    "SQLite 本地模式 / PostgreSQL 部署选项",
    "知识图谱检索与 RAG 辅助回答",
    "DeepSeek SDK；可选向量检索 / 重排服务",
    "正式 AI 回答取决于配置、密钥与服务状态",
]):
    txt(1704, 2430 + i*62, "• " + s, 29, "#F0E9DB")
chip(3070, 2305, "未上线", "#FFD395", "#584323", 225)

rect(3395, 2276, 1500, 635, "#1F253D", "#6975A8", 27, 2)
txt(3440, 2342, "C  正式上线后的数据流", 39, "#BFCBFF", 700)
line(3440, 2366, 4848, 2366, "#616D96", 2)
for i, s in enumerate([
    "学生 / 教师登录 → 后台身份验证",
    "班级任务 → 实验操作 → 学习报告",
    "报告版本 → 教师反馈 → 学生修订",
    "实验上下文 → 助手服务 → 引导回复",
    "后台数据存独立库，按学校与身份隔离",
    "当前 GitHub 演示站不提供这条云端闭环",
    "服务器联通与真实手机验收仍需完成",
]):
    txt(3449, 2430 + i*62, "• " + s, 29, "#E0E3F3")
chip(4635, 2305, "待验收", "#C5CCFF", "#343B66", 225)

# Arrows between data cards.
line(1605, 2574, 1641, 2574, "#70E5D5", 5, "11 8", True)
line(3350, 2574, 3385, 2574, "#FFD395", 5, "11 8", True)

# Build and delivery lanes.
section(3015, "05", "工程交付与部署路线", "两条路径服务同一套网页代码；腾讯云路径还没有对外开放")
rect(105, 3065, 2350, 413, "url(#live)", "#3C9291", 26, 2)
txt(150, 3131, "公开演示路径  ·  当前可访问", 38, "#8DEAD6", 700)
txt(150, 3197, "代码提交", 30, "#E3F1F5")
txt(410, 3197, "→", 38, "#71E5D6", 700)
txt(485, 3197, "GitHub Actions", 30, "#E3F1F5", family="LATIN")
txt(995, 3197, "→", 38, "#71E5D6", 700)
txt(1070, 3197, "类型 / 测试 / 知识评估 / 构建", 30, "#E3F1F5")
txt(1840, 3197, "→", 38, "#71E5D6", 700)
txt(1905, 3197, "GitHub Pages", 30, "#E3F1F5", family="LATIN")
line(150, 3229, 2409, 3229, "#357374", 2)
txt(150, 3290, "https://luyi210.github.io/junior-physics-virtual-lab/", 30, "#A4DDF1", family="LATIN")
txt(150, 3363, "合并初中 + 高中 + 教师演示；访客即开即用；本机保存记录。", 29, "#D8E9EF")
txt(150, 3418, "此站不承载真实学校账号、跨设备同步或在线模型服务。", 28, "#A9D8D2")

rect(2500, 3065, 2395, 413, "#202940", "#7681A9", 26, 2, 'stroke-dasharray="15 10"')
txt(2545, 3131, "独立正式路径  ·  服务器上线后启用", 38, "#CCD4FF", 700)
txt(2545, 3197, "腾讯云服务器", 30, "#E6E9FA")
txt(2880, 3197, "→", 38, "#C3C9FF", 700)
txt(2955, 3197, "DNS / HTTPS / Nginx", 30, "#E6E9FA", family="LATIN")
txt(3645, 3197, "→", 38, "#C3C9FF", 700)
txt(3720, 3197, "独立 Web + API + 数据库", 30, "#E6E9FA")
line(2545, 3229, 4849, 3229, "#5C6689", 2)
txt(2545, 3290, "physics.xianghuiacademy.cn", 30, "#C4D8FF", family="LATIN")
txt(2545, 3363, "与原有网站分站点、分进程、分目录；教师和学生数据走后台。", 29, "#E2E5F5")
txt(2545, 3418, "子域名 DNS、证书、服务启动及端到端验收尚未完成。", 28, "#C5CCEA")

# Every classroom-registered entry, taken from the shared knowledge catalogue.
section(3595, "06", "实验入口总览", "列出课堂注册表中的 21 个初中入口与高中目录中的 24 项开放实验")
rect(105, 3645, 2350, 748, "#0E2A35", "#3D8B86", 26, 2)
rect(2500, 3645, 2395, 748, "#13243B", "#687DB0", 26, 2)
txt(151, 3706, "初中 · 21 个课堂实验入口", 37, "#8BEADB", 700)
txt(2545, 3706, "高中 · 24 项开放实验", 37, "#B6CCFF", 700)
line(151, 3730, 2409, 3730, "#3A716E", 2)
line(2545, 3730, 4849, 3730, "#4B6387", 2)
junior = [
    "光的反射与折射", "凸透镜成像", "力与运动", "串并联电路", "声音的特性", "物态变化", "质量与密度",
    "光的反射定律", "声音的产生与传播", "响度、音调与音色", "运动与速度", "滑动摩擦力", "杠杆平衡", "浮力与浮沉",
    "串联与并联电路", "欧姆定律", "电功率与电能", "电磁铁", "水的沸腾", "蒸发与蒸发降温", "不规则固体密度",
]
senior = [
    "小车运动与速度—时间图像", "加速度与合力、质量", "平抛运动的分解", "单摆周期与重力加速度",
    "电源电动势与内阻测量", "双缝干涉测量波长", "弹簧伸长与弹力", "两个力的矢量合成",
    "机械能守恒检验", "向心力的影响因素", "电容器充放电", "游标卡尺与螺旋测微器",
    "金属丝电阻率", "多用电表的选择与读数", "一维碰撞与动量", "玻璃折射率测量",
    "感应电流方向", "变压器电压与匝数", "传感器自动控制", "油膜估测分子尺度",
    "等温气体压强与体积", "自由落体的模型与测量", "光电效应的频率阈值", "带电粒子轨迹设计",
]
project_root = Path(__file__).resolve().parents[3]
junior_catalog = (project_root / "packages/knowledge/src/classroomExperiments.ts").read_text(encoding="utf-8")
senior_catalog = (project_root / "packages/knowledge/src/highSchool/catalog.ts").read_text(encoding="utf-8")
actual_junior = re.findall(r"title: '([^']+)'", junior_catalog.split("const juniorExperiments", 1)[1].split("/** One route whitelist", 1)[0])
actual_senior = re.findall(r"id: '[^']+', name: '([^']+)'", senior_catalog.split("export const highSchoolExperiments", 1)[1])
if junior != actual_junior or senior != actual_senior:
    raise RuntimeError("实验目录已变化，请先同步更新全景图中的入口名称。")
for i, item in enumerate(junior):
    col, row = divmod(i, 7)
    x, y = 155 + col * 745, 3792 + row * 76
    txt(x, y, f"{i+1:02d}", 24, "#6DD9CD", 700, family="LATIN")
    txt(x + 52, y, item, 26, "#E0EFF2")
for i, item in enumerate(senior):
    col, row = divmod(i, 8)
    x, y = 2550 + col * 750, 3792 + row * 68
    txt(x, y, f"{i+1:02d}", 24, "#A5BEFF", 700, family="LATIN")
    txt(x + 52, y, item, 25, "#E3E9FA")
txt(151, 4360, "数据源：packages/knowledge/src/classroomExperiments.ts", 24, "#86A9AA", family="LATIN")
txt(2545, 4360, "数据源：packages/knowledge/src/highSchool/catalog.ts", 24, "#9AAED2", family="LATIN")

txt(105, 4480, "图例：青色 = 当前公开演示可用；琥珀色 = 后台代码已具备但服务未上线；紫色虚线 = 后续部署 / 验收。虚拟模型不等同实体测量。", 27, "#B6CAD6")
txt(4895, 4480, "SOURCE-BASED  ·  2026-11-21", 25, "#7897A9", 600, "end", "LATIN")
add('</svg>')
OUT.write_text("\n".join(P), encoding="utf-8")
print(OUT)

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).parent
ASSETS = ROOT / "assets"
ASSETS.mkdir(exist_ok=True)
FONT = "/System/Library/Fonts/Hiragino Sans GB.ttc"
INK = "#1c2e37"
MUTED = "#5c707a"
TEAL = "#197688"
BLUE = "#385a7b"
GOLD = "#9b7234"
LINE = "#c9d5d8"
WHITE = "#ffffff"


def font(size, bold=False):
    return ImageFont.truetype(FONT, size, index=1 if bold else 0)


def text_center(draw, x, y, value, size, color=INK, bold=False):
    f = font(size, bold)
    box = draw.textbbox((0, 0), value, font=f)
    draw.text((x - (box[2] - box[0]) / 2, y - (box[3] - box[1]) / 2), value, font=f, fill=color)


def arrow(draw, x1, y1, x2, y2, color=TEAL, width=5):
    draw.line((x1, y1, x2, y2 - 18), fill=color, width=width)
    draw.polygon(((x2 - 12, y2 - 24), (x2, y2), (x2 + 12, y2 - 24)), fill=color)


def evidence_architecture():
    im = Image.new("RGB", (1900, 1060), WHITE)
    d = ImageDraw.Draw(im)
    d.text((70, 31), "AI辅助物理探究的责任分层", font=font(54, True), fill=INK)
    d.text((72, 100), "物理规律决定数值边界，学习证据决定提示依据，教学结论由人核查", font=font(31), fill=MUTED)
    rows = [
        ("01 物理模型", "参数、单位、适用条件与异常边界", "理论值由确定性模型计算；不得改写成学生实测", "#e9f1f3", BLUE),
        ("02 实验交互", "二维与三维共用状态；操作、时钟、图像", "学生可改变条件；视觉表现须服从同一物理量", "#eef5f4", TEAL),
        ("03 学习证据", "预测、手动读数、模型采样、保存记录", "每条证据标明来源、条件和时间；缺失则不推断", "#f5f7f7", BLUE),
        ("04 实验助手", "本地规则给下一步；联网解释仅在配置后可用", "提示分级且可复核；不能以点击或记录数判定掌握", "#f2f6f3", TEAL),
        ("05 师生判断", "学生独立解释、实体复核；教师审阅与反馈", "离开助手后仍能作图、测量和迁移才是评价对象", "#f9f6ee", GOLD),
    ]
    top, height, gap = 175, 145, 25
    for i, (tag, main, detail, fill, accent) in enumerate(rows):
        y = top + i * (height + gap)
        d.rounded_rectangle((72, y, 1828, y + height), radius=19, fill=fill, outline=LINE, width=2)
        d.rounded_rectangle((91, y + 21, 424, y + height - 21), radius=13, fill=accent)
        text_center(d, 258, y + height / 2, tag, 36, WHITE, True)
        d.text((470, y + 25), main, font=font(36, True), fill=INK)
        d.text((471, y + 80), detail, font=font(29), fill=MUTED)
        if i < len(rows) - 1:
            arrow(d, 950, y + height + 2, 950, y + height + gap - 2, color=accent)
    im.save(ASSETS / "evidence_architecture.png", optimize=True, dpi=(300, 300))


def inquiry_cycle():
    im = Image.new("RGB", (1900, 900), WHITE)
    d = ImageDraw.Draw(im)
    d.text((68, 26), "从提示到独立解释的探究循环", font=font(53, True), fill=INK)
    d.text((70, 94), "每一步都留下一份可检查的材料；帮助应在学生需要时逐层出现", font=font(31), fill=MUTED)
    stages = [
        ("提出问题", "教师定目标", "现象与变量"),
        ("独立预测", "学生先作答", "预测图与理由"),
        ("操控仿真", "只改关键量", "条件与操作"),
        ("保存证据", "读数有来源", "原始记录与图像"),
        ("分级追问", "光光或力力", "缺口与下一步"),
        ("复核迁移", "实物及无AI题", "解释与误差"),
    ]
    x0, y0, w, h, gap = 70, 202, 275, 395, 31
    for i, (name, role, record) in enumerate(stages):
        x = x0 + i * (w + gap)
        fill = "#edf4f5" if i < 4 else "#f8f5ed"
        accent = TEAL if i < 4 else GOLD
        d.rounded_rectangle((x, y0, x + w, y0 + h), radius=23, fill=fill, outline=LINE, width=2)
        d.rounded_rectangle((x + 17, y0 + 17, x + w - 17, y0 + 94), radius=12, fill=accent)
        text_center(d, x + w / 2, y0 + 55, f"{i+1:02d} {name}", 35, WHITE, True)
        text_center(d, x + w / 2, y0 + 165, role, 32, INK, True)
        d.line((x + 35, y0 + 220, x + w - 35, y0 + 220), fill=LINE, width=2)
        text_center(d, x + w / 2, y0 + 283, "留下的证据", 27, MUTED)
        text_center(d, x + w / 2, y0 + 337, record, 29, INK)
        if i < len(stages)-1:
            yy = y0 + h / 2
            d.line((x + w + 2, yy, x + w + gap - 14, yy), fill=accent, width=5)
            d.polygon(((x + w + gap - 21, yy - 12), (x + w + gap - 3, yy), (x + w + gap - 21, yy + 12)), fill=accent)
    d.rounded_rectangle((70, 657, 1830, 790), radius=19, fill="#f5f7f7", outline=LINE, width=2)
    text_center(d, 950, 692, "教学闭环", 32, TEAL, True)
    text_center(d, 950, 748, "教师决定何时揭示提示；若证据不足，返回预测与操作，而不生成一个现成结论。", 30, INK)
    im.save(ASSETS / "inquiry_cycle.png", optimize=True, dpi=(300, 300))


if __name__ == "__main__":
    evidence_architecture()
    inquiry_cycle()

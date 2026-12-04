"""Import this collection's question and answer sections. Requires Pandoc 3 and lxml.

Usage: python scripts/import-gaokao-2026.py /path/to/collection.docx
Generated fragments contain only native text, MathML, tables and local PNG images.
"""
import argparse
import json
import re
import subprocess
from pathlib import Path
from zipfile import ZipFile

from lxml import etree, html

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "apps/web/src/features/high-school/problems/gaokao-source"
IMAGES = ROOT / "apps/web/public/assets/gaokao-2026"
TITLES = (
    "导体线框穿越磁场", "中性粒子的碰撞探测", "转动传感器与感应脉冲", "弹簧耦合的多球碰撞",
    "安培力驱动的巡线机器人", "分区磁场中的双粒子", "电场中的木板、滑块与弹性绳", "平行板间的双绳带电摆球",
    "传送带与绳连物块", "双斜面间的弹性碰撞", "转杆脱离与小球分离", "质谱仪中的带电粒子",
    "球壳与小球的多次碰撞", "反冲离子动量谱仪", "变力驱动的导体棒", "分区场与细管加速器",
    "倒 V 形管道中的弹球", "气垫轨道上的冲量（教学改编）", "变宽磁场中的载流导体棒", "液态合金温控器",
    "时间分辨能量分析仪", "平行板与半圆磁场中的粒子",
)
RICH_TAGS = set("p em strong sub sup img table colgroup col tbody tr td math mi mn mo mrow msub mfrac mtext msup msubsup msqrt mspace mtd mtr mtable".split())
SAFE_ATTRS = {
    "math": {"display", "xmlns"}, "mi": {"mathvariant"}, "mtext": {"mathvariant"},
    "mo": {"stretchy", "form"}, "mspace": {"width"}, "mtd": {"columnalign"},
}
HEADER = re.compile(r"(\d+)．2026年(.+?卷)(?:（原卷第(.+?)题）)?$")
SUBQUESTION = re.compile(r"^(?:解析[：:]\s*)?[（(]\d+[）)]")
RAIL_PROBLEM = {
    "questionHtml": "<p><strong>教学改编</strong>　本题用封闭桌面气垫轨道研究动量定理。</p><p>质量为 0.50 kg 的滑块从静止开始沿水平轨道运动。沿轨道正方向的恒定合力作用 0.50 s 后，滑块的速度为 2.0 m/s。</p><p>（1）求滑块的动量增量及方向。</p><p>（2）求此过程中的平均合力。</p><p>（3）求 0.25 s 时滑块的速度。</p>",
    "answerHtml": "<p>（1）1.0 kg·m/s，沿合力方向。 （2）2.0 N，沿轨道正方向。 （3）1.0 m/s，沿轨道正方向。</p>",
    "solutionSteps": ["<p>（1）选合力方向为正。动量增量 Δp = m(v − v₀) = 0.50 × (2.0 − 0) = 1.0 kg·m/s。</p>",
                      "<p>（2）由动量定理，平均合力 F = Δp/Δt = 1.0/0.50 = 2.0 N。</p>",
                      "<p>（3）合力恒定，加速度 a = F/m = 4.0 m/s²，故 0.25 s 时 v = a t = 1.0 m/s。</p>"],
}


def word_blocks(path):
    # Some equations store a thin space inside a text run. Normalize only the TeX
    # spacing command, preserving exponents and fraction trees through conversion.
    ast = json.loads(subprocess.check_output(["pandoc", "-f", "docx", "-t", "json", str(path)]))

    def fix_spacing(node):
        if isinstance(node, dict):
            if node.get("t") == "Math":
                node["c"][1] = node["c"][1].replace(r"\:", " ")
            else:
                for child in node.values():
                    fix_spacing(child)
        elif isinstance(node, list):
            for child in node:
                fix_spacing(child)
    fix_spacing(ast)
    rendered = subprocess.run(
        ["pandoc", "-f", "json", "-t", "html5", "--wrap=none", "--mathml", "--fail-if-warnings"],
        input=json.dumps(ast).encode(), capture_output=True,
    )
    if rendered.returncode:
        raise ValueError(rendered.stderr.decode())
    root = html.fragment_fromstring(rendered.stdout.decode(), create_parent="div")
    etree.strip_elements(root, "annotation", with_tail=False)
    etree.strip_tags(root, "semantics")
    return root


def section_blocks(root):
    sections = {"questions": {}, "answers": {}}
    phase = None
    index = None
    for el in root:
        text = el.text_content().strip()
        if text.startswith("第一部分") or text.startswith("第二部分"):
            phase = "questions" if text.startswith("第一部分") else "answers"
            index = None
            continue
        if phase is None:
            continue
        heading = HEADER.fullmatch(text)
        if heading:
            index = int(heading[1])
            if index in sections[phase]:
                raise ValueError(f"Duplicate heading: {text}")
            sections[phase][index] = (heading[2], heading[3], [])
        elif index is not None and (text or el.xpath(".//img")):
            sections[phase][index][2].append(el)
    for group in sections.values():
        if list(group) != list(range(1, 23)):
            raise ValueError("Expected 22 ordered headings in each section")
    return sections


def safe_block(block, archive, index, label, counter):
    for el in block.iter():
        if el.tag not in RICH_TAGS:
            raise ValueError(f"Unrecognized element in question {index}: {el.tag}")
        if el.tag == "img":
            match = re.fullmatch(r"media/(image\d+\.png)", el.attrib["src"])
            if not match:
                raise ValueError("Expected an embedded PNG")
            name = match[1]
            raw = archive.read("word/media/" + name)
            if not raw.startswith(b'\x89PNG\r\n\x1a\n'):
                raise ValueError(f"Invalid image {name}")
            (IMAGES / name).write_bytes(raw)
            size = re.search(r"width:([.\d]+)in", el.attrib.get("style", ""))
            el.attrib.clear()
            el.set("src", "./assets/gaokao-2026/" + name)
            counter[0] += 1
            el.set("alt", f"第{index}题{label}配图 {counter[0]}")
            el.set("loading", "lazy")
            if size:
                el.set("width", str(round(float(size[1]) * 96)))
        else:
            for attr in list(el.attrib):
                if attr not in SAFE_ATTRS.get(el.tag, set()):
                    del el.attrib[attr]
    return etree.tostring(block, encoding="unicode", method="html", with_tail=False)


def generate(path):
    sections = section_blocks(word_blocks(path))
    DATA.mkdir(parents=True, exist_ok=True)
    IMAGES.mkdir(parents=True, exist_ok=True)
    index_rows = []
    with ZipFile(path) as archive:
        for index, title in enumerate(TITLES, 1):
            paper, original_no, question = sections["questions"][index]
            answer_paper, _, answer = sections["answers"][index]
            if answer_paper != paper or not question or not original_no:
                raise ValueError(f"Mismatched source headings for {index}")
            metadata = {"index": index, "paper": paper, "originalNo": "第" + original_no + "题", "title": title}
            index_rows.append(metadata)
            if index == 18:
                body = RAIL_PROBLEM
            else:
                counter = [0]
                stem = "\n".join(safe_block(el, archive, index, "题干", counter) for el in question)
                answers, steps = [], []
                phase = ""
                counter = [0]
                for el in answer:
                    plain = el.text_content().strip()
                    if plain.startswith("答案："):
                        phase = "answer"
                    elif plain.startswith("解析："):
                        phase = "solution"
                        steps.append([])
                    elif phase == "solution" and SUBQUESTION.match(plain) and steps[-1] and not steps[-1][-1].endswith("解析：</p>"):
                        steps.append([])
                    fragment = safe_block(el, archive, index, "解答", counter)
                    if phase == "answer":
                        answers.append(fragment)
                    elif phase == "solution":
                        steps[-1].append(fragment)
                    else:
                        raise ValueError(f"Missing answer marker at {index}")
                if not answers or not steps:
                    raise ValueError(f"Missing answer or derivation at {index}")
                body = {"questionHtml": stem, "answerHtml": "\n".join(answers), "solutionSteps": ["\n".join(s) for s in steps]}
            save_json(DATA / f"problem-{index:02}.json", {**metadata, **body})
    save_json(DATA / "catalog.json", index_rows)


def save_json(path, data):
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("docx", type=Path)
    generate(parser.parse_args().docx)

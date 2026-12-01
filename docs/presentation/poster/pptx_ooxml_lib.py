#!/usr/bin/env python3
"""Minimal zero-dependency OOXML (.pptx) builder for print-grade editable posters."""

import os
import struct
import zipfile
from xml.sax.saxutils import escape

EMU_PER_PT = 12700


def pt(val: float) -> int:
    return int(round(val * EMU_PER_PT))


def png_size(path: str):
    with open(path, "rb") as f:
        hdr = f.read(24)
    if hdr[:8] == b"\x89PNG\r\n\x1a\n":
        w, h = struct.unpack(">II", hdr[16:24])
        return w, h
    return 1440, 692


def approx_text_w(text: str, size_pt: float, mono: bool = False) -> float:
    w = 0.0
    for ch in text:
        if ord(ch) > 127:
            w += size_pt * 1.02
        elif mono:
            w += size_pt * 0.62
        else:
            w += size_pt * 0.54
    return w


def _color_xml(hex_rgb: str, alpha: float = 1.0) -> str:
    h = hex_rgb.lstrip("#").upper()
    if alpha < 0.999:
        a = int(round(alpha * 100000))
        return f'<a:srgbClr val="{h}"><a:alpha val="{a}"/></a:srgbClr>'
    return f'<a:srgbClr val="{h}"/>'


class EditablePosterPPTX:
    def __init__(self, width_pt: float, height_pt: float):
        self.w_emu = pt(width_pt)
        self.h_emu = pt(height_pt)
        self.shapes = []
        self.media = {}       # abs_path -> (rid, media_name, w, h)
        self.next_id = 2
        self.next_rid = 2     # rId1 is slideLayout1

    def _id(self) -> int:
        i = self.next_id
        self.next_id += 1
        return i

    def _register_image(self, path: str):
        if path in self.media:
            return self.media[path]
        rid = f"rId{self.next_rid}"
        self.next_rid += 1
        idx = len(self.media) + 1
        name = f"image{idx}.png"
        iw, ih = png_size(path)
        self.media[path] = (rid, name, iw, ih)
        return self.media[path]

    def add_rect(
        self, x, y, w, h,
        fill=None, fill_alpha=1.0,
        grad=None, grad_ang=0,
        stroke=None, stroke_alpha=1.0, stroke_w=1.0, dashed=False,
        radius_pt=0.0, name="Rect"
    ):
        sid = self._id()
        if radius_pt > 0 and min(w, h) > 0:
            adj = min(50000, max(1000, int(round((radius_pt / min(w, h)) * 100000))))
            geom = f'<a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val {adj}"/></a:avLst></a:prstGeom>'
        else:
            geom = '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>'

        if grad:
            stops = []
            n = len(grad)
            for idx, c in enumerate(grad):
                pos = int(round(idx * 100000 / max(1, n - 1)))
                stops.append(f'<a:gs pos="{pos}">{_color_xml(c)}</a:gs>')
            fill_xml = (
                f'<a:gradFill><a:gsLst>{"".join(stops)}</a:gsLst>'
                f'<a:lin ang="{int(grad_ang * 60000)}" scaled="1"/></a:gradFill>'
            )
        elif fill:
            fill_xml = f'<a:solidFill>{_color_xml(fill, fill_alpha)}</a:solidFill>'
        else:
            fill_xml = '<a:noFill/>'

        if stroke:
            dash_xml = '<a:prstDash val="dash"/>' if dashed else ''
            ln_xml = f'<a:ln w="{pt(stroke_w)}"><a:solidFill>{_color_xml(stroke, stroke_alpha)}</a:solidFill>{dash_xml}</a:ln>'
        else:
            ln_xml = '<a:ln><a:noFill/></a:ln>'

        self.shapes.append(
            f'<p:sp>'
            f'<p:nvSpPr><p:cNvPr id="{sid}" name="{escape(name)}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>'
            f'<p:spPr><a:xfrm><a:off x="{pt(x)}" y="{pt(y)}"/><a:ext cx="{pt(w)}" cy="{pt(h)}"/></a:xfrm>'
            f'{geom}{fill_xml}{ln_xml}</p:spPr></p:sp>'
        )

    def add_ellipse(self, x, y, w, h, fill=None, fill_alpha=1.0, stroke=None, stroke_alpha=1.0, stroke_w=1.0, dashed=False, name="Ellipse"):
        sid = self._id()
        fill_xml = f'<a:solidFill>{_color_xml(fill, fill_alpha)}</a:solidFill>' if fill else '<a:noFill/>'
        if stroke:
            dash_xml = '<a:prstDash val="dash"/>' if dashed else ''
            ln_xml = f'<a:ln w="{pt(stroke_w)}"><a:solidFill>{_color_xml(stroke, stroke_alpha)}</a:solidFill>{dash_xml}</a:ln>'
        else:
            ln_xml = '<a:ln><a:noFill/></a:ln>'
        self.shapes.append(
            f'<p:sp>'
            f'<p:nvSpPr><p:cNvPr id="{sid}" name="{escape(name)}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>'
            f'<p:spPr><a:xfrm><a:off x="{pt(x)}" y="{pt(y)}"/><a:ext cx="{pt(w)}" cy="{pt(h)}"/></a:xfrm>'
            f'<a:prstGeom prst="ellipse"><a:avLst/></a:prstGeom>{fill_xml}{ln_xml}</p:spPr></p:sp>'
        )

    def add_line(self, x1, y1, x2, y2, color, width_pt=2.0, alpha=1.0, dashed=False, arrow_end=False, name="Line"):
        sid = self._id()
        ox, oy = min(x1, x2), min(y1, y2)
        cx, cy = max(1, pt(abs(x2 - x1))), max(1, pt(abs(y2 - y1)))
        flip_h = ' flipH="1"' if x2 < x1 else ''
        flip_v = ' flipV="1"' if y2 < y1 else ''
        dash_xml = '<a:prstDash val="dash"/>' if dashed else ''
        arrow_xml = '<a:tailEnd type="triangle" w="med" len="med"/>' if arrow_end else ''
        self.shapes.append(
            f'<p:cxnSp>'
            f'<p:nvCxnSpPr><p:cNvPr id="{sid}" name="{escape(name)}"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr>'
            f'<p:spPr><a:xfrm{flip_h}{flip_v}><a:off x="{pt(ox)}" y="{pt(oy)}"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm>'
            f'<a:prstGeom prst="line"><a:avLst/></a:prstGeom>'
            f'<a:ln w="{pt(width_pt)}"><a:solidFill>{_color_xml(color, alpha)}</a:solidFill>{dash_xml}{arrow_xml}</a:ln>'
            f'</p:spPr></p:cxnSp>'
        )

    def add_text(
        self, x, y, w, h, text="",
        size_pt=12.0, color="0F172A", alpha=1.0, bold=False,
        font="PingFang SC", latin_font=None,
        align="l", valign="t", line_pct=118, kern_pt=0.0,
        runs=None, name="Text"
    ):
        sid = self._id()
        lf = latin_font or font
        algn_map = {"left": "l", "center": "ctr", "right": "r", "l": "l", "ctr": "ctr", "r": "r"}
        al = algn_map.get(align, "l")
        spc_attr = f' spc="{int(round(kern_pt * 100))}"' if abs(kern_pt) > 0.01 else ''

        paras = []
        if runs is not None:
            r_xml = []
            for r in runs:
                rt, rc = r[0], r[1]
                rb = r[2] if len(r) > 2 else bold
                rs = r[3] if len(r) > 3 else size_pt
                rf = r[4] if len(r) > 4 else font
                rlf = r[5] if len(r) > 5 else lf
                b_attr = ' b="1"' if rb else ''
                r_xml.append(
                    f'<a:r><a:rPr lang="zh-CN" sz="{int(round(rs * 100))}"{b_attr}{spc_attr} dirty="0">'
                    f'<a:solidFill>{_color_xml(rc, alpha)}</a:solidFill>'
                    f'<a:latin typeface="{escape(rlf)}"/><a:ea typeface="{escape(rf)}"/>'
                    f'</a:rPr><a:t>{escape(rt)}</a:t></a:r>'
                )
            paras.append(f'<a:p><a:pPr algn="{al}"><a:lnSpc><a:spcPct val="{int(line_pct * 1000)}"/></a:lnSpc></a:pPr>{"".join(r_xml)}</a:p>')
        else:
            b_attr = ' b="1"' if bold else ''
            for line in text.split("\n"):
                paras.append(
                    f'<a:p><a:pPr algn="{al}"><a:lnSpc><a:spcPct val="{int(line_pct * 1000)}"/></a:lnSpc></a:pPr>'
                    f'<a:r><a:rPr lang="zh-CN" sz="{int(round(size_pt * 100))}"{b_attr}{spc_attr} dirty="0">'
                    f'<a:solidFill>{_color_xml(color, alpha)}</a:solidFill>'
                    f'<a:latin typeface="{escape(lf)}"/><a:ea typeface="{escape(font)}"/>'
                    f'</a:rPr><a:t>{escape(line)}</a:t></a:r></a:p>'
                )

        self.shapes.append(
            f'<p:sp>'
            f'<p:nvSpPr><p:cNvPr id="{sid}" name="{escape(name)}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>'
            f'<p:spPr><a:xfrm><a:off x="{pt(x)}" y="{pt(y)}"/><a:ext cx="{pt(w)}" cy="{pt(h)}"/></a:xfrm>'
            f'<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></p:spPr>'
            f'<p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="{valign}"/>'
            f'<a:lstStyle/>{"".join(paras)}</p:txBody></p:sp>'
        )

    def add_pill(self, x, y, text, size_pt, text_color, bg, bg_alpha=1.0, border=None, border_alpha=1.0, pad_x=11, pad_y=4.5, mono=False, bold=True):
        tw = approx_text_w(text, size_pt, mono=mono)
        w = tw + pad_x * 2
        h = size_pt * 1.35 + pad_y * 2
        self.add_rect(x, y, w, h, fill=bg, fill_alpha=bg_alpha, stroke=border, stroke_alpha=border_alpha, stroke_w=0.9, radius_pt=h / 2.0, name=f"Pill:{text[:12]}")
        self.add_text(
            x, y, w, h, text=text, size_pt=size_pt, color=text_color, bold=bold,
            font="Menlo" if mono else "PingFang SC", latin_font="Menlo" if mono else "PingFang SC",
            align="ctr", valign="ctr", line_pct=100, name=f"PillText:{text[:12]}"
        )
        return w

    def add_image(self, x, y, w, h, path, circle=False, aspect_fill=True, align_top=True, border=None, border_alpha=1.0, border_w=1.2, name="Image"):
        if not os.path.exists(path):
            return
        sid = self._id()
        rid, _, iw, ih = self._register_image(path)
        src_rect = ""
        if aspect_fill and iw > 0 and ih > 0 and w > 0 and h > 0:
            img_r = iw / ih
            box_r = w / h
            if img_r > box_r:
                # crop left/right
                keep = box_r / img_r
                crop = int(round(((1.0 - keep) / 2.0) * 100000))
                src_rect = f'<a:srcRect l="{crop}" r="{crop}"/>'
            elif img_r < box_r:
                keep = img_r / box_r
                total_crop = int(round((1.0 - keep) * 100000))
                if align_top:
                    src_rect = f'<a:srcRect b="{total_crop}"/>'
                else:
                    half = total_crop // 2
                    src_rect = f'<a:srcRect t="{half}" b="{half}"/>'

        geom = '<a:prstGeom prst="ellipse"><a:avLst/></a:prstGeom>' if circle else '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>'
        if border:
            ln_xml = f'<a:ln w="{pt(border_w)}"><a:solidFill>{_color_xml(border, border_alpha)}</a:solidFill></a:ln>'
        else:
            ln_xml = '<a:ln><a:noFill/></a:ln>'

        self.shapes.append(
            f'<p:pic>'
            f'<p:nvPicPr><p:cNvPr id="{sid}" name="{escape(name)}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>'
            f'<p:blipFill><a:blip r:embed="{rid}"/>{src_rect}<a:stretch><a:fillRect/></a:stretch></p:blipFill>'
            f'<p:spPr><a:xfrm><a:off x="{pt(x)}" y="{pt(y)}"/><a:ext cx="{pt(w)}" cy="{pt(h)}"/></a:xfrm>{geom}{ln_xml}</p:spPr>'
            f'</p:pic>'
        )

    def save(self, out_path: str):
        ct_xml = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/slides/slide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
  <Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>'''

        root_rels = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>'''

        core_xml = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <dc:title>格物实验室 · 60x90cm 展览印刷海报（典藏版 v5 可编辑 PPT）</dc:title>
  <dc:creator>格物实验室</dc:creator>
</cp:coreProperties>'''

        app_xml = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">
  <Application>Microsoft Office PowerPoint</Application>
  <Slides>1</Slides>
</Properties>'''

        pres_xml = f'''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst><p:sldId id="256" r:id="rId2"/></p:sldIdLst>
  <p:sldSz cx="{self.w_emu}" cy="{self.h_emu}"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>'''

        pres_rels = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>
</Relationships>'''

        theme_xml = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="GewuTheme">
  <a:themeElements>
    <a:clrScheme name="Gewu">
      <a:dk1><a:srgbClr val="0F172A"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
      <a:dk2><a:srgbClr val="111826"/></a:dk2><a:lt2><a:srgbClr val="F3F5F8"/></a:lt2>
      <a:accent1><a:srgbClr val="06B6D4"/></a:accent1><a:accent2><a:srgbClr val="10B981"/></a:accent2>
      <a:accent3><a:srgbClr val="F59E0B"/></a:accent3><a:accent4><a:srgbClr val="6366F1"/></a:accent4>
      <a:accent5><a:srgbClr val="0E7490"/></a:accent5><a:accent6><a:srgbClr val="047857"/></a:accent6>
      <a:hlink><a:srgbClr val="06B6D4"/></a:hlink><a:folHlink><a:srgbClr val="6366F1"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="GewuFonts">
      <a:majorFont><a:latin typeface="Songti SC"/><a:ea typeface="Songti SC"/><a:cs typeface=""/></a:majorFont>
      <a:minorFont><a:latin typeface="PingFang SC"/><a:ea typeface="PingFang SC"/><a:cs typeface=""/></a:minorFont>
    </a:fontScheme>
    <a:fmtScheme name="GewuFmt">
      <a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>
      <a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="25400"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>
      <a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>
      <a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst>
    </a:fmtScheme>
  </a:themeElements>
</a:theme>'''

        master_xml = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="F3F5F8"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>
    <p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree>
  </p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
</p:sldMaster>'''

        master_rels = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>'''

        layout_xml = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank">
  <p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
</p:sldLayout>'''

        layout_rels = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>'''

        slide_xml = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
            '<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
            'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
            'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">\n'
            '  <p:cSld><p:spTree>\n'
            '    <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>\n'
            '    <p:grpSpPr/>\n'
            + "\n".join(self.shapes) +
            '\n  </p:spTree></p:cSld>\n</p:sld>'
        )

        rel_items = [
            '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>'
        ]
        for _, (rid, name, _, _) in self.media.items():
            rel_items.append(
                f'<Relationship Id="{rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/{name}"/>'
            )
        slide_rels = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n'
            + "\n".join(rel_items) + "\n</Relationships>"
        )

        with zipfile.ZipFile(out_path, "w", zipfile.ZIP_DEFLATED) as zf:
            zf.writestr("[Content_Types].xml", ct_xml)
            zf.writestr("_rels/.rels", root_rels)
            zf.writestr("docProps/core.xml", core_xml)
            zf.writestr("docProps/app.xml", app_xml)
            zf.writestr("ppt/presentation.xml", pres_xml)
            zf.writestr("ppt/_rels/presentation.xml.rels", pres_rels)
            zf.writestr("ppt/theme/theme1.xml", theme_xml)
            zf.writestr("ppt/slideMasters/slideMaster1.xml", master_xml)
            zf.writestr("ppt/slideMasters/_rels/slideMaster1.xml.rels", master_rels)
            zf.writestr("ppt/slideLayouts/slideLayout1.xml", layout_xml)
            zf.writestr("ppt/slideLayouts/_rels/slideLayout1.xml.rels", layout_rels)
            zf.writestr("ppt/slides/slide1.xml", slide_xml)
            zf.writestr("ppt/slides/_rels/slide1.xml.rels", slide_rels)
            for abs_path, (_, name, _, _) in self.media.items():
                zf.write(abs_path, f"ppt/media/{name}")

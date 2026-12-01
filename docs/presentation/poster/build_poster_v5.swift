import Foundation
import AppKit
import CoreGraphics
import CoreImage

// ============================================================================
// 格物实验室 · 60×90cm 展览印刷海报（典藏版 v5）
// 满版零留白精排 + 编辑级字体层级 + 全宽闭环技术逻辑图
// ============================================================================

let MM_TO_PT: CGFloat = 72.0 / 25.4
let W: CGFloat = 600.0 * MM_TO_PT  // 1700.787 pt
let H: CGFloat = 900.0 * MM_TO_PT  // 2551.181 pt
let M: CGFloat = 64.0              // ~22.6 mm 印刷安全边距
let CW: CGFloat = W - 2 * M        // 1572.787 pt

let ROOT = "/Users/g/Desktop/初中物理实验平台软件/初中物理虚拟实验平台_V2"
let POSTER_DIR = "\(ROOT)/docs/presentation/poster"
let ASSETS_DIR = "\(POSTER_DIR)/assets"
let V2_ASSETS_DIR = "\(ROOT)/docs/presentation/v2/assets"

let OUT_PDF = "\(POSTER_DIR)/格物实验室_展览印刷海报_60x90cm_典藏版_v5.pdf"
let QR_URL = "https://luyi210.github.io/junior-physics-virtual-lab/"

// MARK: - Color Palette (Scheme C Matte Carbon + Print Alabaster)
func rgb(_ r: CGFloat, _ g: CGFloat, _ b: CGFloat, _ a: CGFloat = 1.0) -> NSColor {
    return NSColor(calibratedRed: r / 255.0, green: g / 255.0, blue: b / 255.0, alpha: a)
}
func hex(_ h: UInt32, _ a: CGFloat = 1.0) -> NSColor {
    let r = CGFloat((h >> 16) & 0xFF)
    let g = CGFloat((h >> 8) & 0xFF)
    let b = CGFloat(h & 0xFF)
    return rgb(r, g, b, a)
}

let C_OBSIDIAN      = hex(0x0B0F17)
let C_OBSIDIAN_2    = hex(0x111826)
let C_SLATE_DARK    = hex(0x162032)
let C_BG_PAPER      = hex(0xF3F5F8)
let C_CARD_WHITE    = hex(0xFFFFFF)
let C_CARD_TINT     = hex(0xF8FAFC)
let C_BORDER        = hex(0xDCE3EC)
let C_BORDER_DARK   = hex(0x273449)

let C_INK_DARK      = hex(0x0F172A)
let C_INK_BODY      = hex(0x334155)
let C_INK_MUTED     = hex(0x64748B)
let C_INK_LIGHT     = hex(0xF8FAFC)
let C_INK_SUB       = hex(0x94A3B8)

let C_CYAN          = hex(0x06B6D4)
let C_CYAN_BRIGHT   = hex(0x22D3EE)
let C_CYAN_DEEP     = hex(0x0E7490)
let C_CYAN_SOFT     = hex(0xECFEFF)

let C_EMERALD       = hex(0x10B981)
let C_EMERALD_SOFT  = hex(0xECFDF5)
let C_EMERALD_DEEP  = hex(0x047857)

let C_AMBER         = hex(0xF59E0B)
let C_AMBER_SOFT    = hex(0xFFFBEB)
let C_AMBER_DEEP    = hex(0xB45309)

let C_INDIGO        = hex(0x6366F1)
let C_INDIGO_BRIGHT = hex(0x818CF8)
let C_INDIGO_SOFT   = hex(0xEEF2FF)
let C_INDIGO_DEEP   = hex(0x4338CA)

// MARK: - Fonts
func fontSans(_ size: CGFloat, weight: NSFont.Weight = .regular) -> NSFont {
    let name: String
    switch weight {
    case .bold, .heavy, .black: name = "PingFangSC-Semibold"
    case .medium, .semibold:    name = "PingFangSC-Medium"
    default:                    name = "PingFangSC-Regular"
    }
    return NSFont(name: name, size: size) ?? NSFont.systemFont(ofSize: size, weight: weight)
}

func fontSerif(_ size: CGFloat, bold: Bool = true) -> NSFont {
    let candidates = bold
        ? ["STSongti-SC-Black", "STSongti-SC-Bold", "Songti SC Bold", "STSong"]
        : ["STSongti-SC-Regular", "Songti SC", "STSong"]
    for c in candidates {
        if let f = NSFont(name: c, size: size) { return f }
    }
    return fontSans(size, weight: bold ? .bold : .regular)
}

func fontMono(_ size: CGFloat, bold: Bool = false) -> NSFont {
    let name = bold ? "Menlo-Bold" : "Menlo-Regular"
    return NSFont(name: name, size: size) ?? NSFont.monospacedSystemFont(ofSize: size, weight: bold ? .bold : .regular)
}

// MARK: - Drawing Primitives
func fillRoundedRect(_ ctx: CGContext, _ rect: CGRect, radius: CGFloat, fill: NSColor? = nil, stroke: NSColor? = nil, lineWidth: CGFloat = 1.0) {
    let path = CGPath(roundedRect: rect, cornerWidth: radius, cornerHeight: radius, transform: nil)
    ctx.saveGState()
    if let f = fill {
        ctx.addPath(path)
        ctx.setFillColor(f.cgColor)
        ctx.fillPath()
    }
    if let s = stroke {
        ctx.addPath(path)
        ctx.setStrokeColor(s.cgColor)
        ctx.setLineWidth(lineWidth)
        ctx.strokePath()
    }
    ctx.restoreGState()
}

func drawLinearGradient(_ ctx: CGContext, rect: CGRect, colors: [NSColor], start: CGPoint, end: CGPoint, clipRadius: CGFloat = 0) {
    ctx.saveGState()
    if clipRadius > 0 {
        let p = CGPath(roundedRect: rect, cornerWidth: clipRadius, cornerHeight: clipRadius, transform: nil)
        ctx.addPath(p)
        ctx.clip()
    } else {
        ctx.clip(to: rect)
    }
    let cgColors = colors.map { $0.cgColor } as CFArray
    if let grad = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: cgColors, locations: nil) {
        ctx.drawLinearGradient(grad, start: start, end: end, options: [])
    }
    ctx.restoreGState()
}

func drawRadialGlow(_ ctx: CGContext, center: CGPoint, radius: CGFloat, color: NSColor) {
    ctx.saveGState()
    let cgColors = [color.cgColor, color.withAlphaComponent(0).cgColor] as CFArray
    if let grad = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: cgColors, locations: [0.0, 1.0]) {
        ctx.drawRadialGradient(grad, startCenter: center, startRadius: 0, endCenter: center, endRadius: radius, options: [])
    }
    ctx.restoreGState()
}

@discardableResult
func drawText(_ text: String, in rect: CGRect, font: NSFont, color: NSColor, align: NSTextAlignment = .left, lineSpacing: CGFloat = 4.0, kern: CGFloat = 0.0) -> CGFloat {
    let para = NSMutableParagraphStyle()
    para.alignment = align
    para.lineSpacing = lineSpacing
    para.lineBreakMode = .byWordWrapping
    let attrs: [NSAttributedString.Key: Any] = [
        .font: font,
        .foregroundColor: color,
        .paragraphStyle: para,
        .kern: kern
    ]
    let attrStr = NSAttributedString(string: text, attributes: attrs)
    attrStr.draw(with: rect, options: [.usesLineFragmentOrigin, .usesFontLeading])
    let bounds = attrStr.boundingRect(with: CGSize(width: rect.width, height: 10000), options: [.usesLineFragmentOrigin, .usesFontLeading])
    return ceil(bounds.height)
}

func measureTextWidth(_ text: String, font: NSFont, kern: CGFloat = 0.0) -> CGFloat {
    let attrs: [NSAttributedString.Key: Any] = [.font: font, .kern: kern]
    return ceil((text as NSString).size(withAttributes: attrs).width)
}

func drawPill(_ ctx: CGContext, text: String, x: CGFloat, y: CGFloat, font: NSFont, textColor: NSColor, bg: NSColor, border: NSColor? = nil, padX: CGFloat = 12, padY: CGFloat = 5) -> CGFloat {
    let tw = measureTextWidth(text, font: font)
    let th = font.pointSize * 1.35
    let w = tw + padX * 2
    let h = th + padY * 2
    let rect = CGRect(x: x, y: y, width: w, height: h)
    fillRoundedRect(ctx, rect, radius: h / 2.0, fill: bg, stroke: border, lineWidth: 1.0)
    drawText(text, in: CGRect(x: x + padX, y: y + padY - 1, width: tw + 4, height: th + 4), font: font, color: textColor)
    return w
}

func drawImageAspectFill(_ ctx: CGContext, path: String, rect: CGRect, radius: CGFloat = 0, border: NSColor? = nil, borderWidth: CGFloat = 1.0, alignTop: Bool = true) {
    guard let img = NSImage(contentsOfFile: path) else {
        fillRoundedRect(ctx, rect, radius: radius, fill: C_SLATE_DARK, stroke: border, lineWidth: borderWidth)
        return
    }
    let imgSize = img.size
    let scale = max(rect.width / imgSize.width, rect.height / imgSize.height)
    let drawW = imgSize.width * scale
    let drawH = imgSize.height * scale
    let dx = rect.origin.x + (rect.width - drawW) / 2.0
    let dy = alignTop ? rect.origin.y : rect.origin.y + (rect.height - drawH) / 2.0
    let drawRect = CGRect(x: dx, y: dy, width: drawW, height: drawH)

    ctx.saveGState()
    let clipPath = CGPath(roundedRect: rect, cornerWidth: radius, cornerHeight: radius, transform: nil)
    ctx.addPath(clipPath)
    ctx.clip()
    img.draw(in: drawRect, from: .zero, operation: .sourceOver, fraction: 1.0, respectFlipped: true, hints: [.interpolation: NSImageInterpolation.high.rawValue])
    ctx.restoreGState()

    if let b = border {
        fillRoundedRect(ctx, rect, radius: radius, fill: nil, stroke: b, lineWidth: borderWidth)
    }
}

func drawImageAspectFit(_ ctx: CGContext, path: String, rect: CGRect, bg: NSColor, radius: CGFloat = 0, border: NSColor? = nil, borderWidth: CGFloat = 1.0) {
    fillRoundedRect(ctx, rect, radius: radius, fill: bg, stroke: nil)
    guard let img = NSImage(contentsOfFile: path) else { return }
    let imgSize = img.size
    let scale = min(rect.width / imgSize.width, rect.height / imgSize.height)
    let drawW = imgSize.width * scale
    let drawH = imgSize.height * scale
    let dx = rect.origin.x + (rect.width - drawW) / 2.0
    let dy = rect.origin.y + (rect.height - drawH) / 2.0
    let drawRect = CGRect(x: dx, y: dy, width: drawW, height: drawH)

    ctx.saveGState()
    let clipPath = CGPath(roundedRect: rect, cornerWidth: radius, cornerHeight: radius, transform: nil)
    ctx.addPath(clipPath)
    ctx.clip()
    img.draw(in: drawRect, from: .zero, operation: .sourceOver, fraction: 1.0, respectFlipped: true, hints: [.interpolation: NSImageInterpolation.high.rawValue])
    ctx.restoreGState()

    if let b = border {
        fillRoundedRect(ctx, rect, radius: radius, fill: nil, stroke: b, lineWidth: borderWidth)
    }
}

func drawWindowFrame(_ ctx: CGContext, imagePath: String, rect: CGRect, title: String, isDark: Bool = true, fitMode: Bool = false) {
    // Subtle elevation shadow
    ctx.saveGState()
    ctx.setShadow(offset: CGSize(width: 0, height: 10), blur: 24, color: NSColor.black.withAlphaComponent(0.18).cgColor)
    fillRoundedRect(ctx, rect, radius: 14, fill: isDark ? hex(0x0D131F) : C_CARD_WHITE)
    ctx.restoreGState()

    let barH: CGFloat = 28
    fillRoundedRect(ctx, rect, radius: 14, fill: isDark ? hex(0x0D131F) : C_CARD_WHITE, stroke: isDark ? hex(0x2A3950) : C_BORDER, lineWidth: 1.4)

    // macOS window header bar
    ctx.saveGState()
    let clipPath = CGPath(roundedRect: rect, cornerWidth: 14, cornerHeight: 14, transform: nil)
    ctx.addPath(clipPath)
    ctx.clip()

    ctx.setFillColor((isDark ? hex(0x162030) : hex(0xEEF2F7)).cgColor)
    ctx.fill(CGRect(x: rect.minX, y: rect.minY, width: rect.width, height: barH))

    let dotColors = [hex(0xFF5F56), hex(0xFFBD2E), hex(0x27C93F)]
    for (i, dc) in dotColors.enumerated() {
        ctx.setFillColor(dc.cgColor)
        ctx.fillEllipse(in: CGRect(x: rect.minX + 14 + CGFloat(i) * 15, y: rect.minY + 9.5, width: 9, height: 9))
    }
    drawText(title, in: CGRect(x: rect.minX + 68, y: rect.minY + 6, width: rect.width - 136, height: 18),
             font: fontMono(10.5, bold: false), color: isDark ? hex(0x94A3B8) : C_INK_MUTED, align: .center)

    let imgRect = CGRect(x: rect.minX, y: rect.minY + barH, width: rect.width, height: rect.height - barH)
    if fitMode {
        drawImageAspectFit(ctx, path: imagePath, rect: imgRect, bg: isDark ? hex(0x0B0F17) : C_CARD_WHITE)
    } else {
        drawImageAspectFill(ctx, path: imagePath, rect: imgRect, alignTop: true)
    }
    ctx.restoreGState()

    // Crisp outer rim
    fillRoundedRect(ctx, rect, radius: 14, fill: nil, stroke: isDark ? hex(0x334155) : C_BORDER, lineWidth: 1.2)
}

func drawSectionHeader(_ ctx: CGContext, num: String, tag: String, title: String, subtitle: String, rightMeta: String, y: CGFloat, accent: NSColor) {
    // Clean oversized sculptural editorial numeral
    drawText(num, in: CGRect(x: M - 2, y: y + 6, width: 92, height: 76),
             font: fontSerif(64, bold: true), color: accent.withAlphaComponent(0.24), kern: -2.0)
    // Crisp vertical accent rule separating numeral and typography
    ctx.setFillColor(accent.cgColor)
    ctx.fill(CGRect(x: M + 84, y: y + 14, width: 3.5, height: 72))

    // Eyebrow tag aligned with title
    drawText(tag, in: CGRect(x: M + 100, y: y + 10, width: 900, height: 18), font: fontMono(12, bold: true), color: accent, kern: 1.6)

    // Right-aligned spec pill to anchor the right edge cleanly
    let rmFont = fontMono(11, bold: true)
    let rmW = measureTextWidth(rightMeta, font: rmFont) + 26
    fillRoundedRect(ctx, CGRect(x: M + CW - rmW, y: y + 14, width: rmW, height: 28), radius: 14,
                    fill: accent.withAlphaComponent(0.09), stroke: accent.withAlphaComponent(0.35), lineWidth: 1.0)
    drawText(rightMeta, in: CGRect(x: M + CW - rmW + 13, y: y + 20.5, width: rmW - 26, height: 16),
             font: rmFont, color: accent, align: .center)

    // Bold Songti Editorial Title
    drawText(title, in: CGRect(x: M + 100, y: y + 31, width: CW - rmW - 116, height: 42), font: fontSerif(31, bold: true), color: C_INK_DARK, kern: 0.6)

    // Subtitle aligned with title
    drawText(subtitle, in: CGRect(x: M + 100, y: y + 73, width: CW - 100, height: 22), font: fontSans(13.5, weight: .regular), color: C_INK_MUTED)

    // Full-width precision hairline + thick accent anchor
    ctx.setFillColor(accent.withAlphaComponent(0.22).cgColor)
    ctx.fill(CGRect(x: M, y: y + 100, width: CW, height: 1.5))
    ctx.setFillColor(accent.cgColor)
    ctx.fill(CGRect(x: M, y: y + 99.5, width: 148, height: 3.0))
}

func drawForwardArrow(_ ctx: CGContext, x1: CGFloat, x2: CGFloat, y: CGFloat, color: NSColor, label: String) {
    ctx.saveGState()
    ctx.setStrokeColor(color.cgColor)
    ctx.setLineWidth(2.4)
    ctx.move(to: CGPoint(x: x1, y: y))
    ctx.addLine(to: CGPoint(x: x2 - 9, y: y))
    ctx.strokePath()

    // Filled crisp triangle arrowhead
    ctx.setFillColor(color.cgColor)
    ctx.move(to: CGPoint(x: x2, y: y))
    ctx.addLine(to: CGPoint(x: x2 - 11, y: y - 6))
    ctx.addLine(to: CGPoint(x: x2 - 11, y: y + 6))
    ctx.closePath()
    ctx.fillPath()
    ctx.restoreGState()

    // Micro signal label above arrow
    drawText(label, in: CGRect(x: x1 - 8, y: y - 22, width: (x2 - x1) + 16, height: 16),
             font: fontSans(9.5, weight: .semibold), color: color, align: .center)
}

func drawQRCode(_ ctx: CGContext, url: String, rect: CGRect) {
    let qrPath = "\(ASSETS_DIR)/qr-gewu-lab.png"
    guard let img = NSImage(contentsOfFile: qrPath) else { return }
    ctx.saveGState()
    ctx.interpolationQuality = .none
    img.draw(in: rect, from: .zero, operation: .sourceOver, fraction: 1.0, respectFlipped: true, hints: [.interpolation: NSImageInterpolation.none.rawValue])
    ctx.restoreGState()
}

// ============================================================================
// MARK: - Create PDF Context
// ============================================================================
var mediaBox = CGRect(x: 0, y: 0, width: W, height: H)
let pdfURL = URL(fileURLWithPath: OUT_PDF) as CFURL

guard let ctx = CGContext(pdfURL, mediaBox: &mediaBox, nil) else {
    fatalError("Failed to create PDF context at \(OUT_PDF)")
}

ctx.beginPDFPage(nil)
// Flip coordinate space to intuitive top-down (0,0 = top-left)
ctx.translateBy(x: 0, y: H)
ctx.scaleBy(x: 1, y: -1)

let nsCtx = NSGraphicsContext(cgContext: ctx, flipped: true)
NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = nsCtx

// ============================================================================
// BASE CANVAS BACKGROUND
// ============================================================================
ctx.setFillColor(C_BG_PAPER.cgColor)
ctx.fill(CGRect(x: 0, y: 0, width: W, height: H))

// ============================================================================
// 1. HERO HEADER (0 .. 468 pt) — Scheme C Matte Carbon Observatory
// ============================================================================
let HERO_H: CGFloat = 468
drawLinearGradient(ctx, rect: CGRect(x: 0, y: 0, width: W, height: HERO_H),
                   colors: [hex(0x060A11), hex(0x0C1524), hex(0x111E32)],
                   start: CGPoint(x: 0, y: 0), end: CGPoint(x: W, y: HERO_H))

// Subtle architectural grid lines + typographic watermark in hero
ctx.saveGState()
ctx.clip(to: CGRect(x: 0, y: 0, width: W, height: HERO_H))
ctx.setStrokeColor(hex(0x38BDF8, 0.05).cgColor)
ctx.setLineWidth(0.8)
var gx: CGFloat = 0
while gx < W {
    ctx.move(to: CGPoint(x: gx, y: 0))
    ctx.addLine(to: CGPoint(x: gx, y: HERO_H))
    gx += 48
}
var gy: CGFloat = 0
while gy < HERO_H {
    ctx.move(to: CGPoint(x: 0, y: gy))
    ctx.addLine(to: CGPoint(x: W, y: gy))
    gy += 48
}
ctx.strokePath()

// Subtle sculptural typographic watermark behind masthead
drawText("GEWU LAB", in: CGRect(x: M - 12, y: 26, width: 920, height: 170),
         font: fontSerif(142, bold: true), color: hex(0xFFFFFF, 0.032), kern: 8.0)

// Print-safe geometric orbital accent arcs (no radial alpha discs)
ctx.setStrokeColor(hex(0x22D3EE, 0.18).cgColor)
ctx.setLineWidth(1.3)
ctx.strokeEllipse(in: CGRect(x: W - 840, y: -130, width: 740, height: 740))
ctx.setStrokeColor(hex(0x10B981, 0.15).cgColor)
ctx.setLineDash(phase: 0, lengths: [7, 7])
ctx.strokeEllipse(in: CGRect(x: W - 760, y: -50, width: 580, height: 580))
ctx.setLineDash(phase: 0, lengths: [])
ctx.setFillColor(C_CYAN.withAlphaComponent(0.9).cgColor)
ctx.fill(CGRect(x: 0, y: 0, width: W, height: 5.0))
ctx.restoreGState()

// Left Column Text in Hero
let heroLeftW: CGFloat = 790
var px = M
px += drawPill(ctx, text: "GEWU PHYSICS LAB  ·  V2.0", x: px, y: 38, font: fontMono(11.5, bold: true),
               textColor: C_CYAN_BRIGHT, bg: hex(0x06B6D4, 0.16), border: hex(0x22D3EE, 0.5), padX: 14, padY: 5.5) + 12
_ = drawPill(ctx, text: "初高中物理交互式虚拟实验平台", x: px, y: 38, font: fontSans(12, weight: .medium),
             textColor: hex(0xCBD5E1), bg: hex(0x1E293B, 0.8), border: hex(0x334155, 0.9), padX: 14, padY: 5.5)

// Oversized Exhibition Masthead (92 pt Songti)
drawText("格物实验室", in: CGRect(x: M - 3, y: 80, width: heroLeftW, height: 112),
         font: fontSerif(92, bold: true), color: C_INK_LIGHT, kern: 5.0)

// Dual-tone Display Tagline (white + cyan contrast)
let tagPart1 = "从宏观天体力学，"
let tagPart2 = "到微观波动光学"
let tagFont = fontSans(29, weight: .bold)
let tag1W = measureTextWidth(tagPart1, font: tagFont, kern: 0.8)
drawText(tagPart1, in: CGRect(x: M, y: 196, width: tag1W + 10, height: 42),
         font: tagFont, color: C_INK_LIGHT, kern: 0.8)
drawText(tagPart2, in: CGRect(x: M + tag1W, y: 196, width: 420, height: 42),
         font: tagFont, color: C_CYAN_BRIGHT, kern: 0.8)

drawText("面向中学物理教学与自主探究的浏览器端科学仪器套件。融合确定性实时物理引擎、\n2D/3D 双视角同步观测、动态曲线探针与多角色 AI 教学智能体，让规律看得见、量得出、讲得清。",
         in: CGRect(x: M, y: 244, width: 775, height: 68),
         font: fontSans(15, weight: .regular), color: hex(0xCBD5E1), lineSpacing: 6.5)

// 3 Sleek Editorial Pillar Cards
let heroPillars = [
    ("01", "全学段课标对齐", "初中 36 探究 + 高中 24 开放", "人教版全册覆盖与习题可视化", C_CYAN_BRIGHT),
    ("02", "科研级实时仿真台", "2D/3D 双视角 · 曲线探针", "时间轴慢放 · 双采样 · CSV", C_EMERALD),
    ("03", "多角色 AI 协同矩阵", "光光 · 力力 · 小研错因辩论", "状态图步进引导 · 对话直控参数", C_AMBER)
]
let pCardW: CGFloat = (782 - 2 * 14) / 3.0
for (idx, p) in heroPillars.enumerated() {
    let cx = M + CGFloat(idx) * (pCardW + 14)
    let cy: CGFloat = 326
    let box = CGRect(x: cx, y: cy, width: pCardW, height: 102)
    fillRoundedRect(ctx, box, radius: 10, fill: hex(0x131D2E, 0.9), stroke: hex(0x283A54), lineWidth: 1.0)
    ctx.setFillColor(p.4.cgColor)
    ctx.fill(CGRect(x: cx + 14, y: cy + 12, width: 28, height: 3.0))
    drawText(p.0, in: CGRect(x: cx + pCardW - 44, y: cy + 8, width: 32, height: 18), font: fontMono(11, bold: true), color: p.4.withAlphaComponent(0.8), align: .right)
    drawText(p.1, in: CGRect(x: cx + 14, y: cy + 23, width: pCardW - 28, height: 22), font: fontSans(14, weight: .bold), color: C_INK_LIGHT)
    drawText(p.2, in: CGRect(x: cx + 14, y: cy + 49, width: pCardW - 28, height: 18), font: fontSans(11.5, weight: .medium), color: p.4)
    drawText(p.3, in: CGRect(x: cx + 14, y: cy + 71, width: pCardW - 28, height: 18), font: fontSans(10.5, weight: .regular), color: hex(0x94A3B8))
}

// Right Column Hero Visual: Framed High School Home Screenshot (Scheme C)
let heroShotRect = CGRect(x: M + 806, y: 40, width: CW - 806, height: 388)
drawWindowFrame(ctx, imagePath: "\(ASSETS_DIR)/senior-home-current.png", rect: heroShotRect,
                title: "gewu-physics-lab / high-school-observatory  ·  Scheme C", isDark: true, fitMode: false)

let heroBadgeRect = CGRect(x: heroShotRect.maxX - 246, y: heroShotRect.maxY - 38, width: 234, height: 28)
fillRoundedRect(ctx, heroBadgeRect, radius: 14, fill: hex(0x0B0F17, 0.9), stroke: hex(0x22D3EE, 0.55), lineWidth: 1.0)
drawText("实拍界面 · 高中物理数字观测站", in: CGRect(x: heroBadgeRect.minX + 12, y: heroBadgeRect.minY + 6, width: 210, height: 18),
         font: fontSans(11.5, weight: .medium), color: C_CYAN_BRIGHT, align: .center)

// ============================================================================
// 2. KPI METRICS RIBBON (468 .. 578 pt)
// ============================================================================
let KPI_Y: CGFloat = HERO_H
let KPI_H: CGFloat = 110
ctx.setFillColor(hex(0x111A29).cgColor)
ctx.fill(CGRect(x: 0, y: KPI_Y, width: W, height: KPI_H))
ctx.setFillColor(C_CYAN.withAlphaComponent(0.4).cgColor)
ctx.fill(CGRect(x: 0, y: KPI_Y, width: W, height: 1.5))
ctx.setFillColor(hex(0x0B0F17).cgColor)
ctx.fill(CGRect(x: 0, y: KPI_Y + KPI_H - 1.5, width: W, height: 1.5))

let kpis = [
    ("60", "项虚拟物理实验", "初中 36 探究 + 高中 24 开放实验", C_CYAN_BRIGHT),
    ("13", "大核心知识模块", "人教版初高中全册课标对齐", C_EMERALD),
    ("3+", "角色 AI 教学矩阵", "光光 · 力力 · 小研 + 教师端", C_AMBER),
    ("2D/3D", "双视图与曲线探针", "时间轴慢放 · 自动/手动双采样", C_INDIGO_BRIGHT),
    ("126", "项自动化测试覆盖", "~272 KB Gzip 首屏 · 离线运行", C_CYAN_BRIGHT)
]
let kpiColW = CW / CGFloat(kpis.count)
for (i, k) in kpis.enumerated() {
    let kx = M + CGFloat(i) * kpiColW
    if i > 0 {
        ctx.setFillColor(hex(0x2A3950).cgColor)
        ctx.fill(CGRect(x: kx, y: KPI_Y + 20, width: 1.0, height: KPI_H - 40))
    }
    let innerX = kx + (i == 0 ? 4 : 22)
    let kNumFont = fontMono(36, bold: true)
    drawText(k.0, in: CGRect(x: innerX, y: KPI_Y + 12, width: 150, height: 46), font: kNumFont, color: k.3)
    let numW = measureTextWidth(k.0, font: kNumFont)
    drawText(k.1, in: CGRect(x: innerX + numW + 10, y: KPI_Y + 29, width: kpiColW - numW - 34, height: 22),
             font: fontSans(14.5, weight: .bold), color: C_INK_LIGHT)
    drawText(k.2, in: CGRect(x: innerX, y: KPI_Y + 66, width: kpiColW - 26, height: 22),
             font: fontSans(12, weight: .regular), color: C_INK_SUB)
}

// ============================================================================
// 3. BAND 01 — 高中开放实验台 (606 .. 1178 pt)
// ============================================================================
let B1_Y: CGFloat = 606
drawSectionHeader(ctx, num: "01", tag: "SENIOR LAB  ·  SCIENTIFIC INSTRUMENT WORKBENCH",
                  title: "高中开放实验台：装置、参数、图像与读数实时联动",
                  subtitle: "严格对齐人教版高中物理六册（必修 1–3 + 选择性必修 1–3）并延伸习题场景可视化，打造磨砂炭黑科研级操作体验",
                  rightMeta: "24 OPEN LABS · 7 DOMAINS",
                  y: B1_Y, accent: C_CYAN_DEEP)

let B1_CONTENT_Y = B1_Y + 114
let B1_LEFT_W: CGFloat = 885
let B1_RIGHT_X: CGFloat = M + B1_LEFT_W + 28
let B1_RIGHT_W: CGFloat = CW - B1_LEFT_W - 28

// Left: Large Pendulum Workbench Screenshot + 4-Feature Strip Underneath
let pendRect = CGRect(x: M, y: B1_CONTENT_Y, width: B1_LEFT_W, height: 368)
drawWindowFrame(ctx, imagePath: "\(ASSETS_DIR)/senior-pendulum-current.png", rect: pendRect,
                title: "实验台实拍 · 单摆周期与重力加速度测定  |  2D/3D 双视角 + 实时摆角曲线 + 采样探针", isDark: true, fitMode: false)

let wbCaps = [
    ("2D / 3D 双视角", "VIEW", "自由切换平面测量标尺与立体空间视角，内置局部放大镜观测细节"),
    ("时间轴慢放拖回", "0.25×–2×", "高帧率确定性步进，支持随时暂停、倍速慢放与关键瞬间逐帧回看"),
    ("双模式数据采样", "AUTO / MAN", "支持一键模型自动采样或手动虚拟读数，直观对比理论与实验误差"),
    ("CSV 报告导出", "EXPORT", "本地自动沉淀多组实验记录表，一键导出标准 CSV 便于课堂分析")
]
let capW = (B1_LEFT_W - 3 * 12) / 4.0
let capY = pendRect.maxY + 12
for (i, cap) in wbCaps.enumerated() {
    let cx = M + CGFloat(i) * (capW + 12)
    let box = CGRect(x: cx, y: capY, width: capW, height: 78)
    fillRoundedRect(ctx, box, radius: 10, fill: C_CARD_WHITE, stroke: C_BORDER, lineWidth: 1.0)
    ctx.setFillColor(C_CYAN_DEEP.cgColor)
    ctx.fill(CGRect(x: cx + 12, y: capY + 11, width: 18, height: 3))
    drawText(cap.1, in: CGRect(x: cx + capW - 84, y: capY + 8, width: 72, height: 14),
             font: fontMono(8.8, bold: true), color: C_CYAN_DEEP.withAlphaComponent(0.75), align: .right)
    drawText(cap.0, in: CGRect(x: cx + 12, y: capY + 19, width: capW - 24, height: 19), font: fontSans(12.8, weight: .bold), color: C_INK_DARK)
    drawText(cap.2, in: CGRect(x: cx + 12, y: capY + 40, width: capW - 24, height: 34), font: fontSans(10.4, weight: .regular), color: C_INK_MUTED, lineSpacing: 2.5)
}

// Right: 7 High School Domains × 24 Open Experiments Matrix Card (height 458 pt = 368 + 12 + 78)
let b1RightCard = CGRect(x: B1_RIGHT_X, y: B1_CONTENT_Y, width: B1_RIGHT_W, height: 458)
fillRoundedRect(ctx, b1RightCard, radius: 14, fill: C_CARD_WHITE, stroke: C_BORDER, lineWidth: 1.2)

drawLinearGradient(ctx, rect: CGRect(x: B1_RIGHT_X, y: B1_CONTENT_Y, width: B1_RIGHT_W, height: 44),
                   colors: [hex(0x0E1726), hex(0x162438)],
                   start: CGPoint(x: B1_RIGHT_X, y: B1_CONTENT_Y),
                   end: CGPoint(x: B1_RIGHT_X + B1_RIGHT_W, y: B1_CONTENT_Y), clipRadius: 14)
ctx.setFillColor(hex(0x131F31).cgColor)
ctx.fill(CGRect(x: B1_RIGHT_X, y: B1_CONTENT_Y + 30, width: B1_RIGHT_W, height: 14))

drawText("人教版六册 · 7 大领域 24 项开放实验", in: CGRect(x: B1_RIGHT_X + 18, y: B1_CONTENT_Y + 11, width: 420, height: 22),
         font: fontSans(15, weight: .bold), color: C_INK_LIGHT)
_ = drawPill(ctx, text: "+ 习题可视化引擎", x: B1_RIGHT_X + B1_RIGHT_W - 140, y: B1_CONTENT_Y + 9.5,
             font: fontSans(10.8, weight: .semibold), textColor: C_CYAN_BRIGHT, bg: hex(0x06B6D4, 0.2), border: hex(0x22D3EE, 0.5), padX: 10, padY: 3.5)

let hsDomains: [(String, String, String, NSColor)] = [
    ("运动与牛顿力学", "必修1 · 4项", "匀变速直线运动 · 探究加速度与力/质量关系 · 力的合成与分解 · 弹簧弹力", C_CYAN_DEEP),
    ("曲线运动与天体", "必修2 · 3项", "平抛运动轨迹分解 · 圆周向心力定量验证 · 万有引力与卫星轨道仿真", C_CYAN_DEEP),
    ("机械能与动量", "选必1 · 3项", "验证机械能守恒 · 动能定理定量探究 · 一维弹性/非弹性碰撞与动量守恒", C_EMERALD_DEEP),
    ("静电场与恒定电路", "必修3 · 4项", "库仑扭秤与电场线 · 电容器充放电曲线 · 伏安法测电阻 · 测电动势与内阻", C_AMBER_DEEP),
    ("磁场与电磁感应", "选必2 · 4项", "洛伦兹力与带电粒子偏转 · 法拉第电磁感应 · 楞次定律 · 交变电流波形", C_AMBER_DEEP),
    ("机械波与波动光学", "选必1 · 4项", "单摆测重力加速度 · 简谐波传播干涉 · 双缝干涉测波长 · 光的折射全反射", C_INDIGO_DEEP),
    ("热学与近代物理", "选必3 · 2项", "理想气体等温/等压定律 · 光电效应遏止电压与逸出功 · 氢原子能级跃迁", C_INDIGO_DEEP)
]

var dy = B1_CONTENT_Y + 52
for (idx, dom) in hsDomains.enumerated() {
    let rowH: CGFloat = 49
    let rBox = CGRect(x: B1_RIGHT_X + 14, y: dy, width: B1_RIGHT_W - 28, height: rowH)
    fillRoundedRect(ctx, rBox, radius: 8, fill: idx % 2 == 0 ? C_CARD_TINT : C_CARD_WHITE, stroke: hex(0xE6ECF3), lineWidth: 0.9)
    ctx.setFillColor(dom.3.cgColor)
    ctx.fill(CGRect(x: rBox.minX + 10, y: rBox.minY + 9, width: 4, height: rowH - 18))
    drawText(dom.0, in: CGRect(x: rBox.minX + 22, y: rBox.minY + 5.5, width: 220, height: 18), font: fontSans(13, weight: .bold), color: C_INK_DARK)
    let pillW = measureTextWidth(dom.1, font: fontMono(9.5, bold: true)) + 16
    _ = drawPill(ctx, text: dom.1, x: rBox.maxX - pillW - 8, y: rBox.minY + 4.5, font: fontMono(9.5, bold: true),
                 textColor: dom.3, bg: dom.3.withAlphaComponent(0.10), padX: 8, padY: 2.0)
    drawText(dom.2, in: CGRect(x: rBox.minX + 22, y: rBox.minY + 25, width: rBox.width - 32, height: 19), font: fontSans(11.1, weight: .regular), color: C_INK_BODY)
    dy += rowH + 4.5
}

// Crisp summary footer strip inside Band 01 right card (eliminates bottom blank strip)
let b1FootRect = CGRect(x: B1_RIGHT_X + 14, y: dy + 2, width: B1_RIGHT_W - 28, height: 24)
fillRoundedRect(ctx, b1FootRect, radius: 6, fill: hex(0xF1F5F9), stroke: hex(0xDCE3EC), lineWidth: 0.8)
drawText("全册覆盖：必修 1–3 + 选择性必修 1–3 核心必做实验 · 支持自定义初始条件与误差对照",
         in: CGRect(x: b1FootRect.minX + 10, y: b1FootRect.minY + 4.5, width: b1FootRect.width - 20, height: 16),
         font: fontSans(10.5, weight: .medium), color: C_INK_BODY, align: .center)

// ============================================================================
// 4. BAND 02 — 初中情景探究 & 多角色 AI 教学矩阵 (1206 .. 1756 pt)
// ============================================================================
let B2_Y: CGFloat = 1206
drawSectionHeader(ctx, num: "02", tag: "JUNIOR LAB & AI PEDAGOGY MATRIX",
                  title: "初中情景探究与多角色 AI 教学协同",
                  subtitle: "左侧 6 大领域 36 项生活化实验闭环；右侧三大 AI 角色基于状态图引导、BKT 追踪与实验台直控实现启发式教学",
                  rightMeta: "36 INQUIRY LABS · 3+ AI AGENTS",
                  y: B2_Y, accent: C_EMERALD_DEEP)

let B2_CONTENT_Y = B2_Y + 114  // 1320
let B2_LEFT_W: CGFloat = 768
let B2_RIGHT_X: CGFloat = M + B2_LEFT_W + 28
let B2_RIGHT_W: CGFloat = CW - B2_LEFT_W - 28  // 776.79

// Left Top Row (height 252): Proportional Junior Optics Window (ZERO white pillarbox!) + 4-Item Feature Card
let jrWinW: CGFloat = 472   // image area 472 x 224 = 2.107:1 (exact match for 1440x692 = 2.081:1!)
let jrWinH: CGFloat = 252
let jrShotRect = CGRect(x: M, y: B2_CONTENT_Y, width: jrWinW, height: jrWinH)
drawWindowFrame(ctx, imagePath: "\(ASSETS_DIR)/junior-optics-current.png", rect: jrShotRect,
                title: "初中实拍 · 光的色散与三棱镜光路", isDark: false, fitMode: false)

// Adjacent Feature Highlights Card filling the remaining 284 pt cleanly
let jrSideX = M + jrWinW + 12
let jrSideW = B2_LEFT_W - jrWinW - 12  // 284 pt
let jrSideRect = CGRect(x: jrSideX, y: B2_CONTENT_Y, width: jrSideW, height: jrWinH)
fillRoundedRect(ctx, jrSideRect, radius: 12, fill: hex(0x0E1B24), stroke: hex(0x1E3A4A), lineWidth: 1.1)

drawText("JUNIOR HIGHLIGHTS", in: CGRect(x: jrSideX + 14, y: B2_CONTENT_Y + 12, width: jrSideW - 28, height: 14),
         font: fontMono(9.5, bold: true), color: C_EMERALD, kern: 1.0)
drawText("生活化实景探究亮点", in: CGRect(x: jrSideX + 14, y: B2_CONTENT_Y + 28, width: jrSideW - 28, height: 20),
         font: fontSans(14, weight: .bold), color: C_INK_LIGHT)

let jrHighlights = [
    ("实时光路折射演算", "三棱镜色散与单/复色光实时对比"),
    ("虚拟仪表精密读数", "天平、量筒、电流/电压表动态交互"),
    ("生活情境任务驱动", "从日常物理现象引出核心探究问题"),
    ("可视化草稿白板", "支持画受力图、光路图与电路简图")
]
for (hi, hItem) in jrHighlights.enumerated() {
    let hy = B2_CONTENT_Y + 56 + CGFloat(hi) * 47
    let hBox = CGRect(x: jrSideX + 12, y: hy, width: jrSideW - 24, height: 41)
    fillRoundedRect(ctx, hBox, radius: 7, fill: hex(0x152734), stroke: hex(0x234254), lineWidth: 0.8)
    ctx.setFillColor(C_EMERALD.cgColor)
    ctx.fill(CGRect(x: hBox.minX + 8, y: hBox.minY + 9, width: 3, height: 23))
    drawText(hItem.0, in: CGRect(x: hBox.minX + 17, y: hBox.minY + 5, width: hBox.width - 24, height: 16), font: fontSans(11.5, weight: .bold), color: C_INK_LIGHT)
    drawText(hItem.1, in: CGRect(x: hBox.minX + 17, y: hBox.minY + 22, width: hBox.width - 24, height: 15), font: fontSans(10, weight: .regular), color: hex(0x94A3B8))
}

// Left Middle: 6 Compact Domain Cards (3 cols × 2 rows)
let jrDomains = [
    ("光现象", "6 主题", "色散 · 反射折射 · 透镜成像"),
    ("声现象", "5 主题", "振动发声 · 音调响度 · 波形"),
    ("运动与力", "7 主题", "二力平衡 · 摩擦 · 杠杆浮力"),
    ("电与磁", "8 主题", "串并联 · 欧姆定律 · 电磁铁"),
    ("热与物态", "5 主题", "熔化凝固 · 沸腾曲线 · 比热容"),
    ("质量密度", "5 主题", "托盘天平 · 量筒排水测密度")
]
let jrCardW = (B2_LEFT_W - 2 * 10) / 3.0
let jrCardH: CGFloat = 52
let jrGridY = jrShotRect.maxY + 10  // 1582
for (i, d) in jrDomains.enumerated() {
    let col = i % 3
    let row = i / 3
    let cx = M + CGFloat(col) * (jrCardW + 10)
    let cy = jrGridY + CGFloat(row) * (jrCardH + 8)
    let rect = CGRect(x: cx, y: cy, width: jrCardW, height: jrCardH)
    fillRoundedRect(ctx, rect, radius: 8, fill: C_CARD_WHITE, stroke: C_BORDER, lineWidth: 1.0)
    ctx.setFillColor(C_EMERALD.cgColor)
    ctx.fill(CGRect(x: cx + 10, y: cy + 9, width: 3.5, height: 15))
    drawText(d.0, in: CGRect(x: cx + 19, y: cy + 7, width: 110, height: 18), font: fontSans(13, weight: .bold), color: C_INK_DARK)
    _ = drawPill(ctx, text: d.1, x: cx + jrCardW - 58, y: cy + 6.5, font: fontMono(9.2, bold: true),
                 textColor: C_EMERALD_DEEP, bg: C_EMERALD_SOFT, border: C_EMERALD.withAlphaComponent(0.35), padX: 6.5, padY: 1.8)
    drawText(d.2, in: CGRect(x: cx + 10, y: cy + 29, width: jrCardW - 20, height: 18),
             font: fontSans(10.5, weight: .regular), color: C_INK_BODY)
}

// Left Bottom: 4-Step Inquiry Loop Dark Strip (ends at 1756)
let loopY = jrGridY + 2 * (jrCardH + 8) + 2  // 1704
let loopRect = CGRect(x: M, y: loopY, width: B2_LEFT_W, height: 52)
fillRoundedRect(ctx, loopRect, radius: 9, fill: hex(0x0F1C24), stroke: hex(0x1E3A47), lineWidth: 1.0)
let steps = [
    ("01 提出问题", "生活情境导入"),
    ("02 控制变量", "主动调节参数"),
    ("03 记录证据", "读取仪表数据"),
    ("04 解释反思", "检验猜想结论")
]
let stepW = (B2_LEFT_W - 20) / 4.0
for (i, s) in steps.enumerated() {
    let sx = M + 10 + CGFloat(i) * stepW
    drawText(s.0, in: CGRect(x: sx + 8, y: loopY + 8, width: stepW - 22, height: 18), font: fontSans(12, weight: .bold), color: C_EMERALD)
    drawText(s.1, in: CGRect(x: sx + 8, y: loopY + 28, width: stepW - 22, height: 16), font: fontSans(10.5, weight: .regular), color: hex(0xCBD5E1))
    if i < 3 {
        drawText("→", in: CGRect(x: sx + stepW - 16, y: loopY + 16, width: 18, height: 20), font: fontSans(14, weight: .bold), color: hex(0x475569), align: .center)
    }
}

// Right Column: 3 Rich AI Role Cards (height = 136*3 + 14*2 = 436 pt, aligning cleanly with left 1320..1756!)
struct AIRole {
    let name: String
    let subtitle: String
    let desc: String
    let tags: [String]
    let accent: NSColor
    let softBg: NSColor
    let imagePath: String?
}
let aiRoles = [
    AIRole(
        name: "光光 · 初中探究助教",
        subtitle: "情景启发 · 题意定位 · 物理草稿白板",
        desc: "结合当前初中实验状态提供苏格拉底式分步提问，支持按题目关键词精准定位实验，内置 BKT 掌握度追踪与可视化草稿白板。",
        tags: ["AgentStateGraph 状态图", "题意精准定位实验", "BKT 掌握度追踪", "物理草稿白板"],
        accent: C_AMBER_DEEP, softBg: C_AMBER_SOFT,
        imagePath: "\(V2_ASSETS_DIR)/guangguang.png"
    ),
    AIRole(
        name: "力力 · 高中建模导师",
        subtitle: "问力力 / 现场判断 / 速查工具三标签",
        desc: "深度接入高中实验台实时状态，支持「对话直控实验台参数」、一键生成现场诊断与误差来源追问，并提供常用公式/量纲速查。",
        tags: ["对话直控实验台参数", "现场判断与误差追问", "公式与量纲速查", "桌面/移动端全适配"],
        accent: C_CYAN_DEEP, softBg: C_CYAN_SOFT,
        imagePath: "\(V2_ASSETS_DIR)/lili.png"
    ),
    AIRole(
        name: "小研（AI 错因同伴）& 教师端",
        subtitle: "同伴错因辩论 · 课例演示 · 班级任务",
        desc: "AI 同伴「小研」主动提出典型物理迷思概念，引导学生在反驳与实测中建构真知；教师端提供大屏课例演示与班级探究任务分发。",
        tags: ["AI 同伴迷思概念辩论", "大屏实验课例演示", "班级任务与报告收集", "本地离线兜底策略"],
        accent: C_INDIGO_DEEP, softBg: C_INDIGO_SOFT,
        imagePath: nil
    )
]
let aiCardH: CGFloat = 136
let aiGap: CGFloat = 14
for (i, role) in aiRoles.enumerated() {
    let cy = B2_CONTENT_Y + CGFloat(i) * (aiCardH + aiGap)
    let cardRect = CGRect(x: B2_RIGHT_X, y: cy, width: B2_RIGHT_W, height: aiCardH)
    fillRoundedRect(ctx, cardRect, radius: 12, fill: C_CARD_WHITE, stroke: C_BORDER, lineWidth: 1.1)
    ctx.setFillColor(role.accent.cgColor)
    ctx.fill(CGRect(x: B2_RIGHT_X, y: cy + 14, width: 4.5, height: aiCardH - 28))

    let avatarRect = CGRect(x: B2_RIGHT_X + 18, y: cy + 25, width: 84, height: 84)
    if let imgPath = role.imagePath {
        drawImageAspectFill(ctx, path: imgPath, rect: avatarRect, radius: 42, border: role.accent.withAlphaComponent(0.45), borderWidth: 2.2, alignTop: false)
    } else {
        drawLinearGradient(ctx, rect: avatarRect, colors: [hex(0x4F46E5), hex(0x0E7490)],
                           start: CGPoint(x: avatarRect.minX, y: avatarRect.minY),
                           end: CGPoint(x: avatarRect.maxX, y: avatarRect.maxY), clipRadius: 42)
        ctx.saveGState()
        ctx.setStrokeColor(NSColor.white.withAlphaComponent(0.35).cgColor)
        ctx.setLineWidth(1.4)
        ctx.strokeEllipse(in: avatarRect.insetBy(dx: 12, dy: 12))
        let p1 = CGPoint(x: avatarRect.midX, y: avatarRect.minY + 23)
        let p2 = CGPoint(x: avatarRect.minX + 24, y: avatarRect.maxY - 24)
        let p3 = CGPoint(x: avatarRect.maxX - 24, y: avatarRect.maxY - 24)
        ctx.setStrokeColor(NSColor.white.withAlphaComponent(0.85).cgColor)
        ctx.setLineWidth(2.2)
        ctx.move(to: p1); ctx.addLine(to: p2); ctx.move(to: p2); ctx.addLine(to: p3); ctx.move(to: p3); ctx.addLine(to: p1)
        ctx.strokePath()
        for pt in [p1, p2, p3] {
            ctx.setFillColor(NSColor.white.cgColor)
            ctx.fillEllipse(in: CGRect(x: pt.x - 5.5, y: pt.y - 5.5, width: 11, height: 11))
        }
        ctx.restoreGState()
    }

    let tx = B2_RIGHT_X + 116
    let tw = B2_RIGHT_W - 132
    drawText(role.name, in: CGRect(x: tx, y: cy + 13, width: 320, height: 22), font: fontSans(15.5, weight: .bold), color: C_INK_DARK)
    drawText(role.subtitle, in: CGRect(x: tx + 240, y: cy + 15, width: tw - 240, height: 18), font: fontSans(11, weight: .medium), color: role.accent, align: .right)
    drawText(role.desc, in: CGRect(x: tx, y: cy + 41, width: tw, height: 46), font: fontSans(12.2, weight: .regular), color: C_INK_BODY, lineSpacing: 4.0)

    // Evenly fill the pill row across the full card width
    var tagX = tx
    for tag in role.tags {
        tagX += drawPill(ctx, text: tag, x: tagX, y: cy + 97, font: fontSans(10.5, weight: .medium),
                         textColor: role.accent, bg: role.softBg, border: role.accent.withAlphaComponent(0.3), padX: 11, padY: 3.5) + 8
    }
}

// ============================================================================
// 5. BAND 03 — 核心技术逻辑闭环图 (1780 .. 2324 pt)
// ============================================================================
let B3_Y: CGFloat = 1780
drawSectionHeader(ctx, num: "03", tag: "TECHNICAL LOGIC  ·  CLOSED-LOOP ARCHITECTURE DIAGRAM",
                  title: "核心技术逻辑图：物理仿真与 AI 智能体闭环架构",
                  subtitle: "从多模态实验交互到确定性数值求解，再到 AgentStateGraph 教学推理与 agentLabControlBridge 参数回写，形成完整闭环",
                  rightMeta: "4-STAGE CLOSED LOOP · 6 PACKAGES",
                  y: B3_Y, accent: C_INDIGO_DEEP)

let B3_PANEL_Y: CGFloat = B3_Y + 114  // 1892
let B3_PANEL_H: CGFloat = 430         // ends at 2322
let panelRect = CGRect(x: M, y: B3_PANEL_Y, width: CW, height: B3_PANEL_H)

// Dark Blueprint Panel Canvas
drawLinearGradient(ctx, rect: panelRect, colors: [hex(0x09101C), hex(0x0E1728), hex(0x0B1322)],
                   start: CGPoint(x: panelRect.minX, y: panelRect.minY),
                   end: CGPoint(x: panelRect.maxX, y: panelRect.maxY), clipRadius: 16)

// Subtle Blueprint Engineering Grid inside Panel
ctx.saveGState()
let panelClip = CGPath(roundedRect: panelRect, cornerWidth: 16, cornerHeight: 16, transform: nil)
ctx.addPath(panelClip)
ctx.clip()
ctx.setStrokeColor(hex(0x38BDF8, 0.055).cgColor)
ctx.setLineWidth(0.7)
var bgx = panelRect.minX + 32
while bgx < panelRect.maxX {
    ctx.move(to: CGPoint(x: bgx, y: panelRect.minY))
    ctx.addLine(to: CGPoint(x: bgx, y: panelRect.maxY))
    bgx += 32
}
var bgy = panelRect.minY + 32
while bgy < panelRect.maxY {
    ctx.move(to: CGPoint(x: panelRect.minX, y: bgy))
    ctx.addLine(to: CGPoint(x: panelRect.maxX, y: bgy))
    bgy += 32
}
ctx.strokePath()

// Top Blueprint Header Bar
ctx.setFillColor(hex(0x132035).cgColor)
ctx.fill(CGRect(x: panelRect.minX, y: panelRect.minY, width: panelRect.width, height: 34))
ctx.setFillColor(hex(0x22D3EE, 0.35).cgColor)
ctx.fill(CGRect(x: panelRect.minX, y: panelRect.minY + 34, width: panelRect.width, height: 1.0))
ctx.restoreGState()

fillRoundedRect(ctx, panelRect, radius: 16, fill: nil, stroke: hex(0x2A3F5F), lineWidth: 1.4)

drawText("DATA & CONTROL FLOW  ·  全链路闭环数据流与控制回写架构", in: CGRect(x: panelRect.minX + 22, y: panelRect.minY + 9, width: 700, height: 18),
         font: fontMono(11, bold: true), color: C_CYAN_BRIGHT, kern: 1.2)
drawText("REACT 19  ·  THREE.JS  ·  TYPESCRIPT MONOREPO  ·  ZERO-DEP STATE GRAPH", in: CGRect(x: panelRect.maxX - 580, y: panelRect.minY + 9, width: 558, height: 18),
         font: fontMono(10, bold: false), color: hex(0x94A3B8), align: .right, kern: 0.8)

// 4 Stage Nodes Geometry
let nodePadX: CGFloat = 28
let arrowGap: CGFloat = 46
let nodeW: CGFloat = (CW - 2 * nodePadX - 3 * arrowGap) / 4.0  // ~344.7 pt
let nodeY: CGFloat = B3_PANEL_Y + 94   // 1986
let nodeH: CGFloat = 226               // ends at 2212

let stage1X = M + nodePadX
let stage2X = stage1X + nodeW + arrowGap
let stage3X = stage2X + nodeW + arrowGap
let stage4X = stage3X + nodeW + arrowGap

// Top-Left Entry Trigger above Stage 1
let entryMidX = stage1X + nodeW / 2.0
let fbTopY    = B3_PANEL_Y + 56
let entryLabel = "▶ 用户 / 教师操作与习题提问触发"
let entryW = measureTextWidth(entryLabel, font: fontSans(11, weight: .semibold)) + 26
fillRoundedRect(ctx, CGRect(x: entryMidX - entryW / 2.0, y: fbTopY - 13, width: entryW, height: 26), radius: 13,
                fill: hex(0x0E2233), stroke: C_CYAN_BRIGHT.withAlphaComponent(0.65), lineWidth: 1.1)
drawText(entryLabel, in: CGRect(x: entryMidX - entryW / 2.0 + 13, y: fbTopY - 7.5, width: entryW - 26, height: 18),
         font: fontSans(11, weight: .semibold), color: C_CYAN_BRIGHT, align: .center)
ctx.saveGState()
ctx.setStrokeColor(C_CYAN_BRIGHT.withAlphaComponent(0.8).cgColor)
ctx.setLineWidth(2.0)
ctx.move(to: CGPoint(x: entryMidX, y: fbTopY + 13))
ctx.addLine(to: CGPoint(x: entryMidX, y: nodeY - 11))
ctx.strokePath()
ctx.setFillColor(C_CYAN_BRIGHT.cgColor)
ctx.move(to: CGPoint(x: entryMidX, y: nodeY - 2))
ctx.addLine(to: CGPoint(x: entryMidX - 5.5, y: nodeY - 12))
ctx.addLine(to: CGPoint(x: entryMidX + 5.5, y: nodeY - 12))
ctx.closePath()
ctx.fillPath()
ctx.restoreGState()

// Top Dashed Feedback Loop: Stage 4 top-center -> up -> left -> down into Stage 2 top-center
let fbStartX = stage4X + nodeW / 2.0
let fbEndX   = stage2X + nodeW / 2.0

ctx.saveGState()
ctx.setStrokeColor(C_CYAN_BRIGHT.withAlphaComponent(0.85).cgColor)
ctx.setLineWidth(2.2)
ctx.setLineDash(phase: 0, lengths: [7, 5])
ctx.move(to: CGPoint(x: fbStartX, y: nodeY - 2))
ctx.addLine(to: CGPoint(x: fbStartX, y: fbTopY))
ctx.addLine(to: CGPoint(x: fbEndX, y: fbTopY))
ctx.addLine(to: CGPoint(x: fbEndX, y: nodeY - 12))
ctx.strokePath()
ctx.setLineDash(phase: 0, lengths: [])

// Downward filled arrowhead into Stage 2
ctx.setFillColor(C_CYAN_BRIGHT.cgColor)
ctx.move(to: CGPoint(x: fbEndX, y: nodeY - 2))
ctx.addLine(to: CGPoint(x: fbEndX - 6.5, y: nodeY - 13))
ctx.addLine(to: CGPoint(x: fbEndX + 6.5, y: nodeY - 13))
ctx.closePath()
ctx.fillPath()
// Origin dot on Stage 4
ctx.fillEllipse(in: CGRect(x: fbStartX - 4.5, y: nodeY - 6.5, width: 9, height: 9))
ctx.restoreGState()

// Feedback Loop Badge centered on top dashed line
let fbLabel = "↺ 闭环参数回写通道（agentLabControlBridge）：AI 对话指令自动调节实验参数与观测视角"
let fbBadgeW = measureTextWidth(fbLabel, font: fontSans(11.2, weight: .semibold)) + 28
let fbBadgeX = (fbEndX + fbStartX - fbBadgeW) / 2.0
fillRoundedRect(ctx, CGRect(x: fbBadgeX, y: fbTopY - 13, width: fbBadgeW, height: 26), radius: 13,
                fill: hex(0x0B1E2E), stroke: C_CYAN_BRIGHT.withAlphaComponent(0.75), lineWidth: 1.2)
drawText(fbLabel, in: CGRect(x: fbBadgeX + 14, y: fbTopY - 7.5, width: fbBadgeW - 28, height: 18),
         font: fontSans(11.2, weight: .semibold), color: C_CYAN_BRIGHT, align: .center)

// Draw 4 Stage Cards
struct TechStage {
    let num: String
    let pkg: String
    let title: String
    let bullets: [String]
    let footerTag: String
    let accent: NSColor
}

let techStages = [
    TechStage(
        num: "STAGE 01", pkg: "apps/web · UI", title: "多模态交互入口",
        bullets: [
            "实验台参数操控与 2D/3D 视图切换",
            "自然语言提问与物理习题题意输入",
            "教师大屏课例演示与班级任务组织"
        ],
        footerTag: "React 19 · 方案 C · 桌面/移动适配", accent: C_CYAN_BRIGHT
    ),
    TechStage(
        num: "STAGE 02", pkg: "packages/physics", title: "确定性物理与渲染引擎",
        bullets: [
            "确定性数值积分（力学 / 电磁 / 波动）",
            "2D Canvas 精密标尺 + Three.js 懒加载 3D",
            "实时曲线探针 · 自动/手动双采样 · CSV"
        ],
        footerTag: "60 项实验 · 高帧率时间轴慢放拖回", accent: C_EMERALD
    ),
    TechStage(
        num: "STAGE 03", pkg: "packages/harness", title: "多角色 AI 教学引擎",
        bullets: [
            "零依赖 AgentStateGraph 状态图编排",
            "BKT 贝叶斯掌握度追踪与题意实验定位",
            "光光 / 力力 / 小研三角色启发式策略"
        ],
        footerTag: "苏格拉底引导 · 迷思概念同伴辩论", accent: C_AMBER
    ),
    TechStage(
        num: "STAGE 04", pkg: "agentLabControlBridge", title: "教学反馈与直控回写",
        bullets: [
            "对话指令直接修改实验变量与视角",
            "现场实验诊断、误差追问与公式速查",
            "物理草稿白板与学情证据本地沉淀"
        ],
        footerTag: "可执行动作回写 · 闭环验证规律", accent: C_INDIGO_BRIGHT
    )
]

let stageXs = [stage1X, stage2X, stage3X, stage4X]
for (i, st) in techStages.enumerated() {
    let sx = stageXs[i]
    let sRect = CGRect(x: sx, y: nodeY, width: nodeW, height: nodeH)
    fillRoundedRect(ctx, sRect, radius: 12, fill: hex(0x131E30), stroke: st.accent.withAlphaComponent(0.5), lineWidth: 1.3)

    // Top colored accent strip inside node
    ctx.setFillColor(st.accent.cgColor)
    ctx.fill(CGRect(x: sx + 14, y: nodeY + 10, width: 42, height: 3.5))

    // Stage Number + Package Pill
    drawText(st.num, in: CGRect(x: sx + 14, y: nodeY + 20, width: 95, height: 16), font: fontMono(10.5, bold: true), color: st.accent)
    let pkgW = measureTextWidth(st.pkg, font: fontMono(9.5, bold: false)) + 16
    fillRoundedRect(ctx, CGRect(x: sx + nodeW - pkgW - 12, y: nodeY + 17, width: pkgW, height: 20), radius: 5,
                    fill: st.accent.withAlphaComponent(0.14), stroke: st.accent.withAlphaComponent(0.4), lineWidth: 0.8)
    drawText(st.pkg, in: CGRect(x: sx + nodeW - pkgW - 4, y: nodeY + 20.5, width: pkgW - 12, height: 14),
             font: fontMono(9.5, bold: false), color: st.accent, align: .center)

    // Stage Title
    drawText(st.title, in: CGRect(x: sx + 14, y: nodeY + 45, width: nodeW - 28, height: 24),
             font: fontSans(16, weight: .bold), color: C_INK_LIGHT)

    // Divider
    ctx.setFillColor(hex(0x263750).cgColor)
    ctx.fill(CGRect(x: sx + 14, y: nodeY + 75, width: nodeW - 28, height: 1.0))

    // 3 Crisp Bullet Items
    for (bi, bText) in st.bullets.enumerated() {
        let by = nodeY + 86 + CGFloat(bi) * 35
        ctx.setFillColor(st.accent.cgColor)
        ctx.fillEllipse(in: CGRect(x: sx + 16, y: by + 6.5, width: 5.5, height: 5.5))
        drawText(bText, in: CGRect(x: sx + 28, y: by, width: nodeW - 40, height: 30),
                 font: fontSans(11.8, weight: .regular), color: hex(0xE2E8F0), lineSpacing: 2.2)
    }

    // Bottom micro footer strip inside stage card
    fillRoundedRect(ctx, CGRect(x: sx + 12, y: nodeY + nodeH - 34, width: nodeW - 24, height: 24), radius: 6,
                    fill: hex(0x0C1422), stroke: hex(0x22324A), lineWidth: 0.8)
    drawText(st.footerTag, in: CGRect(x: sx + 18, y: nodeY + nodeH - 29.5, width: nodeW - 36, height: 16),
             font: fontSans(10, weight: .medium), color: hex(0x94A3B8), align: .center)
}

// Forward Vector Arrows between Stages (1->2, 2->3, 3->4)
let arrowY = nodeY + nodeH / 2.0
let arrowMeta: [(NSColor, String)] = [
    (C_CYAN_BRIGHT, "参数/提问"),
    (C_EMERALD, "状态快照"),
    (C_AMBER, "教学决策")
]
for i in 0..<3 {
    let x1 = stageXs[i] + nodeW + 4
    let x2 = stageXs[i + 1] - 4
    drawForwardArrow(ctx, x1: x1, x2: x2, y: arrowY, color: arrowMeta[i].0, label: arrowMeta[i].1)
}

// Bottom Foundation Bus (y = 2236 .. 2306, height = 70)
let busY = nodeY + nodeH + 24
let busH: CGFloat = 70
let busRect = CGRect(x: M + nodePadX, y: busY, width: CW - 2 * nodePadX, height: busH)

// 4 subtle vertical connector ticks from bus up into each stage card
ctx.saveGState()
ctx.setStrokeColor(hex(0x334B6E).cgColor)
ctx.setLineWidth(1.5)
for sx in stageXs {
    let midX = sx + nodeW / 2.0
    ctx.move(to: CGPoint(x: midX, y: busY))
    ctx.addLine(to: CGPoint(x: midX, y: nodeY + nodeH))
}
ctx.strokePath()
ctx.restoreGState()

fillRoundedRect(ctx, busRect, radius: 10, fill: hex(0x111C2E), stroke: hex(0x283C5A), lineWidth: 1.1)

let busItems: [(String, String, NSColor)] = [
    ("packages/knowledge", "人教版初高中课标知识图谱与错因库", C_CYAN_BRIGHT),
    ("packages/contracts", "TypeScript Monorepo 6 子包统一契约", C_EMERALD),
    ("工程质量与性能", "126 项前端自动化测试 · ~272 KB Gzip 首屏", C_AMBER),
    ("跨端与离线兜底", "纯浏览器零安装 · 桌面/平板/手机离线运行", C_INDIGO_BRIGHT)
]
let busColW = busRect.width / 4.0
for (i, item) in busItems.enumerated() {
    let bx = busRect.minX + CGFloat(i) * busColW
    if i > 0 {
        ctx.setFillColor(hex(0x243650).cgColor)
        ctx.fill(CGRect(x: bx, y: busY + 14, width: 1.0, height: busH - 28))
    }
    ctx.setFillColor(item.2.cgColor)
    ctx.fill(CGRect(x: bx + 16, y: busY + 15, width: 3.5, height: 40))
    drawText(item.0, in: CGRect(x: bx + 28, y: busY + 13, width: busColW - 38, height: 18), font: fontMono(11.5, bold: true), color: item.2)
    drawText(item.1, in: CGRect(x: bx + 28, y: busY + 35, width: busColW - 38, height: 22), font: fontSans(11.2, weight: .regular), color: hex(0xCBD5E1))
}

// ============================================================================
// 6. BOTTOM EXHIBITION FOOTER (2348 .. 2551.18 pt)
// ============================================================================
let FOOT_Y: CGFloat = 2348
let FOOT_H: CGFloat = H - FOOT_Y

drawLinearGradient(ctx, rect: CGRect(x: 0, y: FOOT_Y, width: W, height: FOOT_H),
                   colors: [hex(0x070B12), hex(0x101A2B)],
                   start: CGPoint(x: 0, y: FOOT_Y), end: CGPoint(x: W, y: H))
ctx.setFillColor(C_CYAN.cgColor)
ctx.fill(CGRect(x: 0, y: FOOT_Y, width: W, height: 3.5))

// Left CTA Block (38 pt Songti for bold exhibition closing)
drawText("扫码立即在线体验 · 格物实验室", in: CGRect(x: M, y: FOOT_Y + 30, width: 1050, height: 48),
         font: fontSerif(38, bold: true), color: C_INK_LIGHT, kern: 1.8)
drawText("无需下载安装 · 浏览器即开即用 · 支持桌面端、平板与手机访问 · 游客可直接探索全部初高中物理实验",
         in: CGRect(x: M, y: FOOT_Y + 84, width: 1080, height: 24),
         font: fontSans(14.5, weight: .regular), color: hex(0xCBD5E1))

// URL Pill + Metadata (4 balanced pills)
var fx = M
fx += drawPill(ctx, text: QR_URL, x: fx, y: FOOT_Y + 124, font: fontMono(12.5, bold: true),
               textColor: C_CYAN_BRIGHT, bg: hex(0x06B6D4, 0.16), border: hex(0x22D3EE, 0.45), padX: 15, padY: 8) + 12
fx += drawPill(ctx, text: "初中 36 探究 · 高中 24 开放实验", x: fx, y: FOOT_Y + 124, font: fontSans(12, weight: .medium),
               textColor: hex(0xE2E8F0), bg: hex(0x1E293B), border: hex(0x334155), padX: 13, padY: 8) + 12
fx += drawPill(ctx, text: "零安装 · 跨端离线可用", x: fx, y: FOOT_Y + 124, font: fontSans(12, weight: .medium),
               textColor: C_AMBER, bg: hex(0xF59E0B, 0.14), border: hex(0xF59E0B, 0.4), padX: 13, padY: 8) + 12
_ = drawPill(ctx, text: "60×90cm 矢量印刷版", x: fx, y: FOOT_Y + 124, font: fontSans(12, weight: .medium),
             textColor: C_EMERALD, bg: hex(0x10B981, 0.14), border: hex(0x10B981, 0.4), padX: 13, padY: 8)

// Right High-Contrast QR Card
let qrCardSize: CGFloat = 158
let qrCardRect = CGRect(x: W - M - qrCardSize, y: FOOT_Y + (FOOT_H - qrCardSize) / 2.0, width: qrCardSize, height: qrCardSize)
fillRoundedRect(ctx, qrCardRect, radius: 14, fill: .white, stroke: C_CYAN_BRIGHT.withAlphaComponent(0.65), lineWidth: 2.0)
drawQRCode(ctx, url: QR_URL, rect: qrCardRect.insetBy(dx: 12, dy: 12))

// Small label to the left of QR card
drawText("手机扫码直达\n在线虚拟实验台", in: CGRect(x: qrCardRect.minX - 160, y: qrCardRect.midY - 24, width: 144, height: 48),
         font: fontSans(13.5, weight: .semibold), color: hex(0x94A3B8), align: .right, lineSpacing: 5)

// ============================================================================
// FINISH & FLUSH PDF
// ============================================================================
NSGraphicsContext.restoreGraphicsState()
ctx.endPDFPage()
ctx.closePDF()

print("GENERATED_PDF=\(OUT_PDF)")

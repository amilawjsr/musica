import SwiftUI

struct VisualizerCanvasView: View {
    let preset: VisualPreset
    let telemetry: AudioTelemetry
    @Binding var layers: [EditorLayer]
    @Binding var selectedLayerID: UUID?
    let editMode: Bool
    let showSafeZone: Bool
    let trackTitle: String
    let artistName: String

    @State private var phase: Double = 0

    var body: some View {
        TimelineView(.animation) { timeline in
            let t = timeline.date.timeIntervalSinceReferenceDate
            GeometryReader { geo in
                ZStack {
                    // Background Surreal Generative Engine
                    Canvas { ctx, size in
                        drawBackgroundEngine(ctx: &ctx, size: size, time: t)
                        drawEditorLayers(ctx: &ctx, size: size, time: t)
                        if showSafeZone {
                            drawSafeZone(ctx: &ctx, size: size)
                        }
                    }
                    .drawingGroup() // Metal-accelerated rendering

                    // Interactive Touch Drag & Pinch-to-Resize Handles in Edit Mode
                    if editMode {
                        ForEach($layers) { $layer in
                            if layer.visible {
                                let isSelected = selectedLayerID == layer.id
                                RoundedRectangle(cornerRadius: 8)
                                    .stroke(isSelected ? Color.cyan : Color.white.opacity(0.25), style: StrokeStyle(lineWidth: isSelected ? 1.5 : 1, dash: isSelected ? [] : [4, 4]))
                                    .frame(width: 110 * layer.scale, height: 110 * layer.scale)
                                    .contentShape(Rectangle())
                                    .position(x: layer.x * geo.size.width, y: layer.y * geo.size.height)
                                    .onTapGesture { selectedLayerID = layer.id }
                                    .gesture(
                                        DragGesture()
                                            .onChanged { value in
                                                selectedLayerID = layer.id
                                                layer.x = min(0.95, max(0.05, value.location.x / geo.size.width))
                                                layer.y = min(0.95, max(0.05, value.location.y / geo.size.height))
                                            }
                                    )
                                    .simultaneousGesture(
                                        MagnifyGesture()
                                            .onChanged { value in
                                                selectedLayerID = layer.id
                                                layer.scale = min(2.4, max(0.4, value.magnification))
                                            }
                                    )
                            }
                        }
                    }
                }
            }
        }
    }

    private func drawBackgroundEngine(ctx: inout GraphicsContext, size: CGSize, time: Double) {
        let pal = preset.palette
        ctx.fill(Path(CGRect(origin: .zero, size: size)), with: .color(pal.background))

        let cx = size.width * 0.5
        let cy = size.height * 0.5
        let minDim = min(size.width, size.height)
        let bass = telemetry.bass
        let energy = (telemetry.subBass + telemetry.mid + telemetry.high) / 3.0

        switch preset.engine {
        case .nebula:
            for i in 0..<120 {
                let f = Double(i) / 120.0
                let a = time * (0.4 + f * 0.4) + f * .pi * 8
                let r = minDim * (0.06 + f * 0.42) * (1.0 + Double(bass) * 0.25)
                let px = cx + cos(a) * r
                let py = cy + sin(a) * r * 0.82
                let dot = 2.0 + Double(telemetry.spectrum[i % 48]) * 5.0
                let color = i % 3 == 0 ? pal.primary : (i % 3 == 1 ? pal.secondary : pal.accent)
                ctx.fill(Path(ellipseIn: CGRect(x: px - dot/2, y: py - dot/2, width: dot, height: dot)), with: .color(color.opacity(0.75)))
            }
        case .mandala:
            let folds = 12
            for f in 0..<folds {
                let a = (Double(f) / Double(folds)) * .pi * 2 + time * 0.35
                let len = minDim * (0.24 + Double(telemetry.spectrum[f * 3 % 48]) * 0.2)
                var p = Path()
                p.move(to: CGPoint(x: cx, y: cy))
                p.addLine(to: CGPoint(x: cx + cos(a) * len, y: cy + sin(a) * len))
                ctx.stroke(p, with: .color((f % 2 == 0 ? pal.primary : pal.secondary).opacity(0.8)), lineWidth: 2.5)
            }
        case .ferrofluid, .eclipse:
            let r = minDim * (0.18 + Double(telemetry.subBass) * 0.08)
            var ring = Path()
            for i in 0...64 {
                let a = (Double(i) / 64.0) * .pi * 2
                let spike = Double(telemetry.spectrum[i % 48]) * minDim * 0.12
                let rr = r + spike
                let pt = CGPoint(x: cx + cos(a) * rr, y: cy + sin(a) * rr)
                if i == 0 { ring.move(to: pt) } else { ring.addLine(to: pt) }
            }
            ring.closeSubpath()
            ctx.stroke(ring, with: .color(pal.primary), lineWidth: 3)
            if preset.engine == .eclipse {
                ctx.fill(Path(ellipseIn: CGRect(x: cx - r * 0.9, y: cy - r * 0.9, width: r * 1.8, height: r * 1.8)), with: .color(.black))
            }
        case .aurora:
            for layer in 0..<4 {
                var wave = Path()
                let baseY = size.height * (0.3 + Double(layer) * 0.1)
                for xStep in 0...40 {
                    let frac = Double(xStep) / 40.0
                    let x = frac * size.width
                    let y = baseY + sin(frac * 6 + time * 1.2 + Double(layer)) * Double(minDim) * (0.06 + Double(energy) * 0.08)
                    if xStep == 0 { wave.move(to: CGPoint(x: x, y: y)) } else { wave.addLine(to: CGPoint(x: x, y: y)) }
                }
                ctx.stroke(wave, with: .color((layer % 2 == 0 ? pal.primary : pal.secondary).opacity(0.65)), lineWidth: 4)
            }
        case .hyperwarp:
            for i in 0..<14 {
                let depth = (Double(i) / 14.0 + time * 0.45).truncatingRemainder(dividingBy: 1.0)
                let rr = pow(depth, 2.0) * minDim * (0.6 + Double(bass) * 0.2)
                ctx.stroke(Path(ellipseIn: CGRect(x: cx - rr, y: cy - rr, width: rr * 2, height: rr * 2)), with: .color(pal.secondary.opacity(depth)), lineWidth: 2)
            }
        }
    }

    private func drawEditorLayers(ctx: inout GraphicsContext, size: CGSize, time: Double) {
        let pal = preset.palette
        let minDim = min(size.width, size.height)

        for layer in layers where layer.visible {
            let cx = layer.x * size.width
            let cy = layer.y * size.height
            let bandVal = telemetry.value(for: layer.band)
            let dynScale = layer.scale * (layer.reaction == .scale ? (1.0 + bandVal * 0.18) : 1.0)
            let alpha = layer.reaction == .flash ? max(0.3, layer.opacity * Double(0.5 + bandVal * 0.6)) : layer.opacity
            let baseR = minDim * 0.18 * dynScale

            ctx.drawLayer { layerCtx in
                layerCtx.opacity = alpha
                switch layer.kind {
                case .radialRing:
                    for i in 0..<36 {
                        let a = (Double(i) / 36.0) * .pi * 2 + (layer.reaction == .spin ? time : 0)
                        let spike = Double(telemetry.spectrum[i % 48]) * Double(baseR) * 0.65
                        var p = Path()
                        p.move(to: CGPoint(x: cx + cos(a) * baseR, y: cy + sin(a) * baseR))
                        p.addLine(to: CGPoint(x: cx + cos(a) * (baseR + spike), y: cy + sin(a) * (baseR + spike)))
                        layerCtx.stroke(p, with: .color(i % 2 == 0 ? pal.primary : pal.secondary), lineWidth: 3)
                    }
                case .spectrumBars:
                    let count = 24
                    let totalW = minDim * 0.72 * dynScale
                    let barW = totalW / CGFloat(count * 2)
                    let left = cx - totalW / 2
                    for i in 0..<count {
                        let h = max(6, telemetry.spectrum[i * 2 % 48] * minDim * 0.22 * dynScale)
                        let rect = CGRect(x: left + CGFloat(i) * barW * 2, y: cy - h / 2, width: barW, height: h)
                        layerCtx.fill(Path(roundedRect: rect, cornerRadius: barW / 2), with: .color(pal.secondary))
                    }
                case .fluidAura, .shockwave:
                    let rr = baseR * (1.1 + bandVal * 0.25)
                    layerCtx.stroke(Path(ellipseIn: CGRect(x: cx - rr, y: cy - rr, width: rr * 2, height: rr * 2)), with: .color(pal.accent), lineWidth: 3)
                case .vinylDisc:
                    layerCtx.fill(Path(ellipseIn: CGRect(x: cx - baseR, y: cy - baseR, width: baseR * 2, height: baseR * 2)), with: .color(Color(white: 0.08)))
                    layerCtx.stroke(Path(ellipseIn: CGRect(x: cx - baseR, y: cy - baseR, width: baseR * 2, height: baseR * 2)), with: .color(pal.primary), lineWidth: 2.5)
                    let inner = baseR * 0.45
                    layerCtx.fill(Path(ellipseIn: CGRect(x: cx - inner, y: cy - inner, width: inner * 2, height: inner * 2)), with: .color(pal.secondary))
                case .titleCard:
                    let titleText = Text(trackTitle).font(.system(size: 18 * dynScale, weight: .bold)).foregroundStyle(.white)
                    let artistText = Text(artistName.uppercased()).font(.system(size: 11 * dynScale, weight: .medium)).foregroundStyle(pal.secondary)
                    layerCtx.draw(titleText, at: CGPoint(x: cx, y: cy - 10))
                    layerCtx.draw(artistText, at: CGPoint(x: cx, y: cy + 12))
                }
            }
        }
    }

    private func drawSafeZone(ctx: inout GraphicsContext, size: CGSize) {
        let topH = size.height * 0.11
        let botH = size.height * 0.21
        let rightW = size.width * 0.16
        let tint = Color.pink.opacity(0.18)
        ctx.fill(Path(CGRect(x: 0, y: 0, width: size.width, height: topH)), with: .color(tint))
        ctx.fill(Path(CGRect(x: 0, y: size.height - botH, width: size.width, height: botH)), with: .color(tint))
        ctx.fill(Path(CGRect(x: size.width - rightW, y: size.height * 0.42, width: rightW, height: size.height - botH - size.height * 0.42)), with: .color(tint))
    }
}

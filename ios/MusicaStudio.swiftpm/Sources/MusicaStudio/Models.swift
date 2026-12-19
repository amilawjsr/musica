import SwiftUI

enum VisualEngineType: String, CaseIterable, Identifiable {
    case nebula = "Cosmic Nebula"
    case mandala = "Sacred Mandala"
    case ferrofluid = "Liquid Ferrofluid"
    case aurora = "Ethereal Aurora"
    case eclipse = "Solar Eclipse"
    case hyperwarp = "Hyperwarp Tunnel"

    var id: String { rawValue }
    var icon: String {
        switch self {
        case .nebula: return "sparkles"
        case .mandala: return "sun.max.fill"
        case .ferrofluid: return "drop.fill"
        case .aurora: return "wind"
        case .eclipse: return "circle.lefthalf.filled"
        case .hyperwarp: return "rays"
        }
    }
}

struct SurrealPalette: Identifiable, Hashable {
    let id: String
    let name: String
    let primary: Color
    let secondary: Color
    let accent: Color
    let background: Color

    static let all: [SurrealPalette] = [
        .init(id: "nebula", name: "Nebula Dream", primary: Color(red: 0.55, green: 0.36, blue: 0.96), secondary: Color(red: 0.02, green: 0.71, blue: 0.83), accent: Color(red: 0.93, green: 0.28, blue: 0.6), background: Color(red: 0.03, green: 0.02, blue: 0.06)),
        .init(id: "abyss", name: "Cyber Abyss", primary: Color(red: 0.0, green: 0.96, blue: 0.83), secondary: Color(red: 1.0, green: 0.16, blue: 0.52), accent: Color(red: 0.23, green: 0.51, blue: 0.96), background: Color(red: 0.01, green: 0.03, blue: 0.07)),
        .init(id: "solar", name: "Solar Gold", primary: Color(red: 1.0, green: 0.42, blue: 0.0), secondary: Color(red: 1.0, green: 0.12, blue: 0.34), accent: Color(red: 1.0, green: 0.82, blue: 0.4), background: Color(red: 0.05, green: 0.02, blue: 0.02)),
        .init(id: "aurora", name: "Emerald Aurora", primary: Color(red: 0.06, green: 0.73, blue: 0.51), secondary: Color(red: 0.13, green: 0.83, blue: 0.93), accent: Color(red: 0.75, green: 0.52, blue: 0.99), background: Color(red: 0.01, green: 0.04, blue: 0.05)),
        .init(id: "vapor", name: "Synth Vapor", primary: Color(red: 1.0, green: 0.3, blue: 0.72), secondary: Color(red: 0.0, green: 0.9, blue: 1.0), accent: Color(red: 0.99, green: 0.89, blue: 0.25), background: Color(red: 0.05, green: 0.02, blue: 0.09)),
        .init(id: "noir", name: "Liquid Silver", primary: .white, secondary: Color(white: 0.75), accent: Color(white: 0.55), background: Color(white: 0.03))
    ]
}

struct VisualPreset: Identifiable, Hashable {
    let id: String
    let name: String
    let category: String
    let engine: VisualEngineType
    let palette: SurrealPalette

    static let catalog: [VisualPreset] = {
        var list: [VisualPreset] = []
        for engine in VisualEngineType.allCases {
            for pal in SurrealPalette.all {
                list.append(VisualPreset(
                    id: "\(engine.rawValue)-\(pal.id)",
                    name: "\(pal.name.components(separatedBy: " ").first ?? "") \(engine.rawValue)",
                    category: engine.rawValue,
                    engine: engine,
                    palette: pal
                ))
            }
        }
        return list
    }()
}

enum AudioBandSource: String, CaseIterable, Identifiable {
    case subBass = "Kick / Sub"
    case bass = "Bass / Groove"
    case mid = "Vocals / Mid"
    case high = "Hi-Hat / Air"
    case beat = "Beat Onset"
    var id: String { rawValue }
}

enum VisualReactionTarget: String, CaseIterable, Identifiable {
    case scale = "Scale Pulse"
    case spin = "Rotation Spin"
    case flash = "Opacity Flash"
    var id: String { rawValue }
}

enum EditorComponentKind: String, CaseIterable, Identifiable {
    case radialRing = "Radial Ring"
    case spectrumBars = "Spectrum Bars"
    case fluidAura = "Fluid Aura"
    case vinylDisc = "Album Vinyl"
    case shockwave = "Beat Pulse"
    case titleCard = "Track Title"

    var id: String { rawValue }
    var icon: String {
        switch self {
        case .radialRing: return "circle.dashed"
        case .spectrumBars: return "chart.bar.fill"
        case .fluidAura: return "waveform.circle"
        case .vinylDisc: return "opticaldisc.fill"
        case .shockwave: return "dot.radiowaves.left.and.right"
        case .titleCard: return "textformat"
        }
    }
}

struct EditorLayer: Identifiable {
    let id = UUID()
    var kind: EditorComponentKind
    var x: CGFloat = 0.5      // Normalized 0..1
    var y: CGFloat = 0.5      // Normalized 0..1
    var scale: CGFloat = 1.0  // Pinch-to-resize scale
    var opacity: Double = 0.95
    var band: AudioBandSource = .bass
    var reaction: VisualReactionTarget = .scale
    var text: String = "MUSICA"
    var visible: Bool = true
}

enum SocialFormFactor: String, CaseIterable, Identifiable {
    case tiktok = "TikTok / Reels (9:16)"
    case youtube = "YouTube (16:9)"
    case square = "Instagram (1:1)"
    case portrait = "Feed Portrait (4:5)"

    var id: String { rawValue }
    var aspectRatio: CGFloat {
        switch self {
        case .tiktok: return 9.0 / 16.0
        case .youtube: return 16.0 / 9.0
        case .square: return 1.0
        case .portrait: return 4.0 / 5.0
        }
    }
    var exportSize: CGSize {
        switch self {
        case .tiktok: return CGSize(width: 1080, height: 1920)
        case .youtube: return CGSize(width: 1920, height: 1080)
        case .square: return CGSize(width: 1080, height: 1080)
        case .portrait: return CGSize(width: 1080, height: 1350)
        }
    }
}

struct AudioTelemetry {
    var subBass: CGFloat = 0.2
    var bass: CGFloat = 0.25
    var mid: CGFloat = 0.2
    var high: CGFloat = 0.15
    var beat: CGFloat = 0.0
    var spectrum: [CGFloat] = Array(repeating: 0.15, count: 48)

    func value(for band: AudioBandSource) -> CGFloat {
        switch band {
        case .subBass: return subBass
        case .bass: return bass
        case .mid: return mid
        case .high: return high
        case .beat: return beat
        }
    }
}

import SwiftUI
import UniformTypeIdentifiers

struct ContentView: View {
    @State private var audio = MusicaAudioEngine()
    @State private var selectedPreset: VisualPreset = VisualPreset.catalog[0]
    @State private var formFactor: SocialFormFactor = .tiktok
    @State private var layers: [EditorLayer] = [
        EditorLayer(kind: .radialRing, x: 0.5, y: 0.44, scale: 1.0, band: .bass, reaction: .scale),
        EditorLayer(kind: .titleCard, x: 0.5, y: 0.78, scale: 1.0, band: .mid, reaction: .scale)
    ]
    @State private var selectedLayerID: UUID?
    @State private var activeTab: Int = 0
    @State private var showFileImporter = false
    @State private var showSafeZone = false
    @State private var searchText = ""

    // Export state
    @State private var exportContainer: IOSVideoExporter.ExportContainer = .mp4H264
    @State private var exportDuration: Double = 15
    @State private var isExporting = false
    @State private var exportProgress: Double = 0
    @State private var exportedFileURL: URL?

    var filteredPresets: [VisualPreset] {
        guard !searchText.isEmpty else { return VisualPreset.catalog }
        return VisualPreset.catalog.filter {
            $0.name.localizedCaseInsensitiveContains(searchText) ||
            $0.category.localizedCaseInsensitiveContains(searchText)
        }
    }

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                // Live Native Aspect-Ratio Stage
                stageView
                    .padding(.horizontal, 14)
                    .padding(.top, 6)

                // Compact Audio Transport
                transportBar
                    .padding(.horizontal, 14)
                    .padding(.vertical, 8)

                // Native iOS TabView Controls
                TabView(selection: $activeTab) {
                    visualsTab
                        .tabItem { Label("Visuals", systemImage: "sparkles") }
                        .tag(0)

                    editorTab
                        .tabItem { Label("Editor", systemImage: "slider.horizontal.3") }
                        .tag(1)

                    exportTab
                        .tabItem { Label("Export", systemImage: "square.and.arrow.up") }
                        .tag(2)
                }
                .tint(.purple)
            }
            .background(Color(red: 0.035, green: 0.035, blue: 0.043).ignoresSafeArea())
            .navigationTitle("MUSICA")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button { showFileImporter = true } label: {
                        Label("Upload", systemImage: "music.note.list")
                    }
                }
                ToolbarItem(placement: .topBarTrailing) {
                    Button { showSafeZone.toggle() } label: {
                        Image(systemName: showSafeZone ? "rectangle.dashed.badge.record" : "rectangle.dashed")
                            .foregroundStyle(showSafeZone ? .pink : .secondary)
                    }
                }
            }
            .fileImporter(
                isPresented: $showFileImporter,
                allowedContentTypes: [.audio, .mp3, .wav, .mpeg4Audio]
            ) { result in
                if case .success(let url) = result {
                    try? audio.loadAudio(url: url)
                }
            }
        }
    }

    private var stageView: some View {
        ZStack(alignment: .top) {
            VisualizerCanvasView(
                preset: selectedPreset,
                telemetry: audio.telemetry,
                layers: $layers,
                selectedLayerID: $selectedLayerID,
                editMode: activeTab == 1,
                showSafeZone: showSafeZone,
                trackTitle: audio.trackTitle,
                artistName: audio.artistName
            )
            .aspectRatio(formFactor.aspectRatio, contentMode: .fit)
            .frame(maxHeight: 300)
            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .stroke(Color.white.opacity(0.14), lineWidth: 1)
            )

            Text("\(selectedPreset.name) · \(formFactor.rawValue)")
                .font(.caption2.weight(.semibold))
                .padding(.horizontal, 10)
                .padding(.vertical, 4)
                .background(.ultraThinMaterial, in: Capsule())
                .padding(.top, 8)
        }
    }

    private var transportBar: some View {
        HStack(spacing: 12) {
            Button { audio.togglePlay() } label: {
                Image(systemName: audio.isPlaying ? "pause.fill" : "play.fill")
                    .font(.system(size: 16, weight: .bold))
                    .frame(width: 36, height: 36)
                    .background(Color.purple, in: Circle())
                    .foregroundStyle(.white)
            }

            VStack(alignment: .leading, spacing: 2) {
                Text(audio.trackTitle)
                    .font(.subheadline.weight(.semibold))
                    .lineLimit(1)
                Text(audio.artistName)
                    .font(.caption2)
                    .foregroundStyle(.secondary)
            }
            Spacer()
            Button { showFileImporter = true } label: {
                Text("Song")
                    .font(.caption.weight(.semibold))
                    .padding(.horizontal, 10)
                    .padding(.vertical, 6)
                    .background(Color.white.opacity(0.08), in: Capsule())
            }
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 8)
        .background(Color.white.opacity(0.05), in: RoundedRectangle(cornerRadius: 12))
    }

    private var visualsTab: some View {
        VStack(spacing: 8) {
            TextField("Search visualizations…", text: $searchText)
                .textFieldStyle(.roundedBorder)
                .padding(.horizontal, 14)

            ScrollView {
                LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 8) {
                    ForEach(filteredPresets) { preset in
                        Button {
                            selectedPreset = preset
                        } label: {
                            VStack(alignment: .leading, spacing: 6) {
                                LinearGradient(
                                    colors: [preset.palette.primary, preset.palette.secondary, preset.palette.accent],
                                    startPoint: .leading,
                                    endPoint: .trailing
                                )
                                .frame(height: 4)
                                .clipShape(Capsule())

                                Text(preset.name)
                                    .font(.caption.weight(.semibold))
                                    .foregroundStyle(.white)
                                    .lineLimit(1)
                                Text(preset.engine.rawValue)
                                    .font(.caption2)
                                    .foregroundStyle(.secondary)
                            }
                            .padding(10)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .background(Color.white.opacity(selectedPreset == preset ? 0.14 : 0.05), in: RoundedRectangle(cornerRadius: 10))
                            .overlay(
                                RoundedRectangle(cornerRadius: 10)
                                    .stroke(selectedPreset == preset ? Color.purple : Color.white.opacity(0.08), lineWidth: 1)
                            )
                        }
                    }
                }
                .padding(.horizontal, 14)
            }
        }
    }

    private var editorTab: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                Text("Tap a component to add — drag & pinch directly on the canvas above.")
                    .font(.caption)
                    .foregroundStyle(.secondary)

                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        ForEach(EditorComponentKind.allCases) { kind in
                            Button {
                                let layer = EditorLayer(kind: kind)
                                layers.append(layer)
                                selectedLayerID = layer.id
                            } label: {
                                Label(kind.rawValue, systemImage: kind.icon)
                                    .font(.caption.weight(.semibold))
                                    .padding(.horizontal, 10)
                                    .padding(.vertical, 8)
                                    .background(Color.white.opacity(0.08), in: RoundedRectangle(cornerRadius: 8))
                            }
                        }
                    }
                }

                if let idx = layers.firstIndex(where: { $0.id == selectedLayerID }) {
                    VStack(alignment: .leading, spacing: 8) {
                        HStack {
                            Text("Audio Mapping: \(layers[idx].kind.rawValue)")
                                .font(.caption.weight(.bold))
                                .foregroundStyle(.cyan)
                            Spacer()
                            Button("Delete", role: .destructive) {
                                layers.remove(at: idx)
                                selectedLayerID = layers.first?.id
                            }
                            .font(.caption)
                        }

                        Picker("Music Stem", selection: $layers[idx].band) {
                            ForEach(AudioBandSource.allCases) { b in Text(b.rawValue).tag(b) }
                        }
                        .pickerStyle(.segmented)

                        Picker("Visual Reaction", selection: $layers[idx].reaction) {
                            ForEach(VisualReactionTarget.allCases) { r in Text(r.rawValue).tag(r) }
                        }
                        .pickerStyle(.segmented)
                    }
                    .padding(10)
                    .background(Color.white.opacity(0.05), in: RoundedRectangle(cornerRadius: 10))
                }
            }
            .padding(.horizontal, 14)
        }
    }

    private var exportTab: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                Picker("Platform Format", selection: $formFactor) {
                    ForEach(SocialFormFactor.allCases) { fmt in Text(fmt.rawValue).tag(fmt) }
                }
                .pickerStyle(.menu)

                Picker("Video Codec", selection: $exportContainer) {
                    ForEach(IOSVideoExporter.ExportContainer.allCases) { c in Text(c.rawValue).tag(c) }
                }
                .pickerStyle(.menu)

                HStack {
                    Text("Clip Length: \(Int(exportDuration))s")
                        .font(.caption)
                    Slider(value: $exportDuration, in: 5...60, step: 5)
                }

                Button {
                    Task {
                        isExporting = true
                        exportProgress = 0
                        exportedFileURL = try? await IOSVideoExporter.exportClip(
                            preset: selectedPreset,
                            formFactor: formFactor,
                            container: exportContainer,
                            durationSeconds: exportDuration,
                            audioURL: audio.loadedFileURL
                        ) { p in exportProgress = p }
                        isExporting = false
                    }
                } label: {
                    HStack {
                        Image(systemName: "bolt.fill")
                        Text(isExporting ? "Rendering \(Int(exportProgress * 100))%…" : "Instant Export Video")
                    }
                    .font(.subheadline.weight(.semibold))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 12)
                    .background(Color.purple, in: RoundedRectangle(cornerRadius: 10))
                    .foregroundStyle(.white)
                }
                .disabled(isExporting)

                if let url = exportedFileURL {
                    ShareLink(item: url) {
                        Label("Share to TikTok / Reels / Shorts / Photos", systemImage: "square.and.arrow.up")
                            .font(.subheadline.weight(.semibold))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 10)
                            .background(Color.cyan.opacity(0.2), in: RoundedRectangle(cornerRadius: 10))
                    }
                }
            }
            .padding(.horizontal, 14)
        }
    }
}

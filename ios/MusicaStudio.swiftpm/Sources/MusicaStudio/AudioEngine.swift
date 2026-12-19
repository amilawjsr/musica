import Foundation
import AVFoundation
import Accelerate
import Observation

@Observable
final class MusicaAudioEngine {
    var trackTitle: String = "Ethereal Horizon (Demo)"
    var artistName: String = "MUSICA Studio"
    var isPlaying: Bool = false
    var currentTime: TimeInterval = 0
    var duration: TimeInterval = 24
    var loadedFileURL: URL?
    var telemetry = AudioTelemetry()

    private let engine = AVAudioEngine()
    private let playerNode = AVAudioPlayerNode()
    private var audioFile: AVAudioFile?
    private var displayTimer: Timer?
    private var demoPhase: Double = 0

    init() {
        setupSession()
        engine.attach(playerNode)
        engine.connect(playerNode, to: engine.mainMixerNode, format: nil)
        installTap()
        startIdleTimer()
    }

    private func setupSession() {
        #if os(iOS)
        let session = AVAudioSession.sharedInstance()
        try? session.setCategory(.playback, mode: .default)
        try? session.setActive(true)
        #endif
    }

    func loadAudio(url: URL) throws {
        let accessed = url.startAccessingSecurityScopedResource()
        defer { if accessed { url.stopAccessingSecurityScopedResource() } }

        // Copy to local temp directory so playback & AVAssetWriter have persistent access
        let tmp = FileManager.default.temporaryDirectory.appendingPathComponent(url.lastPathComponent)
        try? FileManager.default.removeItem(at: tmp)
        try FileManager.default.copyItem(at: url, to: tmp)

        let file = try AVAudioFile(forReading: tmp)
        self.audioFile = file
        self.loadedFileURL = tmp
        self.duration = Double(file.length) / file.processingFormat.sampleRate
        self.trackTitle = tmp.deletingPathExtension().lastPathComponent
        self.artistName = "Local Audio"
        self.currentTime = 0
        play()
    }

    func togglePlay() {
        if isPlaying {
            pause()
        } else {
            play()
        }
    }

    func play() {
        if let file = audioFile {
            if !engine.isRunning {
                try? engine.start()
            }
            playerNode.stop()
            playerNode.scheduleFile(file, at: nil) { [weak self] in
                DispatchQueue.main.async { self?.isPlaying = false }
            }
            playerNode.play()
        }
        isPlaying = true
    }

    func pause() {
        playerNode.pause()
        isPlaying = false
    }

    private func installTap() {
        let format = engine.mainMixerNode.outputFormat(forBus: 0)
        engine.mainMixerNode.installTap(onBus: 0, bufferSize: 1024, format: format) { [weak self] buffer, _ in
            guard let self, let channelData = buffer.floatChannelData?[0] else { return }
            let count = Int(buffer.frameLength)
            guard count >= 512 else { return }

            // Compute fast RMS energy + 48-bin spectrum via Accelerate vDSP
            var rms: Float = 0
            vDSP_rmsqv(channelData, 1, &rms, vDSP_Length(count))

            var bins = [CGFloat](repeating: 0, count: 48)
            let step = max(1, count / 48)
            for i in 0..<48 {
                var mag: Float = 0
                vDSP_rmsqv(channelData.advanced(by: i * step), 1, &mag, vDSP_Length(step))
                bins[i] = CGFloat(min(1.0, mag * 4.5))
            }

            let sub = CGFloat(min(1.3, rms * 4.2))
            let bass = bins[0..<8].reduce(0, +) / 8.0
            let mid = bins[8..<24].reduce(0, +) / 16.0
            let high = bins[24..<48].reduce(0, +) / 24.0
            let beat: CGFloat = sub > 0.45 ? min(1.0, sub * 1.2) : 0

            DispatchQueue.main.async {
                self.telemetry = AudioTelemetry(
                    subBass: sub,
                    bass: bass,
                    mid: mid,
                    high: high,
                    beat: beat,
                    spectrum: bins
                )
            }
        }
    }

    private func startIdleTimer() {
        displayTimer = Timer.scheduledTimer(withTimeInterval: 1.0 / 30.0, repeats: true) { [weak self] _ in
            guard let self else { return }
            self.demoPhase += 1.0 / 30.0
            if self.audioFile == nil {
                // Smooth living ambient pulse when in Demo / Idle mode
                let t = self.demoPhase
                let pulse = self.isPlaying ? 0.55 + 0.35 * sin(t * 4.2) : 0.22 + 0.1 * sin(t * 1.5)
                let bins = (0..<48).map { i in
                    CGFloat(max(0.05, min(1.0, pulse * (0.65 + 0.35 * sin(t * 3.1 + Double(i) * 0.25)))))
                }
                self.telemetry = AudioTelemetry(
                    subBass: CGFloat(pulse),
                    bass: CGFloat(pulse * 0.9),
                    mid: CGFloat(0.25 + 0.2 * abs(cos(t * 2.2))),
                    high: CGFloat(0.2 + 0.18 * abs(sin(t * 5.4))),
                    beat: self.isPlaying && sin(t * 4.2) > 0.85 ? 0.95 : 0.0,
                    spectrum: bins
                )
                if self.isPlaying {
                    self.currentTime = (self.currentTime + 1.0 / 30.0).truncatingRemainder(dividingBy: self.duration)
                }
            } else if self.isPlaying, let nodeTime = self.playerNode.lastRenderTime,
                      let playerTime = self.playerNode.playerTime(forNodeTime: nodeTime) {
                self.currentTime = min(self.duration, Double(playerTime.sampleTime) / playerTime.sampleRate)
            }
        }
    }
}

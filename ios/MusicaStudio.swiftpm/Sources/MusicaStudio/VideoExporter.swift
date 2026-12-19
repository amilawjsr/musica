import Foundation
import AVFoundation
import CoreGraphics
import SwiftUI

/// Native iOS Offline Video Exporter using AVAssetWriter (H.264 / HEVC MP4 & MOV)
/// Renders frames faster than real-time and muxes the source audio track cleanly.
final class IOSVideoExporter {
    enum ExportContainer: String, CaseIterable, Identifiable {
        case mp4H264 = "MP4 (H.264 — TikTok / Reels)"
        case mp4HEVC = "MP4 (HEVC / H.265 — 4K HDR)"
        case mov = "MOV (QuickTime / CapCut)"

        var id: String { rawValue }
        var fileType: AVFileType { self == .mov ? .mov : .mp4 }
        var ext: String { self == .mov ? "mov" : "mp4" }
        var codec: AVVideoCodecType { self == .mp4HEVC ? .hevc : .h264 }
    }

    static func exportClip(
        preset: VisualPreset,
        formFactor: SocialFormFactor,
        container: ExportContainer,
        durationSeconds: Double = 10.0,
        fps: Int32 = 30,
        audioURL: URL?,
        onProgress: @escaping (Double) -> Void
    ) async throws -> URL {
        let size = formFactor.exportSize
        let width = Int(size.width)
        let height = Int(size.height)

        let videoOnlyURL = FileManager.default.temporaryDirectory
            .appendingPathComponent("musica-video-\(UUID().uuidString).\(container.ext)")
        try? FileManager.default.removeItem(at: videoOnlyURL)

        let writer = try AVAssetWriter(outputURL: videoOnlyURL, fileType: container.fileType)
        let videoSettings: [String: Any] = [
            AVVideoCodecKey: container.codec,
            AVVideoWidthKey: width,
            AVVideoHeightKey: height,
            AVVideoCompressionPropertiesKey: [
                AVVideoAverageBitRateKey: 8_000_000
            ]
        ]
        let input = AVAssetWriterInput(mediaType: .video, outputSettings: videoSettings)
        input.expectsMediaDataInRealTime = false

        let adaptor = AVAssetWriterInputPixelBufferAdaptor(
            assetWriterInput: input,
            sourcePixelBufferAttributes: [
                kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32ARGB,
                kCVPixelBufferWidthKey as String: width,
                kCVPixelBufferHeightKey as String: height
            ]
        )

        writer.add(input)
        writer.startWriting()
        writer.startSession(atSourceTime: .zero)

        let totalFrames = max(1, Int(durationSeconds * Double(fps)))
        for frameIndex in 0..<totalFrames {
            while !input.isReadyForMoreMediaData {
                try await Task.sleep(nanoseconds: 2_000_000)
            }
            if let buffer = makePixelBuffer(width: width, height: height, frame: frameIndex, fps: Double(fps), preset: preset) {
                let pts = CMTime(value: CMTimeValue(frameIndex), timescale: fps)
                adaptor.append(buffer, withPresentationTime: pts)
            }
            if frameIndex % 5 == 0 {
                await MainActor.run { onProgress(Double(frameIndex) / Double(totalFrames) * 0.9) }
            }
        }

        input.markAsFinished()
        await writer.finishWriting()

        // If an audio file was loaded, mux it with AVMutableComposition!
        guard let audioURL else {
            await MainActor.run { onProgress(1.0) }
            return videoOnlyURL
        }

        let finalURL = FileManager.default.temporaryDirectory
            .appendingPathComponent("MUSICA-\(Int(Date().timeIntervalSince1970)).\(container.ext)")
        try? FileManager.default.removeItem(at: finalURL)

        let comp = AVMutableComposition()
        let videoAsset = AVURLAsset(url: videoOnlyURL)
        let audioAsset = AVURLAsset(url: audioURL)
        let clipDuration = try await videoAsset.load(.duration)

        if let vTrack = try await videoAsset.loadTracks(withMediaType: .video).first,
           let compV = comp.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid) {
            try compV.insertTimeRange(CMTimeRange(start: .zero, duration: clipDuration), of: vTrack, at: .zero)
        }
        if let aTrack = try await audioAsset.loadTracks(withMediaType: .audio).first,
           let compA = comp.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid) {
            let aDur = try await audioAsset.load(.duration)
            let rangeDur = CMTimeMinimum(clipDuration, aDur)
            try compA.insertTimeRange(CMTimeRange(start: .zero, duration: rangeDur), of: aTrack, at: .zero)
        }

        guard let exportSession = AVAssetExportSession(asset: comp, presetName: AVAssetExportPresetHighestQuality) else {
            return videoOnlyURL
        }
        exportSession.outputURL = finalURL
        exportSession.outputFileType = container.fileType
        await exportSession.export()

        await MainActor.run { onProgress(1.0) }
        return exportSession.status == .completed ? finalURL : videoOnlyURL
    }

    private static func makePixelBuffer(width: Int, height: Int, frame: Int, fps: Double, preset: VisualPreset) -> CVPixelBuffer? {
        var pixelBuffer: CVPixelBuffer?
        let attrs = [kCVPixelBufferCGImageCompatibilityKey: true, kCVPixelBufferCGBitmapContextCompatibilityKey: true] as CFDictionary
        CVPixelBufferCreate(kCFAllocatorDefault, width, height, kCVPixelFormatType_32ARGB, attrs, &pixelBuffer)
        guard let pb = pixelBuffer else { return nil }

        CVPixelBufferLockBaseAddress(pb, [])
        defer { CVPixelBufferUnlockBaseAddress(pb, []) }

        guard let ctx = CGContext(
            data: CVPixelBufferGetBaseAddress(pb),
            width: width,
            height: height,
            bitsPerComponent: 8,
            bytesPerRow: CVPixelBufferGetBytesPerRow(pb),
            space: CGColorSpaceCreateDeviceRGB(),
            bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue
        ) else { return nil }

        // Matte obsidian background + surreal animated rings
        ctx.setFillColor(red: 0.035, green: 0.035, blue: 0.045, alpha: 1.0)
        ctx.fill(CGRect(x: 0, y: 0, width: width, height: height))

        let t = Double(frame) / fps
        let cx = CGFloat(width) * 0.5
        let cy = CGFloat(height) * 0.5
        let minDim = CGFloat(min(width, height))
        let pulse = 1.0 + 0.16 * sin(t * 4.2)

        for i in 0..<48 {
            let a = (Double(i) / 48.0) * .pi * 2 + t * 0.6
            let r1 = minDim * 0.18 * pulse
            let r2 = r1 + minDim * (0.08 + 0.07 * abs(sin(t * 3.1 + Double(i) * 0.3)))
            ctx.setStrokeColor(red: i % 2 == 0 ? 0.55 : 0.13, green: i % 2 == 0 ? 0.36 : 0.83, blue: 0.96, alpha: 0.9)
            ctx.setLineWidth(4)
            ctx.move(to: CGPoint(x: cx + cos(a) * r1, y: cy + sin(a) * r1))
            ctx.addLine(to: CGPoint(x: cx + cos(a) * r2, y: cy + sin(a) * r2))
            ctx.strokePath()
        }
        return pb
    }
}

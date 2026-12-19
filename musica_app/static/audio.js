/**
 * MUSICA Audio Engine
 * Web Audio API multi-band analyzer, adaptive beat detector,
 * audio stream routing for lossless video capture, and built-in surreal demo track generator.
 */

export class AudioEngine {
  constructor() {
    this.audioEl = new Audio();
    this.audioEl.crossOrigin = 'anonymous';
    this.audioEl.preload = 'auto';

    this.ctx = null;
    this.sourceNode = null;
    this.analyser = null;
    this.masterGain = null;
    this.speakerGain = null;
    this.streamDest = null;

    this.freqData = null;
    this.timeData = null;

    this.objectUrl = null;
    this.currentFile = null;
    this.trackName = '';
    this.artistName = '';
    this.hasTrack = false;

    // Beat detection state
    this.energyHistory = new Float32Array(45);
    this.historyIdx = 0;
    this.beatPulse = 0;
    this.lastBeatTime = 0;
    this.beatCount = 0;

    // Smoothed bands
    this.smooth = {
      subBass: 0,
      bass: 0,
      mid: 0,
      high: 0,
      energy: 0,
      centroid: 0.5,
    };
  }

  _ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.sourceNode = this.ctx.createMediaElementSource(this.audioEl);
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 1.0;

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.78;

    this.speakerGain = this.ctx.createGain();
    this.speakerGain.gain.value = 1.0;

    this.streamDest = this.ctx.createMediaStreamDestination();

    // Graph: source -> masterGain -> analyser -> speakerGain -> destination
    //                           \-> streamDest (always receives full audio for video export)
    this.sourceNode.connect(this.masterGain);
    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.speakerGain);
    this.speakerGain.connect(this.ctx.destination);
    this.masterGain.connect(this.streamDest);

    this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
    this.timeData = new Uint8Array(this.analyser.fftSize);
  }

  async loadFile(file) {
    this._ensureContext();
    this.currentFile = file;
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
    }
    this.objectUrl = URL.createObjectURL(file);
    this.audioEl.src = this.objectUrl;
    this.audioEl.load();

    const baseName = file.name.replace(/\.[^/.]+$/, '');
    const parts = baseName.split(/\s*[-–—]\s*/);
    if (parts.length >= 2) {
      this.artistName = parts[0].trim();
      this.trackName = parts.slice(1).join(' - ').trim();
    } else {
      this.trackName = baseName;
      this.artistName = 'Local Audio';
    }

    await new Promise((resolve, reject) => {
      const onLoaded = () => {
        cleanup();
        resolve();
      };
      const onErr = (e) => {
        cleanup();
        reject(new Error('Could not decode audio file. Please try MP3, WAV, M4A, OGG, or FLAC.'));
      };
      const cleanup = () => {
        this.audioEl.removeEventListener('loadedmetadata', onLoaded);
        this.audioEl.removeEventListener('error', onErr);
      };
      this.audioEl.addEventListener('loadedmetadata', onLoaded);
      this.audioEl.addEventListener('error', onErr);
    });

    this.hasTrack = true;
    return {
      duration: this.audioEl.duration,
      trackName: this.trackName,
      artistName: this.artistName,
    };
  }

  /**
   * Synthesizes a lush 24-second surreal electronic/ambient demo track into a real WAV Blob
   * so users can immediately test playback, all visualizers, and full video export.
   */
  async loadDemoTrack() {
    this._ensureContext();
    const sampleRate = 44100;
    const duration = 24; // seconds
    const totalSamples = sampleRate * duration;
    const left = new Float32Array(totalSamples);
    const right = new Float32Array(totalSamples);

    const bpm = 110;
    const beatDur = 60 / bpm;

    // Dreamy minor-9th chord progression (Hz)
    const chords = [
      [130.81, 155.56, 196.0, 233.08, 293.66], // Cm9
      [103.83, 155.56, 196.0, 246.94, 311.13], // Abmaj9
      [116.54, 174.61, 207.65, 261.63, 349.23], // Bb6/9
      [98.0, 146.83, 196.0, 233.08, 293.66],   // Gm9
    ];
    const arpNotes = [523.25, 622.25, 783.99, 932.33, 1174.66, 932.33, 783.99, 622.25];

    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const barTime = (t / (beatDur * 4)) % 4;
      const chordIdx = Math.floor(barTime) % chords.length;
      const chord = chords[chordIdx];

      // 1. Lush detuned pad
      let padL = 0;
      let padR = 0;
      const swell = 0.65 + 0.35 * Math.sin(t * 0.55);
      for (let n = 0; n < chord.length; n++) {
        const f = chord[n];
        padL += Math.sin(2 * Math.PI * f * t) * 0.055;
        padR += Math.sin(2 * Math.PI * (f * 1.003) * t + n) * 0.055;
      }
      padL *= swell;
      padR *= swell;

      // 2. Deep sub-bass pulse
      const bassFreq = chord[0] * 0.5;
      const beatPhase = (t % beatDur) / beatDur;
      const sidechain = Math.min(1, beatPhase * 3.5);
      const sub = Math.sin(2 * Math.PI * bassFreq * t) * 0.28 * sidechain;

      // 3. Punchy kick on every beat
      let kick = 0;
      if (beatPhase < 0.35) {
        const kEnv = Math.exp(-beatPhase * 16);
        const kFreq = 44 + 115 * Math.exp(-beatPhase * 34);
        kick = Math.sin(2 * Math.PI * kFreq * (beatPhase * beatDur)) * kEnv * 0.52;
      }

      // 4. Shimmering stereo arpeggio (16th notes)
      const stepDur = beatDur / 4;
      const stepIdx = Math.floor(t / stepDur);
      const stepPhase = (t % stepDur) / stepDur;
      const arpFreq = arpNotes[(stepIdx + chordIdx * 2) % arpNotes.length];
      const arpEnv = Math.exp(-stepPhase * 8.5);
      const arpSig =
        (Math.sin(2 * Math.PI * arpFreq * t) + 0.3 * Math.sin(4 * Math.PI * arpFreq * t)) *
        arpEnv *
        0.095;
      const pan = 0.5 + 0.45 * Math.sin(stepIdx * 0.9);
      const arpL = arpSig * (1 - pan);
      const arpR = arpSig * pan;

      // 5. Crisp off-beat hi-hat sparkle
      const halfPhase = ((t + beatDur * 0.5) % beatDur) / beatDur;
      let hat = 0;
      if (halfPhase < 0.12) {
        const hEnv = Math.exp(-halfPhase * 42);
        const noise = Math.sin(i * 12.9898) * 43758.5453;
        const white = (noise - Math.floor(noise)) * 2 - 1;
        hat = white * hEnv * 0.075;
      }

      // Fade in/out edges cleanly
      let edge = 1;
      if (t < 0.6) edge = t / 0.6;
      else if (t > duration - 1.2) edge = Math.max(0, (duration - t) / 1.2);

      left[i] = Math.tanh((padL + sub + kick + arpL + hat) * edge * 1.15);
      right[i] = Math.tanh((padR + sub + kick + arpR + hat) * edge * 1.15);
    }

    const wavBlob = this._encodeWav(left, right, sampleRate);
    const demoFile = new File([wavBlob], 'MUSICA Studio - Ethereal Horizon (Demo).wav', {
      type: 'audio/wav',
    });
    return this.loadFile(demoFile);
  }

  _encodeWav(left, right, sampleRate) {
    const numChannels = 2;
    const length = left.length;
    const buffer = new ArrayBuffer(44 + length * numChannels * 2);
    const view = new DataView(buffer);

    const writeStr = (offset, str) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + length * numChannels * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * numChannels * 2, true);
    view.setUint16(32, numChannels * 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, length * numChannels * 2, true);

    let offset = 44;
    for (let i = 0; i < length; i++) {
      const l = Math.max(-1, Math.min(1, left[i]));
      const r = Math.max(-1, Math.min(1, right[i]));
      view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true);
      offset += 2;
      view.setInt16(offset, r < 0 ? r * 0x8000 : r * 0x7fff, true);
      offset += 2;
    }

    return new Blob([buffer], { type: 'audio/wav' });
  }

  async play() {
    this._ensureContext();
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    return this.audioEl.play();
  }

  pause() {
    this.audioEl.pause();
  }

  seek(timeSeconds) {
    if (!Number.isFinite(this.audioEl.duration)) return;
    this.audioEl.currentTime = Math.max(0, Math.min(this.audioEl.duration, timeSeconds));
  }

  setVolume(vol) {
    if (this.speakerGain) {
      this.speakerGain.gain.value = vol;
    } else {
      this.audioEl.volume = vol;
    }
  }

  setSpeakerMuted(muted) {
    if (this.speakerGain) {
      this.speakerGain.gain.value = muted ? 0 : 1;
    }
  }

  getAudioStream() {
    this._ensureContext();
    return this.streamDest.stream;
  }

  get isPlaying() {
    return !this.audioEl.paused && !this.audioEl.ended;
  }

  get currentTime() {
    return this.audioEl.currentTime || 0;
  }

  get duration() {
    return Number.isFinite(this.audioEl.duration) ? this.audioEl.duration : 0;
  }

  /**
   * Sample current audio telemetry. When idle/paused, outputs a gentle living ambient pulse
   * so the studio canvas remains mesmerizing.
   */
  sample(sensitivity = 1.0, nowSec = performance.now() / 1000) {
    if (!this.analyser || !this.isPlaying) {
      // Gentle ambient breathing idle signal
      const breath = 0.2 + 0.12 * Math.sin(nowSec * 1.1);
      const ripple = 0.15 + 0.1 * Math.sin(nowSec * 2.3 + 1.2);
      const sparkle = 0.12 + 0.08 * Math.sin(nowSec * 3.7 + 2.4);
      const fakeFreq = new Uint8Array(128);
      for (let i = 0; i < 128; i++) {
        fakeFreq[i] = Math.floor(
          (28 + 26 * Math.sin(nowSec * 1.8 + i * 0.18) + 18 * Math.cos(nowSec * 0.9 - i * 0.07)) *
            Math.exp(-i / 95)
        );
      }
      const fakeTime = new Uint8Array(128);
      for (let i = 0; i < 128; i++) {
        fakeTime[i] = Math.floor(128 + 14 * Math.sin(nowSec * 2.4 + i * 0.16));
      }
      this.beatPulse *= 0.92;
      return {
        subBass: breath * 0.8,
        bass: breath,
        mid: ripple,
        high: sparkle,
        energy: (breath + ripple + sparkle) / 3,
        beat: this.beatPulse,
        beatCount: this.beatCount,
        centroid: 0.45 + 0.15 * Math.sin(nowSec * 0.4),
        freq: fakeFreq,
        time: fakeTime,
        idle: true,
      };
    }

    this.analyser.getByteFrequencyData(this.freqData);
    this.analyser.getByteTimeDomainData(this.timeData);

    const binCount = this.freqData.length; // 1024
    const avgBand = (start, end) => {
      let sum = 0;
      const s = Math.max(0, Math.min(binCount - 1, start));
      const e = Math.max(s + 1, Math.min(binCount, end));
      for (let i = s; i < e; i++) sum += this.freqData[i];
      return (sum / ((e - s) * 255)) * sensitivity;
    };

    const rawSub = Math.min(1.5, avgBand(1, 5));
    const rawBass = Math.min(1.5, avgBand(4, 16));
    const rawMid = Math.min(1.5, avgBand(16, 110));
    const rawHigh = Math.min(1.5, avgBand(110, 460));
    const rawEnergy = rawSub * 0.3 + rawBass * 0.35 + rawMid * 0.22 + rawHigh * 0.13;

    // Spectral centroid (brightness 0..1)
    let weightedSum = 0;
    let magSum = 0.0001;
    for (let i = 1; i < 360; i++) {
      const v = this.freqData[i];
      weightedSum += i * v;
      magSum += v;
    }
    const rawCentroid = Math.min(1, weightedSum / magSum / 180);

    // Smooth values
    const lerp = (a, b, f) => a + (b - a) * f;
    this.smooth.subBass = lerp(this.smooth.subBass, rawSub, 0.35);
    this.smooth.bass = lerp(this.smooth.bass, rawBass, 0.32);
    this.smooth.mid = lerp(this.smooth.mid, rawMid, 0.28);
    this.smooth.high = lerp(this.smooth.high, rawHigh, 0.32);
    this.smooth.energy = lerp(this.smooth.energy, rawEnergy, 0.3);
    this.smooth.centroid = lerp(this.smooth.centroid, rawCentroid, 0.12);

    // Adaptive beat detection
    const instantBass = rawSub * 0.55 + rawBass * 0.45;
    let avgHist = 0;
    for (let i = 0; i < this.energyHistory.length; i++) avgHist += this.energyHistory[i];
    avgHist /= this.energyHistory.length;

    this.energyHistory[this.historyIdx] = instantBass;
    this.historyIdx = (this.historyIdx + 1) % this.energyHistory.length;

    const nowMs = performance.now();
    if (instantBass > avgHist * 1.32 && instantBass > 0.24 && nowMs - this.lastBeatTime > 210) {
      this.beatPulse = Math.min(1.0, 0.65 + (instantBass - avgHist) * 1.4);
      this.lastBeatTime = nowMs;
      this.beatCount++;
    } else {
      this.beatPulse *= 0.87;
    }

    return {
      subBass: Math.min(1.4, this.smooth.subBass),
      bass: Math.min(1.4, this.smooth.bass),
      mid: Math.min(1.4, this.smooth.mid),
      high: Math.min(1.4, this.smooth.high),
      energy: Math.min(1.4, this.smooth.energy),
      beat: this.beatPulse,
      beatCount: this.beatCount,
      centroid: this.smooth.centroid,
      freq: this.freqData,
      time: this.timeData,
      idle: false,
    };
  }

  /**
   * Decode the loaded audio file offline and pre-compute per-frame FFT + beat telemetry
   * in milliseconds (enables faster-than-real-time instant video rendering!).
   */
  async analyzeOffline(startTime, endTime, fps = 30, sensitivity = 1.0) {
    this._ensureContext();
    if (!this.currentFile) {
      throw new Error('No audio file loaded.');
    }
    const arrayBuf = await this.currentFile.arrayBuffer();
    const audioBuffer = await this.ctx.decodeAudioData(arrayBuf.slice(0));
    const sampleRate = audioBuffer.sampleRate;
    const ch0 = audioBuffer.getChannelData(0);
    const ch1 = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : ch0;

    const totalDur = audioBuffer.duration;
    const safeStart = Math.max(0, Math.min(totalDur - 0.25, startTime));
    const safeEnd = endTime && endTime > safeStart ? Math.min(totalDur, endTime) : totalDur;
    const clipDuration = Math.max(0.25, safeEnd - safeStart);
    const totalFrames = Math.max(1, Math.ceil(clipDuration * fps));

    const fftSize = 512;
    const halfFft = fftSize >> 1;
    const re = new Float32Array(fftSize);
    const im = new Float32Array(fftSize);
    const hann = new Float32Array(fftSize);
    for (let i = 0; i < fftSize; i++) {
      hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (fftSize - 1)));
    }

    const frames = new Array(totalFrames);
    const hist = new Float32Array(30);
    let histIdx = 0;
    let beatPulse = 0;
    let beatCount = 0;
    let lastBeatFrame = -999;
    let sSub = 0, sBass = 0, sMid = 0, sHigh = 0, sEnergy = 0, sCent = 0.5;
    const minBeatGap = Math.max(4, Math.round(fps * 0.22));

    for (let f = 0; f < totalFrames; f++) {
      const t = safeStart + f / fps;
      const centerSample = Math.floor(t * sampleRate);
      const timeData = new Uint8Array(halfFft);

      for (let i = 0; i < fftSize; i++) {
        const idx = centerSample + i - halfFft;
        const s = idx >= 0 && idx < ch0.length ? (ch0[idx] + ch1[idx]) * 0.5 : 0;
        re[i] = s * hann[i];
        im[i] = 0;
        if (i < halfFft) {
          timeData[i] = Math.max(0, Math.min(255, Math.floor(128 + s * 127)));
        }
      }

      // Fast in-place radix-2 Cooley-Tukey FFT
      for (let i = 1, j = 0; i < fftSize; i++) {
        let bit = fftSize >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) {
          let tmp = re[i]; re[i] = re[j]; re[j] = tmp;
          tmp = im[i]; im[i] = im[j]; im[j] = tmp;
        }
      }
      for (let len = 2; len <= fftSize; len <<= 1) {
        const ang = (-2 * Math.PI) / len;
        const wRe = Math.cos(ang);
        const wIm = Math.sin(ang);
        for (let i = 0; i < fftSize; i += len) {
          let curRe = 1, curIm = 0;
          const half = len >> 1;
          for (let j = 0; j < half; j++) {
            const uRe = re[i + j], uIm = im[i + j];
            const vRe = re[i + j + half] * curRe - im[i + j + half] * curIm;
            const vIm = re[i + j + half] * curIm + im[i + j + half] * curRe;
            re[i + j] = uRe + vRe;
            im[i + j] = uIm + vIm;
            re[i + j + half] = uRe - vRe;
            im[i + j + half] = uIm - vIm;
            const nextRe = curRe * wRe - curIm * wIm;
            curIm = curRe * wIm + curIm * wRe;
            curRe = nextRe;
          }
        }
      }

      const freqData = new Uint8Array(halfFft);
      let weightedSum = 0, magSum = 0.0001;
      for (let i = 0; i < halfFft; i++) {
        const mag = Math.sqrt(re[i] * re[i] + im[i] * im[i]) / (fftSize * 0.25);
        const dbNorm = Math.max(0, Math.min(1, (Math.log10(mag + 0.0001) + 2.4) / 2.2));
        const val = Math.floor(dbNorm * 255);
        freqData[i] = val;
        if (i > 0 && i < 180) {
          weightedSum += i * val;
          magSum += val;
        }
      }

      const avg = (a, b) => {
        let sum = 0;
        for (let k = a; k < b; k++) sum += freqData[k];
        return (sum / ((b - a) * 255)) * sensitivity;
      };

      const rawSub = Math.min(1.5, avg(1, 3));
      const rawBass = Math.min(1.5, avg(2, 8));
      const rawMid = Math.min(1.5, avg(8, 52));
      const rawHigh = Math.min(1.5, avg(52, 180));
      const rawEnergy = rawSub * 0.3 + rawBass * 0.35 + rawMid * 0.22 + rawHigh * 0.13;
      const rawCent = Math.min(1, weightedSum / magSum / 90);

      sSub += (rawSub - sSub) * 0.36;
      sBass += (rawBass - sBass) * 0.32;
      sMid += (rawMid - sMid) * 0.28;
      sHigh += (rawHigh - sHigh) * 0.32;
      sEnergy += (rawEnergy - sEnergy) * 0.3;
      sCent += (rawCent - sCent) * 0.15;

      const instantBass = rawSub * 0.55 + rawBass * 0.45;
      let avgHist = 0;
      for (let h = 0; h < hist.length; h++) avgHist += hist[h];
      avgHist /= hist.length;
      hist[histIdx] = instantBass;
      histIdx = (histIdx + 1) % hist.length;

      if (instantBass > avgHist * 1.28 && instantBass > 0.22 && f - lastBeatFrame >= minBeatGap) {
        beatPulse = Math.min(1.0, 0.68 + (instantBass - avgHist) * 1.3);
        lastBeatFrame = f;
        beatCount++;
      } else {
        beatPulse *= 0.86;
      }

      frames[f] = {
        timeSec: t,
        subBass: Math.min(1.4, sSub),
        bass: Math.min(1.4, sBass),
        mid: Math.min(1.4, sMid),
        high: Math.min(1.4, sHigh),
        energy: Math.min(1.4, sEnergy),
        beat: beatPulse,
        beatCount,
        centroid: sCent,
        freq: freqData,
        time: timeData,
        idle: false,
      };
    }

    return {
      frames,
      audioBuffer,
      sampleRate,
      safeStart,
      safeEnd,
      clipDuration,
      totalFrames,
    };
  }
}

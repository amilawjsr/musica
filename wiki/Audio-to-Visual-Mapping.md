# Audio-to-Visual Mapping Explained

Great music visualization doesn't just shake everything randomly to volume — **each musical instrument should drive a meaningful visual element**.

```mermaid
flowchart LR
    Audio["Any Song<br/>MP3 · WAV · M4A · FLAC"] --> FFT["Real-Time & Offline FFT<br/>Frequency Decomposition"]

    FFT --> B1["Kick / Sub-Bass<br/>20 – 80 Hz"]
    FFT --> B2["Bass / Groove<br/>80 – 250 Hz"]
    FFT --> B3["Vocals / Mid<br/>250 – 2,000 Hz"]
    FFT --> B4["Hi-Hat / Treble<br/>2,000 – 12,000 Hz"]
    FFT --> B5["Beat Onset<br/>Adaptive Energy Flux"]

    B1 --> R1["Scale Pulse<br/>Fluid Aura · Orb · Kinetic Type"]
    B2 --> R2["Rotation Spin<br/>Album Vinyl · Prism Halo"]
    B3 --> R3["Waveform & Bars<br/>Spectrum · Title Card"]
    B4 --> R4["Glow Surge<br/>Neural Mesh · Stardust"]
    B5 --> R5["Burst / Flash<br/>Beat Pulse Shockwaves"]
```

---

## Recommended Musical Mappings

| Visual Component | Best Music Stem (`Source`) | Best Reaction (`Target`) | Musical Effect |
|---|---|---|---|
| **Fluid Aura Ring** | `Kick / Sub-Bass` | `Scale Pulse` | Organic liquid halo breathes on every kick drum |
| **Album Vinyl Disc** | `Bass / Groove` | `Rotation Spin` | Spins faster during energetic choruses, slows in breakdowns |
| **Beat Pulse Shockwave** | `Beat Onset` | `Scale Pulse` | Fires crisp concentric rings on every drop/hit |
| **Neural Mesh Cluster** | `Hi-Hat / Treble` | `Glow Surge` | Synaptic filaments shimmer with crisp percussion & air |
| **Kinetic Beat Typography** | `Vocals / Mid` or `Kick` | `Scale Pulse` | Chromatic RGB split pops on heavy hooks |
| **Spectrum Bars / Wave** | `Vocals / Mid` | `Scale Pulse` | Tracks melodies and vocal phrasing cleanly |

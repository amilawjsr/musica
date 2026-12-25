/** MUSICA | Runs song analysis off the main thread so the studio stays responsive. */
import { analyzeTrack, transferables } from './analysis.js';

self.onmessage = ({ data }) => {
  const { id, mono, sampleRate } = data;
  try {
    const result = analyzeTrack(mono, sampleRate, (progress) => self.postMessage({ id, progress }));
    self.postMessage({ id, result }, transferables(result));
  } catch (err) {
    self.postMessage({ id, error: err?.message || 'Analysis failed' });
  }
};

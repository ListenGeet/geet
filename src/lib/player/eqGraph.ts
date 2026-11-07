export type EqGraph = {
  ctx: AudioContext;
  low: BiquadFilterNode;
  mid: BiquadFilterNode;
  high: BiquadFilterNode;
};

export function createEqGraph(audio: HTMLAudioElement, onUnavailable: () => void): EqGraph | null {
  try {
    const AudioContextCtor =
      window.AudioContext ||
      (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return null;
    const ctx = new AudioContextCtor();
    ctx.onstatechange = () => {
      if (ctx.state !== 'running' && !audio.paused) ctx.resume().catch(() => {});
    };
    const source = ctx.createMediaElementSource(audio);
    const low = ctx.createBiquadFilter();
    low.type = 'lowshelf';
    low.frequency.value = 150;
    const mid = ctx.createBiquadFilter();
    mid.type = 'peaking';
    mid.frequency.value = 1000;
    mid.Q.value = 0.9;
    const high = ctx.createBiquadFilter();
    high.type = 'highshelf';
    high.frequency.value = 6000;
    source.connect(low);
    low.connect(mid);
    mid.connect(high);
    high.connect(ctx.destination);
    return { ctx, low, mid, high };
  } catch {
    onUnavailable();
    return null;
  }
}

export function setEqGains(graph: EqGraph, gains: { low: number; mid: number; high: number }) {
  graph.low.gain.value = gains.low;
  graph.mid.gain.value = gains.mid;
  graph.high.gain.value = gains.high;
}

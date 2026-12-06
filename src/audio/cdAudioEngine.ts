import { AlbumPreset } from '../types/cdCase';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function createWarmSaturationCurve(amount = 18): Float32Array<ArrayBuffer> {
  const samples = 1024;
  const buffer = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buffer);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = Math.tanh(x * (1 + amount / 30)) / Math.tanh(1 + amount / 30);
  }
  return curve;
}

export class CdAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private tapeBus: AudioNode | null = null;
  private analyser: AnalyserNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private freqData: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(64));

  // Procedural synth scheduler state
  private synthTimer: number | null = null;
  private stepIndex = 0;
  private barIndex = 0;
  private isPlayingSynth = false;
  private currentAlbum: AlbumPreset | null = null;

  // Custom HTMLAudioElement playback
  private audioEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private customUrl: string | null = null;
  private playbackToken = 0;
  private playbackRate = 1;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.5;
      this.masterGain = masterGain;

      // Warm analog tape bus: soft tanh saturation -> gentle high-cut -> stereo tape echo
      const saturator = ctx.createWaveShaper();
      saturator.curve = createWarmSaturationCurve(14);
      saturator.oversample = '2x';

      const tapeWarmth = ctx.createBiquadFilter();
      tapeWarmth.type = 'lowpass';
      tapeWarmth.frequency.value = 4800;
      tapeWarmth.Q.value = 0.65;

      // Subtle warm ping-pong / tape room echo
      const delayL = ctx.createDelay(1.0);
      const delayR = ctx.createDelay(1.0);
      delayL.delayTime.value = 0.24;
      delayR.delayTime.value = 0.36;

      const fbL = ctx.createGain();
      const fbR = ctx.createGain();
      fbL.gain.value = 0.24;
      fbR.gain.value = 0.22;

      const echoFilter = ctx.createBiquadFilter();
      echoFilter.type = 'lowpass';
      echoFilter.frequency.value = 1650;

      const echoMix = ctx.createGain();
      echoMix.gain.value = 0.26;

      const merger = ctx.createChannelMerger(2);

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      this.analyser = analyser;
      this.freqData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));

      // Dry path
      saturator.connect(tapeWarmth);
      tapeWarmth.connect(masterGain);

      // Wet echo path
      tapeWarmth.connect(echoFilter);
      echoFilter.connect(delayL);
      echoFilter.connect(delayR);
      delayL.connect(fbL);
      fbL.connect(delayR);
      delayR.connect(fbR);
      fbR.connect(delayL);

      delayL.connect(merger, 0, 0);
      delayR.connect(merger, 0, 1);
      merger.connect(echoMix);
      echoMix.connect(masterGain);

      masterGain.connect(analyser);
      analyser.connect(ctx.destination);

      this.tapeBus = saturator;

      // Pre-generate 1.5s pink-tinted analog noise buffer for organic foley & hammer transients
      const len = Math.floor(ctx.sampleRate * 1.5);
      const nBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = nBuf.getChannelData(0);
      let b0 = 0,
        b1 = 0,
        b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.16;
      }
      this.noiseBuffer = nBuf;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private triggerNoiseBurst(
    startTime: number,
    duration: number,
    centerFreq: number,
    q: number,
    peakGain: number,
    filterType: BiquadFilterType = 'bandpass'
  ) {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = 0.92 + Math.random() * 0.16;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(centerFreq, startTime);
    filter.Q.setValueAtTime(q, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.006, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    const maxOffset = Math.max(0.01, this.noiseBuffer.duration - duration - 0.05);
    src.start(startTime, Math.random() * maxOffset, duration + 0.02);
  }

  private triggerBodyThump(
    startTime: number,
    startFreq: number,
    endFreq: number,
    dur: number,
    peakGain: number
  ) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + dur);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(startFreq * 1.8, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);
  }

  /**
   * Organic polycarbonate & cardstock mechanical foley
   */
  public playMechanicalFoley(
    type: 'lid-open' | 'lid-close' | 'disc-eject' | 'disc-seat' | 'booklet-flip',
    enabled: boolean
  ) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    if (type === 'lid-close') {
      // Realistic polycarbonate jewel-case double latch snap + hollow acrylic body resonance
      this.triggerBodyThump(now + 0.02, 185, 78, 0.055, 0.14);
      this.triggerNoiseBurst(now, 0.018, 2900, 2.2, 0.24);
      this.triggerNoiseBurst(now + 0.036, 0.022, 4100, 2.6, 0.3);
    } else if (type === 'lid-open') {
      // Soft plastic tab unclip + gentle hinge air brush
      this.triggerNoiseBurst(now, 0.015, 3200, 2.5, 0.16);
      this.triggerNoiseBurst(now + 0.012, 0.065, 920, 1.1, 0.11);
      this.triggerBodyThump(now + 0.004, 150, 86, 0.038, 0.07);
    } else if (type === 'disc-eject') {
      // Center rosette spring pop + soft polycarbonate rim shimmer
      this.triggerNoiseBurst(now, 0.016, 3550, 2.8, 0.22);
      this.triggerBodyThump(now + 0.004, 310, 165, 0.04, 0.09);
    } else if (type === 'disc-seat') {
      // Tactile spindle snap + muted tray bed rest
      this.triggerBodyThump(now, 210, 92, 0.052, 0.15);
      this.triggerNoiseBurst(now + 0.008, 0.014, 2700, 2.4, 0.2);
    } else if (type === 'booklet-flip') {
      // Warm matte paper page brush across plastic retention tabs
      this.triggerNoiseBurst(now, 0.085, 1950, 1.1, 0.18);
      this.triggerNoiseBurst(now + 0.028, 0.065, 3400, 1.5, 0.12);
    }
  }

  public startPlayback(album: AlbumPreset, customAudioUrl: string | null) {
    this.stopPlayback();
    this.ensureContext();
    if (this.ctx?.state === 'suspended') {
      void this.ctx.resume();
    }
    this.currentAlbum = album;
    const token = ++this.playbackToken;

    if (customAudioUrl) {
      this.customUrl = customAudioUrl;
      if (!this.audioEl) {
        this.audioEl = new Audio();
        this.audioEl.loop = true;
        this.audioEl.crossOrigin = 'anonymous';
        this.mediaSource = this.ctx!.createMediaElementSource(this.audioEl);
        this.mediaSource.connect(this.masterGain!);
      }
      const fallbackToSynth = () => {
        if (token !== this.playbackToken || this.customUrl !== customAudioUrl || this.isPlayingSynth) {
          return;
        }
        this.customUrl = null;
        this.isPlayingSynth = true;
        this.stepIndex = 0;
        this.barIndex = 0;
        this.scheduleNextStep();
      };
      this.audioEl.onerror = fallbackToSynth;
      this.audioEl.src = customAudioUrl;
      this.audioEl.currentTime = 0;
      this.audioEl.playbackRate = this.playbackRate;
      this.audioEl.play().catch(fallbackToSynth);
      return;
    }

    this.customUrl = null;
    this.isPlayingSynth = true;
    this.stepIndex = 0;
    this.barIndex = 0;
    this.scheduleNextStep();
  }

  public updateAlbum(album: AlbumPreset) {
    this.currentAlbum = album;
  }

  private scheduleNextStep() {
    if (!this.isPlayingSynth || !this.currentAlbum || !this.ctx || !this.tapeBus) return;

    const album = this.currentAlbum;
    const baseStepMs = (60 / album.bpm / 2) * 1000;
    // Gentle human swing feel on even/odd eighth notes
    const swingOffset = this.stepIndex % 2 === 1 ? baseStepMs * 0.07 : -baseStepMs * 0.03;
    const stepMs = Math.max(120, baseStepMs + swingOffset);

    const scale = album.synthScale;
    const now = this.ctx.currentTime;

    // 4-bar expressive chord progression
    const barRootOffsets = [0, 3, 4, 2];
    const currentBarRoot = barRootOffsets[this.barIndex % barRootOffsets.length];

    if (this.stepIndex % 8 === 0) {
      const barDurSec = (baseStepMs * 7.8) / 1000;
      const rootMidi = scale[currentBarRoot % scale.length] - 24;
      this.triggerWarmBass(midiToFreq(rootMidi), now, barDurSec * 0.92);

      // Lush 4-note analog pad voicing (root, 3rd, 5th, 7th)
      const chordIntervals = [0, 2, 4, 6];
      chordIntervals.forEach((interval, idx) => {
        const note = scale[(currentBarRoot + interval) % scale.length] - 12;
        this.triggerAnalogPad(midiToFreq(note), now + idx * 0.018, barDurSec, 0.044 - idx * 0.005);
      });
    }

    // Expressive charismatic melody & resting spaces (human phrasing!)
    const motifSteps = [0, -1, 2, 4, 3, -1, 5, 4, 2, 3, -1, 1, 4, 2, 0, -1];
    const motifPick = motifSteps[this.stepIndex % motifSteps.length];
    if (motifPick >= 0) {
      const melodyNote = scale[(currentBarRoot + motifPick) % scale.length];
      const velocity = this.stepIndex % 4 === 0 ? 0.092 : 0.064 + Math.random() * 0.018;
      this.triggerAnalogKeys(midiToFreq(melodyNote), now, album.artworkStyle, velocity);
    }

    if (this.stepIndex % 8 === 7) {
      this.barIndex++;
    }
    this.stepIndex++;
    this.synthTimer = window.setTimeout(() => this.scheduleNextStep(), stepMs);
  }

  private triggerWarmBass(freq: number, startTime: number, dur: number) {
    if (!this.ctx || !this.tapeBus) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, startTime);
    filter.frequency.exponentialRampToValueAtTime(140, startTime + dur);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(0.14, startTime + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.tapeBus);

    osc.start(startTime);
    osc.stop(startTime + dur + 0.05);
  }

  private triggerAnalogPad(freq: number, startTime: number, dur: number, peakGain: number) {
    if (!this.ctx || !this.tapeBus) return;

    // Dual slightly-detuned analog oscillators for warm chorus movement
    const oscA = this.ctx.createOscillator();
    const oscB = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    oscA.type = 'sawtooth';
    oscB.type = 'triangle';
    oscA.frequency.setValueAtTime(freq * 0.9965, startTime);
    oscB.frequency.setValueAtTime(freq * 1.0035, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(380, startTime);
    filter.frequency.linearRampToValueAtTime(1050, startTime + dur * 0.38);
    filter.frequency.exponentialRampToValueAtTime(360, startTime + dur);
    filter.Q.value = 0.8;

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.42);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(this.tapeBus);

    oscA.start(startTime);
    oscB.start(startTime);
    oscA.stop(startTime + dur + 0.05);
    oscB.stop(startTime + dur + 0.05);
  }

  private triggerAnalogKeys(
    freq: number,
    startTime: number,
    style: AlbumPreset['artworkStyle'],
    peakGain: number
  ) {
    if (!this.ctx || !this.tapeBus) return;

    // Warm electric Rhodes / Juno voice: warm body + soft bell tine + felt hammer transient
    const bodyOsc = this.ctx.createOscillator();
    const tineOsc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const bodyGain = this.ctx.createGain();
    const tineGain = this.ctx.createGain();

    const drift = 1 + (Math.random() - 0.5) * 0.003; // subtle tape pitch imperfection
    bodyOsc.type = style === 'nocturne' ? 'triangle' : 'sine';
    bodyOsc.frequency.setValueAtTime(freq * drift, startTime);

    tineOsc.type = 'triangle';
    tineOsc.frequency.setValueAtTime(freq * (style === 'architectural' ? 3 : 2) * drift, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(style === 'nocturne' ? 2400 : 1950, startTime);
    filter.frequency.exponentialRampToValueAtTime(520, startTime + 0.65);

    bodyGain.gain.setValueAtTime(0.0001, startTime);
    bodyGain.gain.linearRampToValueAtTime(peakGain, startTime + 0.014);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.95);

    tineGain.gain.setValueAtTime(0.0001, startTime);
    tineGain.gain.linearRampToValueAtTime(peakGain * 0.35, startTime + 0.008);
    tineGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.16);

    bodyOsc.connect(bodyGain);
    tineOsc.connect(tineGain);
    bodyGain.connect(filter);
    tineGain.connect(filter);
    filter.connect(this.tapeBus);

    // Subtle felt hammer click
    if (this.noiseBuffer) {
      const hammer = this.ctx.createBufferSource();
      hammer.buffer = this.noiseBuffer;
      const hFilter = this.ctx.createBiquadFilter();
      hFilter.type = 'bandpass';
      hFilter.frequency.value = 1350;
      hFilter.Q.value = 1.6;
      const hGain = this.ctx.createGain();
      hGain.gain.setValueAtTime(peakGain * 0.25, startTime);
      hGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.018);
      hammer.connect(hFilter);
      hFilter.connect(hGain);
      hGain.connect(this.tapeBus);
      hammer.start(startTime, 0, 0.025);
    }

    bodyOsc.start(startTime);
    tineOsc.start(startTime);
    bodyOsc.stop(startTime + 1.0);
    tineOsc.stop(startTime + 0.2);
  }

  public stopPlayback() {
    this.playbackToken++;
    this.isPlayingSynth = false;
    if (this.synthTimer !== null) {
      clearTimeout(this.synthTimer);
      this.synthTimer = null;
    }
    if (this.audioEl) {
      this.audioEl.onerror = null;
      this.audioEl.pause();
    }
    this.customUrl = null;
  }

  public getAudioEnergy(): number {
    if (!this.analyser) return 0;
    this.analyser.getByteFrequencyData(this.freqData);
    let sum = 0;
    for (let i = 0; i < 16; i++) {
      sum += this.freqData[i];
    }
    return sum / (16 * 255);
  }

  public getCustomAudioProgress(): { current: number; duration: number } | null {
    if (this.customUrl && this.audioEl && this.audioEl.duration > 0) {
      return { current: this.audioEl.currentTime, duration: this.audioEl.duration };
    }
    return null;
  }

  public seek(seconds: number) {
    if (this.audioEl && Number.isFinite(seconds)) {
      this.audioEl.currentTime = Math.max(0, seconds);
    }
  }

  public setPlaybackRate(rate: number) {
    this.playbackRate = rate;
    if (this.audioEl) {
      this.audioEl.playbackRate = rate;
    }
  }

  public dispose() {
    this.stopPlayback();
    if (this.audioEl) {
      this.audioEl.src = '';
      this.audioEl = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

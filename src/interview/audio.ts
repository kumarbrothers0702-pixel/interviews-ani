/**
 * Voice synthesis (SpeechSynthesis API) and subtle procedural Web Audio effects
 * (wall clock escapement tick, metallic coin clink, scale beam settle).
 * Zero external audio files.
 */
export class InterviewAudioController {
  private ctx: AudioContext | null = null;
  private voiceMuted = false;
  private clockMuted = false;
  private activeSpeechTimer: number | null = null;
  private lastSpokenText = '';
  private speechGeneration = 0;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignore autoplay rejection; audio remains optional.
      });
    }
  }

  public setVoiceMuted(muted: boolean): void {
    this.voiceMuted = muted;
    if (muted) {
      this.cancelSpeech();
    }
  }

  public setClockMuted(muted: boolean): void {
    this.clockMuted = muted;
  }

  public isVoiceMuted(): boolean {
    return this.voiceMuted;
  }

  public isClockMuted(): boolean {
    return this.clockMuted;
  }

  public getLastSpokenText(): string {
    return this.lastSpokenText;
  }

  public cancelSpeech(): void {
    this.speechGeneration += 1;
    if (this.activeSpeechTimer !== null) {
      window.clearTimeout(this.activeSpeechTimer);
      this.activeSpeechTimer = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore SpeechSynthesis errors in restricted contexts.
      }
    }
  }

  public speak(
    text: string,
    callbacks?: {
      onStart?: () => void;
      onEnd?: () => void;
    },
  ): void {
    this.cancelSpeech();
    this.lastSpokenText = text;
    const generation = this.speechGeneration;
    const cleaned = text.replace(/\n+/g, ' ').trim();
    if (!cleaned) {
      callbacks?.onEnd?.();
      return;
    }

    const estimatedMs = Math.min(18000, Math.max(1500, cleaned.length * 46));
    const canSpeak =
      !this.voiceMuted &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined';

    if (!canSpeak) {
      // Simulate calm reading cadence for speaking animation even when muted or unsupported.
      callbacks?.onStart?.();
      this.activeSpeechTimer = window.setTimeout(() => {
        if (this.speechGeneration === generation) {
          this.activeSpeechTimer = null;
          callbacks?.onEnd?.();
        }
      }, Math.min(estimatedMs, 2600));
      return;
    }

    try {
      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.rate = 0.94;
      utterance.pitch = 0.95;
      utterance.volume = 0.9;

      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => /en(-|_)GB/i.test(v.lang) && /Daniel|Arthur|Google UK|George|Kate/i.test(v.name)) ||
        voices.find((v) => /en(-|_)US/i.test(v.lang) && /Samantha|Alex|Aaron|Google US|David|Aria/i.test(v.name)) ||
        voices.find((v) => /^en/i.test(v.lang));
      if (preferred) {
        utterance.voice = preferred;
      }

      let ended = false;
      const finish = () => {
        if (ended) return;
        ended = true;
        if (this.activeSpeechTimer !== null) {
          window.clearTimeout(this.activeSpeechTimer);
          this.activeSpeechTimer = null;
        }
        if (this.speechGeneration === generation) {
          callbacks?.onEnd?.();
        }
      };

      utterance.onstart = () => {
        if (this.speechGeneration === generation) {
          callbacks?.onStart?.();
        }
      };
      utterance.onend = finish;
      utterance.onerror = finish;

      callbacks?.onStart?.();
      window.speechSynthesis.speak(utterance);

      // Guard against browsers that swallow onend events.
      this.activeSpeechTimer = window.setTimeout(finish, estimatedMs + 3500);
    } catch {
      callbacks?.onStart?.();
      this.activeSpeechTimer = window.setTimeout(() => {
        if (this.speechGeneration === generation) {
          this.activeSpeechTimer = null;
          callbacks?.onEnd?.();
        }
      }, 2000);
    }
  }

  public replay(callbacks?: { onStart?: () => void; onEnd?: () => void }): void {
    if (!this.lastSpokenText) return;
    this.speak(this.lastSpokenText, callbacks);
  }

  public playClockTick(accent = false): void {
    if (this.clockMuted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(accent ? 1620 : 1280, now);
    osc.frequency.exponentialRampToValueAtTime(accent ? 320 : 250, now + 0.022);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.Q.setValueAtTime(2.6, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(accent ? 0.036 : 0.026, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.035);
  }

  public playCoinClink(onMetal = false): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const freqs = onMetal ? [1980, 3140] : [820, 1460];

    freqs.forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f + Math.random() * 60, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.96, now + (onMetal ? 0.14 : 0.07));

      const peak = onMetal ? (idx === 0 ? 0.05 : 0.025) : idx === 0 ? 0.035 : 0.015;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (onMetal ? 0.16 : 0.08));

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    });
  }

  public playScaleSettle(balanced: boolean): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    if (balanced) {
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(523.25, now + 0.18);
    } else {
      osc.frequency.setValueAtTime(310, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.22);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public dispose(): void {
    this.cancelSpeech();
    if (this.ctx) {
      this.ctx.close().catch(() => {
        // Ignore close errors.
      });
      this.ctx = null;
    }
  }
}

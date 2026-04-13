class SoundSystem {
  private audioCtx: AudioContext | null = null;

  private init() {
    if (!this.audioCtx) {
      this.audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  private playTone(freq: number, type: OscillatorType, duration: number, vol = 0.1, slideFreq?: number) {
    this.init();
    if (!this.audioCtx) return;

    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime);
    if (slideFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideFreq, this.audioCtx.currentTime + duration);
    }
    
    gain.gain.setValueAtTime(vol, this.audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(this.audioCtx.destination);
    
    osc.start();
    osc.stop(this.audioCtx.currentTime + duration);
  }

  playClick() {
    this.playTone(600, 'sine', 0.05, 0.05, 800);
  }

  playCorrect() {
    this.playTone(880, 'sine', 0.1, 0.1);
    setTimeout(() => this.playTone(1320, 'sine', 0.2, 0.1), 100);
  }

  playWrong() {
    this.playTone(300, 'sawtooth', 0.3, 0.05, 100);
  }

  playEvent() {
    // A magical arpeggio
    this.playTone(523.25, 'sine', 0.15, 0.1); // C5
    setTimeout(() => this.playTone(659.25, 'sine', 0.15, 0.1), 100); // E5
    setTimeout(() => this.playTone(783.99, 'sine', 0.15, 0.1), 200); // G5
    setTimeout(() => this.playTone(1046.50, 'sine', 0.4, 0.1), 300); // C6
  }

  playWin() {
    // Victory fanfare
    const freqs = [523.25, 523.25, 523.25, 659.25, 783.99, 1046.50];
    const timings = [0, 150, 300, 450, 600, 800];
    
    freqs.forEach((freq, idx) => {
      setTimeout(() => {
        this.playTone(freq, 'square', idx === freqs.length - 1 ? 0.6 : 0.15, 0.08);
      }, timings[idx]);
    });
  }

  playUnlock() {
    // Shimmering ascending scales
    [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98].forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, 'sine', 0.2, 0.1), idx * 80);
    });
  }

  playWheelTick() {
    this.playTone(800, 'triangle', 0.05, 0.05);
  }

  playWheelWin() {
    this.playTone(1046.50, 'sine', 0.2, 0.2, 1318.51); // Quick leap
    setTimeout(() => this.playTone(1567.98, 'sine', 0.4, 0.2), 150);
  }
}

export const sounds = new SoundSystem();

import { SimEvent } from './rules';
import { GameSettings, GameWorld } from './types';

export class HorrorAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  private motorOsc: OscillatorNode | null = null;
  private motorGain: GainNode | null = null;
  private ventGain: GainNode | null = null;
  private settings: GameSettings = {
    soundEnabled: true,
    volume: 0.72,
    scanlines: true,
    mouseSensitivity: 1.0,
  };
  private stepTimer = 0;
  private playerStepTimer = 0;
  private breathTimer = 0;
  private eerieTimer = 7.0;
  private phoneRingTimer = 2.0;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.settings.soundEnabled ? this.settings.volume : 0;
      this.masterGain.connect(this.ctx.destination);
      this.setupAmbientLoops();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setSettings(settings: GameSettings): void {
    this.settings = { ...settings };
    if (this.masterGain && this.ctx) {
      const target = settings.soundEnabled ? settings.volume : 0;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
    }
  }

  private setupAmbientLoops(): void {
    if (!this.ctx || !this.masterGain) return;

    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0;
    const droneFilter = this.ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 140;

    this.droneOsc1 = this.ctx.createOscillator();
    this.droneOsc1.type = 'sawtooth';
    this.droneOsc1.frequency.value = 46;

    this.droneOsc2 = this.ctx.createOscillator();
    this.droneOsc2.type = 'triangle';
    this.droneOsc2.frequency.value = 48.5;

    this.droneOsc1.connect(droneFilter);
    this.droneOsc2.connect(droneFilter);
    droneFilter.connect(this.droneGain);
    this.droneGain.connect(this.masterGain);
    this.droneOsc1.start();
    this.droneOsc2.start();

    this.motorGain = this.ctx.createGain();
    this.motorGain.gain.value = 0;
    const motorFilter = this.ctx.createBiquadFilter();
    motorFilter.type = 'bandpass';
    motorFilter.frequency.value = 105;
    motorFilter.Q.value = 2.4;

    this.motorOsc = this.ctx.createOscillator();
    this.motorOsc.type = 'sawtooth';
    this.motorOsc.frequency.value = 66;
    this.motorOsc.connect(motorFilter);
    motorFilter.connect(this.motorGain);
    this.motorGain.connect(this.masterGain);
    this.motorOsc.start();

    const bufLen = this.ctx.sampleRate * 2;
    const noiseBuf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;
    const ventSrc = this.ctx.createBufferSource();
    ventSrc.buffer = noiseBuf;
    ventSrc.loop = true;

    const ventFilter = this.ctx.createBiquadFilter();
    ventFilter.type = 'bandpass';
    ventFilter.frequency.value = 220;
    ventFilter.Q.value = 1.6;

    this.ventGain = this.ctx.createGain();
    this.ventGain.gain.value = 0;
    ventSrc.connect(ventFilter);
    ventFilter.connect(this.ventGain);
    this.ventGain.connect(this.masterGain);
    ventSrc.start();
  }

  public silenceLoops(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.droneGain?.gain.setTargetAtTime(0, t, 0.08);
    this.motorGain?.gain.setTargetAtTime(0, t, 0.08);
    this.ventGain?.gain.setTargetAtTime(0, t, 0.08);
  }

  public updateContinuous(world: GameWorld, dt: number): void {
    if (!this.ctx || !this.settings.soundEnabled || world.screen !== 'playing') {
      this.silenceLoops();
      return;
    }

    const t = this.ctx.currentTime;
    const dangerRatio = Math.max(0, Math.min(1, (20 - world.currentFloor) / 20));
    this.droneGain?.gain.setTargetAtTime(0.04 + dangerRatio * 0.055, t, 0.25);

    const ventLevel = world.blackoutTimer > 0 || !world.subsystems.cabinLightOn ? 0.009 : 0.025;
    this.ventGain?.gain.setTargetAtTime(ventLevel, t, 0.2);

    const motorLevel = world.elevatorState === 'moving' ? 0.12 : 0;
    this.motorGain?.gain.setTargetAtTime(motorLevel, t, 0.1);
    if (this.motorOsc && world.elevatorState === 'moving') {
      this.motorOsc.frequency.setTargetAtTime(world.emergencyMode ? 88 : 66, t, 0.1);
    }

    const speed = Math.hypot(world.player.vx, world.player.vz);
    this.playerStepTimer -= dt;
    if (speed > 0.35 && this.playerStepTimer <= 0) {
      const vol = world.player.crouching ? 0.015 : 0.04;
      this.playNoiseBurst(0.05, world.player.z > -1.45 ? 740 : 380, vol);
      this.playerStepTimer = world.player.crouching ? 0.58 : 0.4;
    }

    this.breathTimer -= dt;
    if ((world.player.hp < 55 || world.blackoutTimer > 0) && this.breathTimer <= 0) {
      this.playBreath(world.player.hp < 30 ? 0.085 : 0.045);
      this.breathTimer = world.player.hp < 30 ? 1.1 : 1.75;
    }

    this.stepTimer -= dt;
    const floorState = world.floors[world.currentFloor];
    if (floorState && world.elevatorState === 'idle' && this.stepTimer <= 0) {
      const movingMonster = floorState.monsters.find(
        (m) => m.state === 'chasing' || m.state === 'searching'
      );
      if (movingMonster) {
        const heavy = movingMonster.type === 'breaker';
        this.playMonsterStep(heavy);
        this.stepTimer = heavy ? 0.62 : 0.28;
      }
    }

    this.eerieTimer -= dt;
    if (this.eerieTimer <= 0) {
      this.playRandomCreepyCue();
      this.eerieTimer = 8 + Math.random() * 11;
    }

    if (floorState && world.elevatorState === 'idle') {
      const hasRingingPhone = floorState.loreItems.some((l) => !l.collected && l.kind === 'phone');
      if (hasRingingPhone) {
        this.phoneRingTimer -= dt;
        if (this.phoneRingTimer <= 0) {
          this.playPhoneRing();
          this.phoneRingTimer = 4.2;
        }
      }
    }
  }

  public processEvents(events: SimEvent[]): void {
    if (!this.ctx || !this.settings.soundEnabled) return;
    for (const ev of events) {
      switch (ev.type) {
        case 'button_click':
          this.playButtonClick();
          break;
        case 'flashlight_click':
        case 'breaker_switch':
          this.playButtonClick();
          this.playSpark();
          break;
        case 'door_breath':
          this.playBreath(0.11);
          break;
        case 'wall_knock':
          this.playWallKnock();
          break;
        case 'radio_tune':
          this.playDispatcherStatic();
          break;
        case 'quest_complete':
          this.playPickup();
          break;
        case 'door_open':
          this.playDoorCreak(true);
          break;
        case 'door_close':
          this.playDoorCreak(false);
          break;
        case 'door_slam':
          this.playMetalBang(ev.heavy ? 1.05 : 0.7);
          break;
        case 'door_break':
          this.playMetalBang(1.25);
          this.playScreamer();
          break;
        case 'elevator_arrive':
          this.playElevatorChime();
          break;
        case 'elevator_jam':
          this.playMetalBang(0.95);
          break;
        case 'blackout':
          this.playPowerDown();
          break;
        case 'screamer':
          this.playScreamer();
          break;
        case 'player_hurt':
          this.playHurt();
          break;
        case 'monster_screech':
          this.playScreech(ev.monsterType === 'breaker');
          break;
        case 'survivor_cry':
        case 'survivor_board':
          this.playSurvivorCue(ev.type === 'survivor_board');
          break;
        case 'survivor_refuse':
          this.playPowerDown();
          break;
        case 'pickup':
          this.playPickup();
          break;
        case 'guard_shot':
          this.playGunshot();
          break;
        case 'spark':
          this.playSpark();
          break;
        case 'lore_collect':
          this.playLoreCollect(ev.kind === 'cassette' || ev.kind === 'phone');
          break;
        case 'anomaly':
          this.playAnomalyCue();
          break;
        case 'dispatcher':
          this.playDispatcherStatic();
          break;
        case 'chapter_change':
          this.playChapterTransition();
          break;
        case 'victory':
          this.playVictory();
          break;
        case 'defeat':
          this.playDefeat();
          break;
      }
    }
  }

  private playWallKnock(): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    [0, 0.22, 0.48].forEach((offset) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(110, t + offset);
      osc.frequency.exponentialRampToValueAtTime(42, t + offset + 0.12);
      gain.gain.setValueAtTime(0.14, t + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.14);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t + offset);
      osc.stop(t + offset + 0.15);
    });
  }

  private playButtonClick(): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1100, t);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.045);
    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.055);
  }

  private playDoorCreak(opening: boolean): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(opening ? 135 : 215, t);
    osc.frequency.exponentialRampToValueAtTime(opening ? 235 : 100, t + 0.44);
    gain.gain.setValueAtTime(0.075, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.46);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 440;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.48);
  }

  private playMetalBang(intensity: number): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115 * intensity, t);
    osc.frequency.exponentialRampToValueAtTime(30, t + 0.3);
    gain.gain.setValueAtTime(0.28 * Math.min(1.2, intensity), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.34);
    this.playNoiseBurst(0.2, 920, 0.16 * intensity);
  }

  private playNoiseBurst(duration: number, freq: number, volume: number): void {
    if (!this.ctx || !this.masterGain) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start();
  }

  private playMonsterStep(heavy: boolean): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 64 : 150, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + (heavy ? 0.16 : 0.08));
    gain.gain.setValueAtTime(heavy ? 0.12 : 0.055, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.17 : 0.09));
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  private playElevatorChime(): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, t);
    osc.frequency.setValueAtTime(440, t + 0.14);
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.56);
  }

  private playPowerDown(): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.6);
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.63);
  }

  private playBreath(vol: number): void {
    this.playNoiseBurst(0.48, 500, vol);
  }

  private playHurt(): void {
    if (!this.ctx || !this.masterGain) return;
    this.playNoiseBurst(0.16, 320, 0.24);
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.22);
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.25);
  }

  private playScreech(low: boolean): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(low ? 120 : 490, t);
    osc.frequency.exponentialRampToValueAtTime(low ? 74 : 280, t + 0.45);
    gain.gain.setValueAtTime(0.095, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.5);
  }

  private playScreamer(): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(640, t);
    osc1.frequency.exponentialRampToValueAtTime(190, t + 0.42);
    osc2.frequency.setValueAtTime(675, t);
    osc2.frequency.exponentialRampToValueAtTime(175, t + 0.42);
    gain.gain.setValueAtTime(0.22, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.46);
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.masterGain);
    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + 0.48);
    osc2.stop(t + 0.48);
    this.playNoiseBurst(0.28, 1200, 0.2);
  }

  private playSurvivorCue(relieved: boolean): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(relieved ? 392 : 523, t);
    osc.frequency.linearRampToValueAtTime(relieved ? 523 : 415, t + 0.22);
    gain.gain.setValueAtTime(0.075, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  private playPickup(): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.setValueAtTime(780, t + 0.07);
    gain.gain.setValueAtTime(0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.21);
  }

  private playGunshot(): void {
    this.playNoiseBurst(0.14, 1450, 0.25);
  }

  private playSpark(): void {
    this.playNoiseBurst(0.09, 2600, 0.1);
  }

  private playRandomCreepyCue(): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const startF = 160 + Math.random() * 140;
    osc.frequency.setValueAtTime(startF, t);
    osc.frequency.exponentialRampToValueAtTime(startF * 0.65, t + 0.9);
    gain.gain.setValueAtTime(0.03, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.95);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 1.0);
  }

  private playVictory(): void {
    if (!this.ctx || !this.masterGain) return;
    const notes = [392, 493.88, 587.33, 783.99];
    const t = this.ctx.currentTime;
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + i * 0.12);
      gain.gain.setValueAtTime(0.09, t + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.12 + 0.45);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t + i * 0.12);
      osc.stop(t + i * 0.12 + 0.48);
    });
  }

  private playDefeat(): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(36, t + 1.1);
    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 1.15);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 1.2);
  }

  private playPhoneRing(): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, t);
    lfo.frequency.setValueAtTime(22, t);
    lfoGain.gain.setValueAtTime(160, t);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    gain.gain.setValueAtTime(0.045, t);
    gain.gain.setValueAtTime(0.045, t + 0.45);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
    osc.connect(gain);
    gain.connect(this.masterGain);
    lfo.start(t);
    osc.start(t);
    lfo.stop(t + 0.54);
    osc.stop(t + 0.54);
  }

  private playLoreCollect(isTapeOrPhone: boolean): void {
    this.playNoiseBurst(isTapeOrPhone ? 0.12 : 0.09, isTapeOrPhone ? 1600 : 2400, 0.07);
    this.playPickup();
  }

  private playAnomalyCue(): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(310, t);
    osc.frequency.exponentialRampToValueAtTime(118, t + 0.85);
    gain.gain.setValueAtTime(0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.92);
  }

  private playDispatcherStatic(): void {
    this.playNoiseBurst(0.28, 1300, 0.085);
  }

  private playChapterTransition(): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(92, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.8);
    gain.gain.setValueAtTime(0.085, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.88);
  }
}

'use client';

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type CSSProperties } from 'react';
import { Icon } from '@/components/ui/icon';

type TimerSettings = {
  rounds: number;
  warmupSeconds: number;
  roundMinutes: number;
  restSeconds: number;
};

type TimerPhase = 'ready' | 'warmup' | 'round' | 'rest' | 'complete';

const INITIAL_SETTINGS: TimerSettings = {
  rounds: 3,
  warmupSeconds: 30,
  roundMinutes: 3,
  restSeconds: 60,
};

const PHASE_LABELS: Record<TimerPhase, string> = {
  ready: 'READY WHEN YOU ARE',
  warmup: 'GET READY',
  round: 'ROUND IN PROGRESS',
  rest: 'TAKE YOUR REST',
  complete: 'SESSION COMPLETE',
};

function formatTime(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes === 0) return `${seconds} sec`;
  if (seconds === 0) return `${minutes} min`;
  return `${minutes} min ${seconds} sec`;
}

function clampNumber(value: string, minimum: number, maximum: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return minimum;
  return Math.min(maximum, Math.max(minimum, Math.floor(parsed)));
}

export function RoundTimer() {
  const [settings, setSettings] = useState(INITIAL_SETTINGS);
  const [phase, setPhase] = useState<TimerPhase>('ready');
  const [roundNumber, setRoundNumber] = useState(1);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [bellsEnabled, setBellsEnabled] = useState(true);

  const phaseRef = useRef<TimerPhase>('ready');
  const roundRef = useRef(1);
  const settingsRef = useRef(settings);
  const deadlineRef = useRef(0);
  const durationRef = useRef(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioOutputRef = useRef<AudioNode | null>(null);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => () => {
    if (audioContextRef.current) void audioContextRef.current.close();
  }, []);

  const setCurrentPhase = useCallback((nextPhase: TimerPhase) => {
    phaseRef.current = nextPhase;
    setPhase(nextPhase);
  }, []);

  const prepareAudio = useCallback(() => {
    if (typeof window === 'undefined' || !window.AudioContext) return;

    const context = audioContextRef.current ?? new window.AudioContext();
    audioContextRef.current = context;
    if (!audioOutputRef.current) {
      const compressor = context.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, context.currentTime);
      compressor.knee.setValueAtTime(12, context.currentTime);
      compressor.ratio.setValueAtTime(8, context.currentTime);
      compressor.attack.setValueAtTime(0.003, context.currentTime);
      compressor.release.setValueAtTime(0.28, context.currentTime);
      const masterGain = context.createGain();
      masterGain.gain.setValueAtTime(0.95, context.currentTime);
      compressor.connect(masterGain);
      masterGain.connect(context.destination);
      audioOutputRef.current = compressor;
    }
    if (context.state === 'suspended') void context.resume();
  }, []);

  const playBell = useCallback((count: 1 | 2, preview = false) => {
    if ((!bellsEnabled && !preview) || typeof window === 'undefined') return;
    prepareAudio();

    const context = audioContextRef.current;
    const output = audioOutputRef.current;
    if (!context || !output) return;

    const startAt = context.currentTime + 0.025;
    const partials = [
      { frequency: 520, gain: 0.24, decay: 1.35 },
      { frequency: 1046, gain: 0.18, decay: 1.05 },
      { frequency: 1572, gain: 0.14, decay: 0.82 },
      { frequency: 2088, gain: 0.1, decay: 0.68 },
      { frequency: 2638, gain: 0.075, decay: 0.52 },
      { frequency: 3185, gain: 0.05, decay: 0.42 },
    ];

    for (let index = 0; index < count; index += 1) {
      const strikeAt = startAt + index * 0.72;

      for (const partial of partials) {
        const oscillator = context.createOscillator();
        const partialGain = context.createGain();
        const peak = partial.gain / partials.length * 5;
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(partial.frequency * 1.012, strikeAt);
        oscillator.frequency.exponentialRampToValueAtTime(
          partial.frequency,
          strikeAt + 0.035,
        );
        partialGain.gain.setValueAtTime(0.0001, strikeAt);
        partialGain.gain.exponentialRampToValueAtTime(peak, strikeAt + 0.008);
        partialGain.gain.exponentialRampToValueAtTime(
          0.0001,
          strikeAt + partial.decay,
        );
        oscillator.connect(partialGain);
        partialGain.connect(output);
        oscillator.start(strikeAt);
        oscillator.stop(strikeAt + partial.decay + 0.02);
      }

      const transientLength = Math.floor(context.sampleRate * 0.045);
      const transientBuffer = context.createBuffer(
        1,
        transientLength,
        context.sampleRate,
      );
      const transientData = transientBuffer.getChannelData(0);
      for (let sample = 0; sample < transientLength; sample += 1) {
        transientData[sample] = (Math.random() * 2 - 1) * (1 - sample / transientLength);
      }

      const transient = context.createBufferSource();
      const transientFilter = context.createBiquadFilter();
      const transientGain = context.createGain();
      transient.buffer = transientBuffer;
      transientFilter.type = 'highpass';
      transientFilter.frequency.setValueAtTime(1800, strikeAt);
      transientGain.gain.setValueAtTime(0.2, strikeAt);
      transientGain.gain.exponentialRampToValueAtTime(0.0001, strikeAt + 0.045);
      transient.connect(transientFilter);
      transientFilter.connect(transientGain);
      transientGain.connect(output);
      transient.start(strikeAt);
    }
  }, [bellsEnabled, prepareAudio]);

  const startSegment = useCallback((nextPhase: TimerPhase, nextRound: number, seconds: number, startAt: number) => {
    durationRef.current = seconds;
    deadlineRef.current = startAt + seconds * 1000;
    roundRef.current = nextRound;
    setRoundNumber(nextRound);
    setRemainingSeconds(seconds);
    setCurrentPhase(nextPhase);
    setIsRunning(true);
    setIsPaused(false);
  }, [setCurrentPhase]);

  const advancePhase = useCallback((startAt: number) => {
    const currentSettings = settingsRef.current;
    const currentRound = roundRef.current;
    const roundSeconds = currentSettings.roundMinutes * 60;

    if (phaseRef.current === 'warmup') {
      playBell(1);
      startSegment('round', 1, roundSeconds, startAt);
      return;
    }

    if (phaseRef.current === 'round') {
      playBell(2);
      if (currentRound >= currentSettings.rounds) {
        deadlineRef.current = 0;
        durationRef.current = 0;
        setCurrentPhase('complete');
        setRemainingSeconds(0);
        setIsRunning(false);
        setIsPaused(false);
        return;
      }

      if (currentSettings.restSeconds > 0) {
        startSegment('rest', currentRound, currentSettings.restSeconds, startAt);
      } else {
        playBell(1);
        startSegment('round', currentRound + 1, roundSeconds, startAt);
      }
      return;
    }

    if (phaseRef.current === 'rest') {
      playBell(1);
      startSegment('round', currentRound + 1, roundSeconds, startAt);
    }
  }, [playBell, setCurrentPhase, startSegment]);

  useEffect(() => {
    if (!isRunning) return undefined;

    const tick = () => {
      let endAt = deadlineRef.current;
      let transitions = 0;

      while (
        endAt > 0 &&
        Date.now() >= endAt &&
        phaseRef.current !== 'complete' &&
        transitions < 50
      ) {
        advancePhase(endAt);
        endAt = deadlineRef.current;
        transitions += 1;
      }

      if (phaseRef.current !== 'complete' && deadlineRef.current > 0) {
        setRemainingSeconds(Math.max(0, (deadlineRef.current - Date.now()) / 1000));
      }
    };

    tick();
    const intervalId = window.setInterval(tick, 100);
    return () => window.clearInterval(intervalId);
  }, [advancePhase, isRunning]);

  function updateSetting(
    key: keyof TimerSettings,
    event: ChangeEvent<HTMLInputElement>,
    minimum: number,
    maximum: number,
  ) {
    setSettings((current) => ({
      ...current,
      [key]: clampNumber(event.target.value, minimum, maximum),
    }));
  }

  function startWorkout() {
    const startAt = Date.now();
    prepareAudio();
    if (settings.warmupSeconds > 0) {
      startSegment('warmup', 1, settings.warmupSeconds, startAt);
    } else {
      playBell(1);
      startSegment('round', 1, settings.roundMinutes * 60, startAt);
    }
  }

  function toggleBells() {
    const shouldEnable = !bellsEnabled;
    setBellsEnabled(shouldEnable);
    if (shouldEnable) prepareAudio();
  }

  function pauseWorkout() {
    const remaining = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000));
    deadlineRef.current = 0;
    setRemainingSeconds(remaining);
    setIsRunning(false);
    setIsPaused(true);
  }

  function resumeWorkout() {
    deadlineRef.current = Date.now() + remainingSeconds * 1000;
    setIsRunning(true);
    setIsPaused(false);
  }

  function resetWorkout() {
    deadlineRef.current = 0;
    durationRef.current = 0;
    roundRef.current = 1;
    setCurrentPhase('ready');
    setRoundNumber(1);
    setRemainingSeconds(0);
    setIsRunning(false);
    setIsPaused(false);
  }

  function skipPhase() {
    advancePhase(Date.now());
  }

  const totalWorkoutSeconds =
    settings.warmupSeconds +
    settings.rounds * settings.roundMinutes * 60 +
    Math.max(0, settings.rounds - 1) * settings.restSeconds;
  const progress = durationRef.current > 0
    ? Math.max(0, Math.min(100, (remainingSeconds / durationRef.current) * 100))
    : 100;
  const ringStyle = { '--timer-progress': `${progress}%` } as CSSProperties;
  const settingsDisabled = phase !== 'ready' && phase !== 'complete';
  const hasActiveSegment = phase === 'warmup' || phase === 'round' || phase === 'rest';

  return (
    <div className="round-timer-layout">
      <section className="timer-settings-card">
        <div className="timer-section-heading">
          <div>
            <span className="eyebrow">YOUR SESSION</span>
            <h2>Build your rounds.</h2>
          </div>
          <span className="timer-settings-icon"><Icon name="timer" size={18} /></span>
        </div>

        <div className="timer-fields">
          <label className="timer-field">
            <span>Number of rounds</span>
            <span className="timer-input-wrap">
              <input
                disabled={settingsDisabled}
                max={20}
                min={1}
                onChange={(event) => updateSetting('rounds', event, 1, 20)}
                type="number"
                value={settings.rounds}
              />
              <small>rounds</small>
            </span>
          </label>
          <label className="timer-field">
            <span>Warm-up</span>
            <span className="timer-input-wrap">
              <input
                disabled={settingsDisabled}
                max={300}
                min={0}
                onChange={(event) => updateSetting('warmupSeconds', event, 0, 300)}
                type="number"
                value={settings.warmupSeconds}
              />
              <small>seconds</small>
            </span>
          </label>
          <label className="timer-field">
            <span>Round length</span>
            <span className="timer-input-wrap">
              <input
                disabled={settingsDisabled}
                max={10}
                min={1}
                onChange={(event) => updateSetting('roundMinutes', event, 1, 10)}
                type="number"
                value={settings.roundMinutes}
              />
              <small>minutes</small>
            </span>
          </label>
          <label className="timer-field">
            <span>Rest between rounds</span>
            <span className="timer-input-wrap">
              <input
                disabled={settingsDisabled}
                max={300}
                min={0}
                onChange={(event) => updateSetting('restSeconds', event, 0, 300)}
                type="number"
                value={settings.restSeconds}
              />
              <small>seconds</small>
            </span>
          </label>
        </div>

        <div className="timer-workout-total">
          <span>Total workout time</span>
          <strong>{formatDuration(totalWorkoutSeconds)}</strong>
        </div>

        <div className="timer-bell-setting">
          <span className="timer-bell-copy">
            <Icon name="activity" size={17} />
            <span><strong>Round bells</strong><small>Audio cues at phase changes</small></span>
          </span>
          <span className="timer-bell-actions">
            <button
              className="timer-test-bell"
              onClick={() => playBell(1, true)}
              type="button"
            >
              Test bell
            </button>
            <button
              aria-checked={bellsEnabled}
              aria-label="Round bells"
              className={`timer-toggle${bellsEnabled ? ' timer-toggle-on' : ''}`}
              onClick={toggleBells}
              role="switch"
              type="button"
            >
              <span />
            </button>
          </span>
        </div>
      </section>

      <section className={`timer-display-card timer-phase-${phase}`} aria-live="polite">
        <div className="timer-display-top">
          <span>{PHASE_LABELS[phase]}</span>
          <strong>
            {phase === 'warmup'
              ? 'WARM-UP'
              : phase === 'rest'
                ? 'REST'
                : phase === 'complete'
                  ? 'DONE'
                  : `ROUND ${Math.min(roundNumber, settings.rounds)} / ${settings.rounds}`}
          </strong>
        </div>

        <div className="timer-clock" style={ringStyle}>
          <div className="timer-clock-inner">
            {phase === 'ready' ? formatTime(settings.warmupSeconds || settings.roundMinutes * 60) : formatTime(remainingSeconds)}
          </div>
        </div>

        <div className="timer-phase-caption">
          <h2>
            {phase === 'ready'
              ? 'Ready to work?'
              : phase === 'warmup'
                ? 'Get in position.'
                : phase === 'round'
                  ? `Round ${roundNumber}`
                  : phase === 'rest'
                    ? 'Catch your breath.'
                    : 'That’s a wrap.'}
          </h2>
          <p>
            {phase === 'ready'
              ? `${settings.rounds} rounds · ${settings.roundMinutes} min work · ${settings.restSeconds}s rest`
              : phase === 'complete'
                ? `${settings.rounds} round${settings.rounds === 1 ? '' : 's'} complete. Great work.`
                : phase === 'rest'
                  ? `Rest before round ${roundNumber + 1}`
                  : phase === 'warmup'
                    ? 'The first bell starts your first round.'
                    : 'Stay sharp and bring your hands back to guard.'}
          </p>
        </div>

        <div className="timer-controls">
          {phase === 'ready' || phase === 'complete' ? (
            <button className="button timer-start-button" onClick={startWorkout} type="button">
              <Icon name="play" size={17} /> {phase === 'complete' ? 'Start another session' : 'Start timer'}
            </button>
          ) : (
            <>
              <button
                className="button timer-control-button"
                onClick={isPaused ? resumeWorkout : pauseWorkout}
                type="button"
              >
                <Icon name={isPaused ? 'play' : 'pause'} size={17} />
                {isPaused ? 'Resume' : 'Pause'}
              </button>
              <button
                aria-label="Skip current phase"
                className="button timer-skip-button"
                disabled={!isRunning}
                onClick={skipPhase}
                title="Skip current phase"
                type="button"
              >
                <Icon name="arrowRight" size={17} />
              </button>
              <button className="button timer-reset-button" onClick={resetWorkout} type="button">
                Reset
              </button>
            </>
          )}
          {phase === 'complete' && (
            <button className="button timer-reset-button" onClick={resetWorkout} type="button">
              Edit session
            </button>
          )}
        </div>

        {hasActiveSegment && (
          <div className="timer-progress-track" aria-hidden="true">
            <span style={{ width: `${100 - progress}%` }} />
          </div>
        )}
      </section>
    </div>
  );
}

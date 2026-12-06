'use client';

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Icon } from '@/components/ui/icon';
import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import {
  ARM_LANDMARK_INDICES,
  STANCE_ANALYZER_CONFIG,
  type BoxingSide,
} from '@/constants';

type Analysis = {
  title: string;
  summary: string;
  metrics: string[];
};

type PunchType = 'JAB' | 'CROSS' | 'HOOK' | 'UPPERCUT' | 'UNKNOWN';

type PunchEvent = {
  type: PunchType;
  side: BoxingSide;
  time: number;
  confidence: 'higher' | 'moderate';
};

function isVisible(landmark: NormalizedLandmark | undefined) {
  return landmark !== undefined && (landmark.visibility ?? 1) >= STANCE_ANALYZER_CONFIG.minLandmarkVisibility;
}

function distance3d(a: NormalizedLandmark, b: NormalizedLandmark) {
  return Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0));
}

function getAngle(a: NormalizedLandmark, b: NormalizedLandmark, c: NormalizedLandmark) {
  const radians = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  const degrees = Math.abs((radians * 180) / Math.PI);
  return degrees > 180 ? 360 - degrees : degrees;
}

function classifyPosture(landmarks: NormalizedLandmark[]) {
  if (![23, 24, 25, 26, 27, 28].every((index) => isVisible(landmarks[index]))) {
    return 'Full-body posture unclear';
  }
  const leftKneeAngle = getAngle(landmarks[23], landmarks[25], landmarks[27]);
  const rightKneeAngle = getAngle(landmarks[24], landmarks[26], landmarks[28]);
  const averageKneeAngle = (leftKneeAngle + rightKneeAngle) / 2;

  if (averageKneeAngle > 150) return 'Upright posture';
  if (averageKneeAngle < 130) return 'Lowered posture';
  return 'Bent-knee posture';
}

function getHandSnapshot(landmarks: NormalizedLandmark[], side: BoxingSide) {
  const { shoulder, elbow, wrist } = ARM_LANDMARK_INDICES[side];
  if (![0, shoulder, elbow, wrist].every((index) => isVisible(landmarks[index]))) return null;

  const elbowAngle = getAngle(landmarks[shoulder], landmarks[elbow], landmarks[wrist]);
  const shoulderWidth = Math.max(distance3d(landmarks[11], landmarks[12]), 0.08);
  const handNearFace = distance3d(landmarks[wrist], landmarks[0]) / shoulderWidth < 1.25;
  return { elbowAngle, handNearFace };
}

function findLeadSide(landmarks: NormalizedLandmark[]) {
  if (![27, 28].every((index) => isVisible(landmarks[index]))) return null;
  const leftDepth = landmarks[27].z ?? 0;
  const rightDepth = landmarks[28].z ?? 0;
  const shoulderWidth = distance3d(landmarks[11], landmarks[12]);
  if (Math.abs(leftDepth - rightDepth) < Math.max(0.035, shoulderWidth * 0.08)) return null;
  return leftDepth < rightDepth ? 'left' : 'right';
}

function getPunchEvents(
  observations: { time: number; landmarks: NormalizedLandmark[] }[],
): PunchEvent[] {
  if (observations.length < 4) return [];
  const events: PunchEvent[] = [];

  for (const side of ['left', 'right'] as const) {
    const { shoulder, elbow, wrist } = ARM_LANDMARK_INDICES[side];
    const valid = observations.map(({ time, landmarks }) => {
      const shoulderPoint = landmarks[shoulder];
      const wristPoint = landmarks[wrist];
      const elbowPoint = landmarks[elbow];
      const face = landmarks[0];
      const shoulderWidth = distance3d(landmarks[11], landmarks[12]);
      const visible = [shoulderPoint, elbowPoint, wristPoint, face, landmarks[11], landmarks[12]]
        .every(isVisible);

      return {
        time,
        landmarks,
        visible,
        scale: Math.max(shoulderWidth, 0.08),
        relative: {
          x: wristPoint.x - shoulderPoint.x,
          y: wristPoint.y - shoulderPoint.y,
          z: (wristPoint.z ?? 0) - (shoulderPoint.z ?? 0),
        },
        faceDistance: distance3d(wristPoint, face),
      };
    });

    let lastEventTime = -Infinity;
    for (let start = 0; start < valid.length - 3; start += 1) {
      const beginning = valid[start];
      if (!beginning.visible || beginning.faceDistance > beginning.scale * 1.5) continue;

      let peak = -1;
      let peakDistance = 0;
      for (let index = start + 1; index < valid.length; index += 1) {
        const frame = valid[index];
        if (frame.time - beginning.time > 0.9) break;
        if (!frame.visible) continue;
        const dx = (frame.relative.x - beginning.relative.x) / beginning.scale;
        const dy = (frame.relative.y - beginning.relative.y) / beginning.scale;
        const dz = (frame.relative.z - beginning.relative.z) / beginning.scale;
        const displacement = Math.hypot(dx, dy, dz);
        if (displacement > peakDistance) {
          peakDistance = displacement;
          peak = index;
        }
      }

      if (peak < 0 || peakDistance < 0.65) continue;
      const striking = valid[peak];
      let recovered = false;
      for (let index = peak + 1; index < valid.length; index += 1) {
        const frame = valid[index];
        if (frame.time - striking.time > 1.2) break;
        const returnDistance = Math.hypot(
          frame.relative.x - beginning.relative.x,
          frame.relative.y - beginning.relative.y,
          frame.relative.z - beginning.relative.z,
        );
        if (frame.visible && frame.faceDistance < frame.scale * 1.65 && returnDistance < beginning.scale * 0.85) {
          recovered = true;
          break;
        }
      }
      if (!recovered) continue;

      const dx = (striking.relative.x - beginning.relative.x) / beginning.scale;
      const dy = (striking.relative.y - beginning.relative.y) / beginning.scale;
      const dz = (striking.relative.z - beginning.relative.z) / beginning.scale;
      const horizontalTravel = Math.hypot(dx, dz);
      const startAngle = getAngle(
        beginning.landmarks[shoulder],
        beginning.landmarks[elbow],
        beginning.landmarks[wrist],
      );
      const peakAngle = getAngle(
        striking.landmarks[shoulder],
        striking.landmarks[elbow],
        striking.landmarks[wrist],
      );
      const shoulderTwistChange = Math.abs(
        (striking.landmarks[11].z - striking.landmarks[12].z)
          - (beginning.landmarks[11].z - beginning.landmarks[12].z),
      );
      const hipsVisible = isVisible(beginning.landmarks[23])
        && isVisible(beginning.landmarks[24])
        && isVisible(striking.landmarks[23])
        && isVisible(striking.landmarks[24]);
      const hipTwistChange = hipsVisible
        ? Math.abs(
          (striking.landmarks[23].z - striking.landmarks[24].z)
            - (beginning.landmarks[23].z - beginning.landmarks[24].z),
        )
        : 0;
      const torsoTurn = shoulderTwistChange + hipTwistChange * 0.5;
      const extendsArm = peakAngle >= 145 && peakAngle - startAngle >= 10;

      let type: PunchType = 'UNKNOWN';
      if (-dy > Math.max(horizontalTravel * 0.9, 0.35) && peakAngle >= 65 && peakAngle <= 160) {
        type = 'UPPERCUT';
      } else if (extendsArm) {
        const leadSide = findLeadSide(beginning.landmarks);
        type = leadSide ? (side === leadSide ? 'JAB' : 'CROSS') : 'UNKNOWN';
      } else if (horizontalTravel > Math.abs(dy) * 1.15 && peakAngle >= 75 && peakAngle <= 150) {
        type = 'HOOK';
      }

      if (striking.time - lastEventTime >= 0.45) {
        events.push({
          type,
          side,
          time: striking.time,
          confidence: peakDistance >= 0.9
            && (type === 'JAB' || type === 'UPPERCUT' || torsoTurn >= 0.04)
            ? 'higher'
            : 'moderate',
        });
        lastEventTime = striking.time;
      }
    }
  }

  return events.sort((a, b) => a.time - b.time);
}

async function initializeModel(mode: 'IMAGE' | 'VIDEO') {
  const configResponse = await fetch('/api/runtime-config', { cache: 'no-store' });
  const configBody: unknown = await configResponse.json();
  if (!configResponse.ok) {
    const message = typeof configBody === 'object'
      && configBody !== null
      && 'message' in configBody
      && typeof configBody.message === 'string'
      ? configBody.message
      : 'Unable to load MediaPipe configuration.';
    throw new Error(message);
  }

  if (
    typeof configBody !== 'object'
    || configBody === null
    || !('mediaPipeWasmUrl' in configBody)
    || typeof configBody.mediaPipeWasmUrl !== 'string'
    || !('mediaPipeModelUrl' in configBody)
    || typeof configBody.mediaPipeModelUrl !== 'string'
  ) {
    throw new Error('The MediaPipe configuration response is invalid.');
  }

  const { mediaPipeWasmUrl, mediaPipeModelUrl } = configBody;
  const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
  const vision = await FilesetResolver.forVisionTasks(mediaPipeWasmUrl);
  return PoseLandmarker.createFromOptions(vision, {
    baseOptions: { modelAssetPath: mediaPipeModelUrl, delegate: 'CPU' },
    runningMode: mode,
    numPoses: 1,
  });
}

function seekTo(video: HTMLVideoElement, time: number) {
  if (Math.abs(video.currentTime - time) < 0.001) return Promise.resolve();

  return new Promise<void>((resolve, reject) => {
    const cleanup = () => {
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('error', onError);
    };
    const onSeeked = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error('The video could not be decoded. Try exporting it as MP4.'));
    };

    video.addEventListener('seeked', onSeeked);
    video.addEventListener('error', onError);
    video.currentTime = time;
  });
}

export function StanceAnalyzer() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [mediaReady, setMediaReady] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState('');
  const imageRef = useRef<HTMLImageElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef('');

  useEffect(() => () => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
  }, []);

  function chooseFile(nextFile: File | undefined) {
    setAnalysis(null);
    setError('');
    setProgress(null);
    setMediaReady(false);
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = '';
    setPreviewUrl('');

    if (!nextFile) return;
    if (!nextFile.type.startsWith('image/') && !nextFile.type.startsWith('video/')) {
      setFile(null);
      setError('Choose an image or video file to get started.');
      return;
    }
    if (nextFile.size > STANCE_ANALYZER_CONFIG.maxFileSizeBytes) {
      setFile(null);
      setError('This file is over 100 MB. Choose a smaller image or video.');
      return;
    }

    const nextUrl = URL.createObjectURL(nextFile);
    previewUrlRef.current = nextUrl;
    setPreviewUrl(nextUrl);
    setFile(nextFile);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    chooseFile(event.target.files?.[0]);
    event.target.value = '';
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    chooseFile(event.dataTransfer.files[0]);
  }

  function clearFile() {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = '';
    setFile(null);
    setPreviewUrl('');
    setMediaReady(false);
    setAnalysis(null);
    setError('');
    setProgress(null);
  }

  function handleVideoMetadata() {
    const video = videoRef.current;
    if (!video) return;
    if (!Number.isFinite(video.duration) || video.duration <= 0) {
      setError('This video has no readable duration. Try another clip.');
      return;
    }
    if (video.duration > STANCE_ANALYZER_CONFIG.maxVideoDurationSeconds) {
      setError('Choose a clip that is 2 minutes or shorter.');
      return;
    }
    setMediaReady(true);
  }

  async function analyzeImage() {
    const image = imageRef.current;
    if (!image) throw new Error('The image preview is not ready yet.');

    const landmarker = await initializeModel('IMAGE');
    try {
      const result = landmarker.detect(image);
      if (result.landmarks.length === 0) {
        setAnalysis({
          title: 'No pose detected',
          summary: 'I could not find a reliable body pose in this frame, so I cannot assess your stance or arm position. Try a brighter photo with your shoulders, hands, hips, and legs visible.',
          metrics: [],
        });
        return;
      }

      const landmarks = result.landmarks[0];
      const leftHand = getHandSnapshot(landmarks, 'left');
      const rightHand = getHandSnapshot(landmarks, 'right');
      const handReadout = (label: string, snapshot: ReturnType<typeof getHandSnapshot>) => snapshot
        ? `${label} arm: ${Math.round(snapshot.elbowAngle)}° elbow; ${snapshot.handNearFace ? 'hand near face' : 'hand away from face'}`
        : `${label} arm landmarks partly obscured`;
      const handsNearFace = [leftHand, rightHand].filter((hand) => hand?.handNearFace).length;
      const posture = classifyPosture(landmarks);

      setAnalysis({
        title: 'Boxing pose snapshot — punch UNKNOWN',
        summary: `This still suggests ${posture.toLowerCase()}${handsNearFace === 2 ? ', with both hands held near the face' : handsNearFace === 1 ? ', with one hand near the face' : ', with neither hand clearly near the face'}. A photo has no movement direction or recovery phase, so it cannot reliably distinguish a jab, cross, hook, or uppercut. Treat this as a position check, not a punch prediction.`,
        metrics: [
          '1 pose analyzed · single-frame assessment',
          handReadout('Left', leftHand),
          handReadout('Right', rightHand),
          [23, 25, 27, 24, 26, 28].every((index) => isVisible(landmarks[index]))
            ? `Knee angles: left ${Math.round(getAngle(landmarks[23], landmarks[25], landmarks[27]))}° · right ${Math.round(getAngle(landmarks[24], landmarks[26], landmarks[28]))}°`
            : 'Leg landmarks partly obscured; lower-body estimate is limited',
        ],
      });
    } finally {
      landmarker.close();
    }
  }

  async function analyzeVideo() {
    const video = videoRef.current;
    if (!video) throw new Error('The video preview is not ready yet.');
    if (video.duration > STANCE_ANALYZER_CONFIG.maxVideoDurationSeconds) throw new Error('Choose a clip that is 2 minutes or shorter.');

    const total = Math.ceil((video.duration * 1000) / STANCE_ANALYZER_CONFIG.sampleIntervalMs);
    const observations: { time: number; landmarks: NormalizedLandmark[] }[] = [];
    const landmarker = await initializeModel('VIDEO');

    try {
      video.pause();
      for (let index = 0; index < total; index += 1) {
        const time = Math.min((index * STANCE_ANALYZER_CONFIG.sampleIntervalMs) / 1000, video.duration);
        await seekTo(video, time);
        const result = landmarker.detectForVideo(video, Math.round(time * 1000));
        if (result.landmarks.length > 0) {
          observations.push({ time, landmarks: result.landmarks[0] });
        }
        setProgress({ current: index + 1, total });
      }
    } finally {
      landmarker.close();
    }

    if (observations.length < 4) {
      setAnalysis({
        title: 'Not enough pose information',
        summary: 'There were too few usable pose samples to follow a complete movement. Use a brighter clip with your face, shoulders, elbows, and wrists visible throughout, and keep the camera steady.',
        metrics: [`${observations.length} samples with a visible pose · at least 4 needed`],
      });
      return;
    }

    const events = getPunchEvents(observations);
    const punchCounts = events.reduce<Record<PunchType, number>>((counts, event) => {
      counts[event.type] += 1;
      return counts;
    }, { JAB: 0, CROSS: 0, HOOK: 0, UPPERCUT: 0, UNKNOWN: 0 });
    const detectedPunches = events.filter((event) => event.type !== 'UNKNOWN').length;
    const punchSummary = detectedPunches > 0
      ? `I found ${detectedPunches} punch-like movement${detectedPunches === 1 ? '' : 's'} with a visible extension or arc and a return toward guard. The strongest labels are ${events.filter((event) => event.type !== 'UNKNOWN').map((event) => `${event.type.toLowerCase()} (${event.side}, ${event.confidence} confidence)`).join(', ')}. These are pose-based estimates, not a trained boxing classifier.`
      : punchCounts.UNKNOWN > 0
        ? `I found ${punchCounts.UNKNOWN} arm movement${punchCounts.UNKNOWN === 1 ? '' : 's'} with punch-like travel and recovery, but the available pose does not support a reliable jab, cross, hook, or uppercut label. They are marked UNKNOWN rather than guessed.`
        : 'No complete punch sequence met the movement, visibility, and recovery checks. You may be holding guard, moving outside the camera plane, or punching too quickly for the sampled frames; this does not prove that no punches occurred.';

    setAnalysis({
      title: detectedPunches > 0 ? `${detectedPunches} punch-like movement${detectedPunches === 1 ? '' : 's'} detected` : 'No confident punch detected',
      summary: `${punchSummary} Punch labels require several consecutive visible samples and a return toward the starting hand position; uncertain straight punches remain UNKNOWN when lead/rear stance cannot be inferred.`,
      metrics: [
        `${observations.length} pose samples analyzed at about ${Math.round(1000 / STANCE_ANALYZER_CONFIG.sampleIntervalMs)} frames per second`,
        `Jab ${punchCounts.JAB} · Cross ${punchCounts.CROSS} · Hook ${punchCounts.HOOK} · Uppercut ${punchCounts.UPPERCUT}`,
        `Unclassified punch-like sequences: ${punchCounts.UNKNOWN}`,
        `${events.filter((event) => event.confidence === 'higher').length} higher-confidence · ${events.filter((event) => event.confidence === 'moderate').length} moderate-confidence detections`,
        'Detection checks wrist travel, elbow angle, landmark visibility, and recovery toward guard',
      ],
    });
  }

  async function handleAnalyze() {
    if (!file || !mediaReady || loading) return;
    setLoading(true);
    setAnalysis(null);
    setError('');
    setProgress(null);

    try {
      if (file.type.startsWith('image/')) await analyzeImage();
      else await analyzeVideo();
    } catch (analysisError) {
      console.error(analysisError);
      setError(analysisError instanceof Error ? analysisError.message : 'Unable to analyze this media. Please try again.');
    } finally {
      setLoading(false);
      setProgress(null);
    }
  }

  const isImage = file?.type.startsWith('image/') ?? false;
  return (
    <div className="stance-layout">
      <section className="stance-card">
        <div className="stance-card-heading">
          <div>
            <span className="eyebrow">YOUR MEDIA</span>
            <h2>Bring your stance into focus.</h2>
          </div>
          <span className="stance-step">01 / UPLOAD</span>
        </div>
        <input
          ref={inputRef}
          accept="image/*,video/*"
          className="visually-hidden"
          onChange={handleFileChange}
          type="file"
        />
        {!file ? (
          <div
            className={`stance-dropzone${dragging ? ' stance-dropzone-active' : ''}`}
            onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDrop={handleDrop}
          >
            <span className="stance-upload-icon"><Icon name="activity" size={23} /></span>
            <strong>Drop a photo or video here</strong>
            <span>or choose a file from your device</span>
            <button className="button button-outline stance-choose-button" onClick={() => inputRef.current?.click()} type="button">
              <Icon name="arrowUpRight" size={15} /> Choose a file
            </button>
            <small>JPG, PNG, MP4 · Up to 100 MB · Videos up to 2 minutes</small>
          </div>
        ) : (
          <div className="stance-preview-wrap">
            <div className="stance-preview">
              {isImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  alt="Selected training image"
                  onLoad={() => setMediaReady(true)}
                  onError={() => setError('The selected image could not be previewed. Try another file.')}
                  ref={imageRef}
                  src={previewUrl}
                />
              ) : (
                <video
                  aria-label="Selected training video"
                  controls
                  muted
                  onError={() => setError('The selected video could not be previewed. Try exporting it as MP4.')}
                  onLoadedMetadata={handleVideoMetadata}
                  ref={videoRef}
                  src={previewUrl}
                />
              )}
              <button aria-label="Remove selected file" className="stance-remove" disabled={loading} onClick={clearFile} type="button">
                <Icon name="x" size={17} />
              </button>
            </div>
            <div className="stance-file-info">
              <span className="stance-file-icon"><Icon name={isImage ? 'activity' : 'play'} size={17} /></span>
              <span className="stance-file-copy"><strong>{file.name}</strong><small>{(file.size / (1024 * 1024)).toFixed(1)} MB · {isImage ? 'Image' : 'Video'}</small></span>
              <span className={`stance-ready${mediaReady ? '' : ' stance-ready-wait'}`}><span className="status-dot status-dot-live" />{mediaReady ? 'Ready' : 'Loading'}</span>
            </div>
          </div>
        )}
        {error && <div className="form-error stance-error" role="alert"><Icon name="activity" size={16} />{error}</div>}
        <div className="stance-action">
          <button className="button button-dark stance-analyze-button" disabled={!file || !mediaReady || loading || Boolean(error)} onClick={handleAnalyze} type="button">
            {loading ? <><span className="loading-dot stance-loading" /> Analyzing your {isImage ? 'image' : 'video'}…</> : <>Analyze my stance <Icon name="arrowRight" size={16} /></>}
          </button>
          {progress && <span className="stance-progress">Frame {progress.current} of {progress.total}</span>}
        </div>
      </section>

      <aside className="stance-side">
        <section className="stance-result-card" aria-live="polite">
          <div className="stance-result-heading"><span className="eyebrow">02 / YOUR READOUT</span><span className="stance-result-mark"><Icon name="activity" size={17} /></span></div>
          {analysis ? (
            <div className="stance-result-content">
              <span className="stance-result-kicker">POSE SNAPSHOT</span>
              <h2>{analysis.title}</h2>
              <p>{analysis.summary}</p>
              {analysis.metrics.length > 0 && <div className="stance-metrics">{analysis.metrics.map((metric) => <span key={metric}><Icon name="check" size={14} />{metric}</span>)}</div>}
            </div>
          ) : (
            <div className="stance-empty-result">
              <span className="stance-empty-lines" aria-hidden="true"><i /><i /><i /></span>
              <h2>Your readout will land here.</h2>
              <p>Upload a clear photo for a pose snapshot or a video to check for jab, cross, hook, and uppercut-like movement.</p>
            </div>
          )}
        </section>
        <section className="stance-note">
          <span className="stance-note-icon"><Icon name="sparkles" size={17} /></span>
          <div><strong>A quick note from your corner</strong><p>Video labels are heuristic estimates from pose landmarks, not a trained boxing model. A side-on or obscured view can hide depth and stance, so unclear movements are left unclassified rather than guessed.</p></div>
        </section>
        <div className="stance-tip"><span className="eyebrow">FOR A CLEARER READ</span><p>Keep your whole body in frame, use steady lighting, and place the camera far enough back to see your feet.</p></div>
      </aside>
    </div>
  );
}

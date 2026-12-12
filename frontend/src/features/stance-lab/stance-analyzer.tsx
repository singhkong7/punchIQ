'use client';

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Icon } from '@/components/ui/icon';
import { STANCE_ANALYZER_CONFIG } from '@/constants';
import {
  analyzeImagePose,
  analyzeVideoPoses,
  type PoseAnalysis,
  type PoseObservation,
} from '@/utils/pose-analysis';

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
  const [analysis, setAnalysis] = useState<PoseAnalysis | null>(null);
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
      setAnalysis(analyzeImagePose(result.landmarks[0]));
    } finally {
      landmarker.close();
    }
  }

  async function analyzeVideo() {
    const video = videoRef.current;
    if (!video) throw new Error('The video preview is not ready yet.');
    if (video.duration > STANCE_ANALYZER_CONFIG.maxVideoDurationSeconds) throw new Error('Choose a clip that is 2 minutes or shorter.');

    const total = Math.ceil((video.duration * 1000) / STANCE_ANALYZER_CONFIG.sampleIntervalMs);
    const observations: PoseObservation[] = [];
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

    setAnalysis(analyzeVideoPoses(observations, STANCE_ANALYZER_CONFIG.sampleIntervalMs));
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
              <p>Upload a clear photo for a pose snapshot or a video to estimate jabs, crosses, head and body hooks, and uppercut-like movement.</p>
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

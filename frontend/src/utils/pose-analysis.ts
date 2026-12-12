
import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import {
  ARM_LANDMARK_INDICES,
  STANCE_ANALYZER_CONFIG,
  type BoxingSide,
} from '@/constants';

export type PoseObservation = {
  time: number;
  landmarks: NormalizedLandmark[];
};

export type PunchType =
  | 'JAB'
  | 'CROSS'
  | 'STRAIGHT'
  | 'HOOK'
  | 'BODY_HOOK'
  | 'UPPERCUT'
  | 'UNKNOWN';

const PUNCH_LABELS: Record<Exclude<PunchType, 'UNKNOWN'>, string> = {
  JAB: 'jab',
  CROSS: 'cross',
  STRAIGHT: 'straight punch',
  HOOK: 'head hook',
  BODY_HOOK: 'body hook',
  UPPERCUT: 'uppercut',
};

function getPunchLabel(type: PunchType): string {
  return type === 'UNKNOWN' ? 'unknown punch' : PUNCH_LABELS[type];
}

function pluralizePunchLabel(type: PunchType, count: number): string {
  const label = getPunchLabel(type);
  if (count === 1) return label;
  if (type === 'CROSS') return 'crosses';
  if (type === 'STRAIGHT') return 'straight punches';
  return `${label}s`;
}

export type PunchEvent = {
  type: PunchType;
  side: BoxingSide;
  time: number;
  confidence: 'higher' | 'moderate';
};

export type PoseAnalysis = {
  title: string;
  summary: string;
  metrics: string[];
};

function isVisible(landmark: NormalizedLandmark | undefined): boolean {
  if (!landmark) return false;

  const visibility = landmark.visibility ?? landmark.presence ?? 1;
  return visibility >= STANCE_ANALYZER_CONFIG.minLandmarkVisibility;
}

function distance3d(a: NormalizedLandmark, b: NormalizedLandmark): number {
  const dz = (a.z ?? 0) - (b.z ?? 0);
  return Math.hypot(a.x - b.x, a.y - b.y, dz);
}

function getAngle(
  first: NormalizedLandmark,
  middle: NormalizedLandmark,
  last: NormalizedLandmark,
): number {
  const firstVector = {
    x: first.x - middle.x,
    y: first.y - middle.y,
  };
  const lastVector = {
    x: last.x - middle.x,
    y: last.y - middle.y,
  };
  const firstLength = Math.hypot(firstVector.x, firstVector.y);
  const lastLength = Math.hypot(lastVector.x, lastVector.y);

  if (firstLength < 0.0001 || lastLength < 0.0001) return 0;

  const cosine =
    (firstVector.x * lastVector.x + firstVector.y * lastVector.y) /
    (firstLength * lastLength);
  return (Math.acos(Math.max(-1, Math.min(1, cosine))) * 180) / Math.PI;
}

export function findLeadSide(landmarks: NormalizedLandmark[]): BoxingSide | null {
  if (
    ![11, 12, 27, 28, 31, 32].every((index) => isVisible(landmarks[index]))
  ) {
    return null;
  }

  const leftDepth =
    (landmarks[27].z ?? 0) * 0.5 +
    (landmarks[31].z ?? 0) * 0.5;

  const rightDepth =
    (landmarks[28].z ?? 0) * 0.5 +
    (landmarks[32].z ?? 0) * 0.5;

  const shoulderWidth = Math.max(
    distance3d(landmarks[11], landmarks[12]),
    0.08,
  );

  if (
    Math.abs(leftDepth - rightDepth) <
    Math.max(0.035, shoulderWidth * 0.08)
  ) {
    return null;
  }

  return leftDepth < rightDepth ? 'left' : 'right';
}

type PunchFrame = {
  time: number;
  landmarks: NormalizedLandmark[];
  scale: number;
  x: number;
  y: number;
  z: number;
  faceDistance: number;
  elbowAngle: number;
};

function getPunchFrame(
  observation: PoseObservation,
  side: BoxingSide,
): PunchFrame | null {
  const { shoulder, elbow, wrist } = ARM_LANDMARK_INDICES[side];
  const landmarks = observation.landmarks;

  if (
    ![0, 11, 12, shoulder, elbow, wrist].every((index) =>
      isVisible(landmarks[index]),
    )
  ) {
    return null;
  }

  const shoulderPoint = landmarks[shoulder];
  const elbowPoint = landmarks[elbow];
  const wristPoint = landmarks[wrist];
  const shoulderWidth = Math.max(
    distance3d(landmarks[11], landmarks[12]),
    0.08,
  );

  return {
    time: observation.time,
    landmarks,
    scale: shoulderWidth,
    x: (wristPoint.x - shoulderPoint.x) / shoulderWidth,
    y: (wristPoint.y - shoulderPoint.y) / shoulderWidth,
    z: ((wristPoint.z ?? 0) - (shoulderPoint.z ?? 0)) / shoulderWidth,
    faceDistance: distance3d(wristPoint, landmarks[0]) / shoulderWidth,
    elbowAngle: getAngle(shoulderPoint, elbowPoint, wristPoint),
  };
}

function getPunchMovement(start: PunchFrame, peak: PunchFrame) {
  const dx = peak.x - start.x;
  const dy = peak.y - start.y;
  const dz = peak.z - start.z;

  return {
    lateral: Math.abs(dx),
    vertical: Math.abs(dy),
    total: Math.hypot(dx, dy, dz),
  };
}

function getPunchRotation(start: PunchFrame, peak: PunchFrame) {
  const startLandmarks = start.landmarks;
  const peakLandmarks = peak.landmarks;

  const shoulderRotation =
    Math.abs(
      (peakLandmarks[11].z - peakLandmarks[12].z) -
      (startLandmarks[11].z - startLandmarks[12].z),
    ) / start.scale;

  let hipRotation = 0;

  if (
    [23, 24].every(
      (index) =>
        isVisible(startLandmarks[index]) &&
        isVisible(peakLandmarks[index]),
    )
  ) {
    hipRotation =
      Math.abs(
        (peakLandmarks[23].z - peakLandmarks[24].z) -
        (startLandmarks[23].z - startLandmarks[24].z),
      ) / start.scale;
  }

  return shoulderRotation + hipRotation * 0.5;
}

function classifyPunch(
  start: PunchFrame,
  peak: PunchFrame,
  side: BoxingSide,
  leadSide: BoxingSide | null,
): {
  type: PunchType;
  confidence: 'higher' | 'moderate';
} {
  const movement = getPunchMovement(start, peak);
  const extension = peak.elbowAngle - start.elbowAngle;
  const rotation = getPunchRotation(start, peak);

  const straightPunch =
    (peak.elbowAngle >= 145 &&
      extension >= 18 &&
      movement.total >= 0.38) ||
    (peak.elbowAngle >= 160 && movement.total >= 0.45);

  if (straightPunch) {
    return {
      type: leadSide === null
        ? 'STRAIGHT'
        : side === leadSide
          ? 'JAB'
          : 'CROSS',
      confidence:
        peak.elbowAngle >= 160 && extension >= 28 && movement.total >= 0.7
          ? 'higher'
          : 'moderate',
    };
  }

  const uppercut =
    peak.y - start.y < -0.3 &&
    movement.vertical > Math.max(movement.lateral * 1.25, 0.3) &&
    peak.elbowAngle >= 65 &&
    peak.elbowAngle <= 150;

  if (uppercut) {
    return {
      type: 'UPPERCUT',
      confidence:
        movement.vertical >= 0.5 ? 'higher' : 'moderate',
    };
  }

  const bodyHook = peak.y >= 0.25;
  const hook =
    movement.lateral >= (bodyHook ? 0.18 : 0.22) &&
    (bodyHook || movement.lateral > movement.vertical * 0.9) &&
    peak.elbowAngle >= 65 &&
    peak.elbowAngle <= 140 &&
    (rotation >= 0.015 || movement.lateral >= 0.4);

  if (hook) {
    return {
      type: bodyHook ? 'BODY_HOOK' : 'HOOK',
      confidence:
        movement.lateral >= 0.4 && peak.elbowAngle <= 125
          ? 'higher'
          : 'moderate',
    };
  }

  return {
    type: 'UNKNOWN',
    confidence: 'moderate',
  };
}

export function getPunchEvents(observations: PoseObservation[]): PunchEvent[] {
  if (observations.length < 4) return [];

  const events: PunchEvent[] = [];

  let leadSide: BoxingSide | null = null;

  for (const observation of observations) {
    leadSide = findLeadSide(observation.landmarks);
    if (leadSide !== null) break;
  }

  for (const side of ['left', 'right'] as const) {
    const frames = observations.map((observation) =>
      getPunchFrame(observation, side),
    );

    let index = 0;
    let lastEventTime = -Infinity;

    while (index < frames.length - 1) {
      const start = frames[index];

      if (!start || start.faceDistance > 1.65) {
        index++;
        continue;
      }

      let peakIndex = -1;
      let peakDistance = 0;

      for (let j = index + 1; j < frames.length; j++) {
        const frame = frames[j];

        if (!frame) continue;
        if (frame.time - start.time > 0.4) break;

        const distance = getPunchMovement(start, frame).total;

        if (distance > peakDistance) {
          peakDistance = distance;
          peakIndex = j;
        }
      }

      if (peakIndex < 0 || peakDistance < 0.42) {
        index++;
        continue;
      }

      const peak = frames[peakIndex];

      if (!peak) {
        index = peakIndex + 1;
        continue;
      }

      let recoveryIndex = -1;

      for (let j = peakIndex + 1; j < frames.length; j++) {
        const frame = frames[j];

        if (!frame) continue;
        if (frame.time - peak.time > 0.9) break;

        const returnDistance = getPunchMovement(start, frame).total;

        if (
          frame.faceDistance < 1.8 &&
          returnDistance < 0.5
        ) {
          recoveryIndex = j;
          break;
        }
      }

      const result = classifyPunch(start, peak, side, leadSide);

      if (result.type !== 'UNKNOWN' && peak.time - lastEventTime >= 0.18) {
        events.push({
          type: result.type,
          side,
          time: peak.time,
          confidence: result.confidence,
        });

        lastEventTime = peak.time;
      }

      index = recoveryIndex < 0 ? peakIndex + 1 : recoveryIndex + 1;
    }
  }

  const orderedEvents = events
    .filter((event) => event.type !== 'UNKNOWN')
    .sort((a, b) => a.time - b.time);
  const deduplicatedEvents: PunchEvent[] = [];

  for (const event of orderedEvents) {
    const previous = deduplicatedEvents[deduplicatedEvents.length - 1];
    if (
      previous &&
      previous.side !== event.side &&
      previous.type === event.type &&
      event.time - previous.time <= 0.075
    ) {
      if (
        event.confidence === 'higher' &&
        previous.confidence !== 'higher'
      ) {
        deduplicatedEvents[deduplicatedEvents.length - 1] = event;
      }
      continue;
    }

    deduplicatedEvents.push(event);
  }

  return deduplicatedEvents;
}

export function analyzeImagePose(
  landmarks: NormalizedLandmark[] | undefined,
): PoseAnalysis {
  if (!landmarks || landmarks.length === 0) {
    return {
      title: 'Pose not detected',
      summary: 'A clear, full-body view of the athlete could not be detected.',
      metrics: [],
    };
  }

  const metrics: string[] = [];
  const side = findLeadSide(landmarks);
  const keyLandmarkIndices = [0, 11, 12, 13, 14, 15, 16, 23, 24, 27, 28, 31, 32];
  const visibleLandmarks = keyLandmarkIndices.filter((index) =>
    isVisible(landmarks[index]),
  ).length;
  const visibilityPercent = Math.round(
    (visibleLandmarks / keyLandmarkIndices.length) * 100,
  );
  const shoulderWidth = Math.max(distance3d(landmarks[11], landmarks[12]), 0.08);

  metrics.push(
    `Tracking coverage: ${visibleLandmarks} of ${keyLandmarkIndices.length} key body points visible (${visibilityPercent}%).`,
  );

  if (side !== null) {
    const leadFoot = side === 'left' ? landmarks[31] : landmarks[32];
    const rearFoot = side === 'left' ? landmarks[32] : landmarks[31];

    if (isVisible(leadFoot) && isVisible(rearFoot)) {
      const stanceWidth = Math.abs(leadFoot.x - rearFoot.x) / shoulderWidth;
      metrics.push(
        stanceWidth >= 0.75
          ? `Stance width looks balanced: your feet are about ${stanceWidth.toFixed(1)} shoulder-widths apart.`
          : `Your feet look close together at about ${stanceWidth.toFixed(1)} shoulder-widths apart; a slightly wider base may help balance.`,
      );
    } else {
      metrics.push('Foot position could not be read clearly; keep both feet fully in frame for a stance check.');
    }
  } else {
    metrics.push('Lead side is unclear from this angle; a side-on view with both feet visible can improve the read.');
  }

  if (
    [11, 12, 23, 24].every((index) => isVisible(landmarks[index]))
  ) {
    const shoulderMidX = (landmarks[11].x + landmarks[12].x) / 2;
    const hipMidX = (landmarks[23].x + landmarks[24].x) / 2;
    const lateralOffset = Math.abs(shoulderMidX - hipMidX) / shoulderWidth;

    metrics.push(lateralOffset < 0.18
      ? 'Your shoulders stay centered over your hips in this frame, giving you a balanced-looking base.'
      : `Your upper body sits about ${(lateralOffset * 100).toFixed(0)}% of a shoulder-width off your hip center; check that you are not leaning to one side.`);

    const shoulderTilt = Math.abs(landmarks[11].y - landmarks[12].y) / shoulderWidth;
    metrics.push(shoulderTilt < 0.12
      ? 'Shoulder line looks fairly level.'
      : 'Your shoulders appear tilted; check that you are not shrugging or leaning into the camera.');
  }

  if (
    [11, 12, 13, 14, 15, 16].every((index) => isVisible(landmarks[index]))
  ) {
    const leftAngle = getAngle(landmarks[11], landmarks[13], landmarks[15]);
    const rightAngle = getAngle(landmarks[12], landmarks[14], landmarks[16]);
    const wristsAtGuardHeight = [15, 16].filter(
      (index) => landmarks[index].y <= landmarks[0]?.y + 0.16,
    ).length;

    metrics.push(wristsAtGuardHeight === 2
      ? 'Both hands are near face level in this frame; maintain that guard as you move.'
      : wristsAtGuardHeight === 1
        ? 'One hand is near face level while the other sits lower; check that the non-punching hand stays home.'
        : 'Both hands sit below face level; consider bringing your guard higher.');
    metrics.push(
      `Elbow bend: left ${Math.round(leftAngle)}°, right ${Math.round(rightAngle)}°${Math.abs(leftAngle - rightAngle) > 35 ? '; the arms are noticeably uneven.' : '; the arms are fairly even.'}`,
    );
  } else {
    metrics.push('Arm position could not be assessed reliably; make sure both shoulders, elbows, and wrists are visible.');
  }

  return {
    title: side === null ? 'Stance readout' : `${side === 'left' ? 'Left' : 'Right'}-side stance detected`,
    summary:
      `Pose snapshot based on ${visibilityPercent}% visibility of key landmarks. Use these cues as a starting point: a single image cannot show balance, recovery, or how your guard holds up during movement.`,
    metrics,
  };
}

export function analyzeVideoPoses(
  observations: PoseObservation[],
  sampleIntervalMs = STANCE_ANALYZER_CONFIG.sampleIntervalMs,
): PoseAnalysis {
  if (observations.length < 4) {
    return {
      title: 'Not enough pose data',
      summary: 'Keep the full body in frame and provide a longer, clearer video clip.',
      metrics: [],
    };
  }

  const events = getPunchEvents(observations);

  if (events.length === 0) {
    return {
      title: 'No clear punch detected',
      summary:
        'The video contains usable pose data, but no punch movement met the classification thresholds.',
      metrics: ['Pose tracking completed'],
    };
  }

  const counts = events.reduce<Record<PunchType, number>>((result, event) => {
    result[event.type] = (result[event.type] ?? 0) + 1;
    return result;
  }, {
    JAB: 0,
    CROSS: 0,
    STRAIGHT: 0,
    HOOK: 0,
    BODY_HOOK: 0,
    UPPERCUT: 0,
    UNKNOWN: 0,
  });

  const punchTypes = (['JAB', 'CROSS', 'STRAIGHT', 'HOOK', 'BODY_HOOK', 'UPPERCUT'] as PunchType[])
    .filter((type) => counts[type] > 0);

  const metrics = punchTypes.map((type) => {
    const count = counts[type];
    const typeEvents = events.filter((event) => event.type === type);
    const plural = pluralizePunchLabel(type, count);
    const higherConfidence = typeEvents.filter(
      (event) => event.confidence === 'higher',
    ).length;
    const confidencePercent = Math.round((higherConfidence / count) * 100);
    return `${count} ${plural} detected; ${confidencePercent}% met the stronger movement and extension cues.`;
  });

  const durationSeconds =
    observations.length > 1
      ? observations[observations.length - 1].time - observations[0].time
      : sampleIntervalMs / 1000;
  const activeDuration = events.length > 1
    ? events[events.length - 1].time - events[0].time
    : 0;
  const averageInterval = events.length > 1 && activeDuration > 0
    ? activeDuration / (events.length - 1)
    : null;
  const sideCounts = events.reduce<Record<BoxingSide, number>>((result, event) => {
    result[event.side] += 1;
    return result;
  }, { left: 0, right: 0 });
  const sideDescription = sideCounts.left === sideCounts.right
    ? `evenly split between left and right (${sideCounts.left} each)`
    : sideCounts.left > sideCounts.right
      ? `left side (${sideCounts.left} left, ${sideCounts.right} right)`
      : `right side (${sideCounts.right} right, ${sideCounts.left} left)`;

  const trackedIndices = [11, 12, 13, 14, 15, 16];
  const trackedPointCount = observations.reduce(
    (total, observation) =>
      total + trackedIndices.filter((index) => isVisible(observation.landmarks[index])).length,
    0,
  );
  const trackingPercent = Math.round(
    (trackedPointCount / (observations.length * trackedIndices.length)) * 100,
  );
  const pairs = new Map<string, number>();
  for (let index = 1; index < events.length; index += 1) {
    const previous = events[index - 1];
    const current = events[index];
    if (current.time - previous.time <= 0.8) {
      const pair = `${previous.type} → ${current.type}`;
      pairs.set(pair, (pairs.get(pair) ?? 0) + 1);
    }
  }
  const commonPair = [...pairs.entries()].sort((a, b) => b[1] - a[1])[0];
  const sequence = events
    .slice(0, 6)
    .map((event) => `${getPunchLabel(event.type)} (${event.time.toFixed(1)}s)`)
    .join(' → ');

  metrics.push(`Punching side: ${sideDescription}.`);
  metrics.push(
    averageInterval === null
      ? 'Rhythm: one clear punch was detected, so there is not enough sequence data to estimate cadence.'
      : `Rhythm: ${averageInterval.toFixed(1)} seconds between detected punches on average (${(60 / averageInterval).toFixed(0)} per minute while active).`,
  );
  if (commonPair) {
    metrics.push(`Combination pattern: ${commonPair[0].toLowerCase()} appeared ${commonPair[1]} time${commonPair[1] === 1 ? '' : 's'} within 0.8 seconds.`);
  }
  metrics.push(`Tracking quality: arm landmarks were visible in ${trackingPercent}% of sampled frames.`);
  metrics.push(`Detected sequence: ${sequence}${events.length > 6 ? ` … plus ${events.length - 6} more` : ''}.`);

  const mostUsedType = [...punchTypes].sort((a, b) => counts[b] - counts[a])[0];
  const recommendation = trackingPercent < 60
    ? 'For a more dependable read, keep both arms visible, use steady lighting, and place the camera far enough back to avoid cropping.'
    : averageInterval !== null && averageInterval < 0.35
      ? 'Try adding a brief, controlled reset between punches so you can keep your balance and bring your guard back.'
      : mostUsedType === 'JAB' || mostUsedType === 'CROSS' || mostUsedType === 'STRAIGHT'
        ? 'Your straight punches lead the detected mix; work on returning the hand to guard after each extension.'
        : 'Keep practicing a controlled return to guard and a balanced stance between punches.';
  metrics.push(`Next focus: ${recommendation}`);

  return {
    title: `${events.length} punch${events.length === 1 ? '' : 'es'} detected`,
    summary:
      `Across ${durationSeconds.toFixed(1)} seconds of sampled video, the pose tracker identified ${punchTypes.map((type) => `${counts[type]} ${pluralizePunchLabel(type, counts[type])}`).join(', ')}. Straight punches are identified from elbow extension and lead-side estimate; hooks are split by hand height. These are landmark-based estimates, not definitive technique scoring.`,
    metrics,
  };
}

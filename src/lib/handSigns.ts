import type { HandSign, Pt } from '../types';
import { clamp } from './draw';

/** Extension scores for thumb, index, middle, ring and pinky (0 = folded, 1 = straight out). */
export type FingerScores = [number, number, number, number, number];

function dist(a: Pt, b: Pt) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** 1 when the joint is straight (p and q opposite sides of centre), 0 at a right angle. */
function straightness(center: Pt, p: Pt, q: Pt) {
  const ax = p.x - center.x;
  const ay = p.y - center.y;
  const bx = q.x - center.x;
  const by = q.y - center.y;
  const len = Math.hypot(ax, ay) * Math.hypot(bx, by);
  return len > 1e-6 ? -(ax * bx + ay * by) / len : 1;
}

/**
 * Scores each finger from 21 hand landmarks in rendered pixels. A finger has to
 * be both straight at its joints and reach past its middle knuckle, so a curled
 * finger that still pokes out rarely scores as extended.
 */
export function fingerScores(pts: Pt[]): FingerScores {
  const wrist = pts[0];
  const finger = (mcp: number, pip: number, dip: number, tip: number) => {
    const pipStraight = clamp((straightness(pts[pip], pts[mcp], pts[tip]) - 0.25) / 0.55, 0, 1);
    const dipStraight = clamp((straightness(pts[dip], pts[pip], pts[tip]) - 0.35) / 0.5, 0, 1);
    const reach = dist(pts[tip], wrist) / Math.max(1, dist(pts[pip], wrist));
    const reachScore = clamp((reach - 0.94) / 0.34, 0, 1);
    return clamp(pipStraight * (0.6 + 0.4 * dipStraight) * (0.35 + 0.65 * reachScore), 0, 1);
  };

  const palmW = Math.max(1, dist(pts[5], pts[17]));
  const thumbIp = clamp((straightness(pts[3], pts[2], pts[4]) - 0.05) / 0.6, 0, 1);
  const thumbRoot = clamp((straightness(pts[2], pts[1], pts[3]) - 0.15) / 0.5, 0, 1);
  const spread = clamp((dist(pts[4], pts[5]) / palmW - 0.55) / 0.55, 0, 1);
  const reachRatio = dist(pts[4], pts[5]) / Math.max(1, dist(pts[2], pts[5]));
  const away = clamp((reachRatio - 1.45) / 0.75, 0, 1);
  const abduct = clamp(0.55 * away + 0.45 * spread, 0, 1);
  const thumb = clamp(thumbIp * (0.38 + 0.62 * abduct) * (0.78 + 0.22 * thumbRoot), 0, 1);

  return [
    thumb,
    finger(5, 6, 7, 8),
    finger(9, 10, 11, 12),
    finger(13, 14, 15, 16),
    finger(17, 18, 19, 20),
  ];
}

/** Classifies the five extension scores into a readable hand sign. */
export function classifyHandSign(fingers: FingerScores): HandSign {
  const thumb = fingers[0] >= 0.45;
  const index = fingers[1] >= 0.5;
  const middle = fingers[2] >= 0.5;
  const ring = fingers[3] >= 0.5;
  const pinky = fingers[4] >= 0.5;

  if (index && middle && ring && pinky) return 'palm';
  if (index && middle && !ring && !pinky) return 'peace';
  if (index && !middle && !ring && pinky) return 'rock';
  if (index && !middle && !ring && !pinky) return 'point';
  if (thumb && !index && !middle && !ring && !pinky) return 'thumbs-up';
  if (!index && !middle && !ring && !pinky) return 'fist';
  return 'none';
}

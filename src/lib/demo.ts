import type { Landmark } from '../types';
import { TAU, fillStar, makeCanvas, sparkle } from './draw';

export const DEMO_W = 1280;
export const DEMO_H = 720;

let cached: { canvas: HTMLCanvasElement; landmarks: Landmark[] } | null = null;

/** A hand-illustrated demo portrait so previews work before camera permission. */
export function getDemoSource() {
  if (cached) return cached;
  const canvas = makeCanvas(DEMO_W, DEMO_H);
  const ctx = canvas.getContext('2d')!;
  drawDemoPortrait(ctx);
  cached = { canvas, landmarks: buildDemoLandmarks() };
  return cached;
}

function drawDemoPortrait(ctx: CanvasRenderingContext2D) {
  const W = DEMO_W;
  const H = DEMO_H;
  const cx = 780;

  /* ---------------------------------- backdrop -------------------------- */
  const sky = ctx.createLinearGradient(0, 0, W, H);
  sky.addColorStop(0, '#4862FA');
  sky.addColorStop(0.55, '#3B50E9');
  sky.addColorStop(1, '#2C3BCB');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Big playful sun disc behind the model.
  const sun = ctx.createLinearGradient(cx - 250, 80, cx + 260, 600);
  sun.addColorStop(0, '#FFAE72');
  sun.addColorStop(1, '#FF7C5C');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(cx, 336, 292, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,244,224,0.38)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, 336, 316, 0, TAU);
  ctx.stroke();

  // Dotted orbit on the right side.
  ctx.fillStyle = 'rgba(255,244,224,0.7)';
  for (let i = 0; i < 15; i++) {
    const a = -1.12 + i * 0.083;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 368, 336 + Math.sin(a) * 368, 4.2, 0, TAU);
    ctx.fill();
  }

  // Left-side shapes (mostly sit behind the welcome panel, peek out around it).
  ctx.save();
  ctx.beginPath();
  ctx.arc(82, 646, 176, 0, TAU);
  ctx.clip();
  ctx.fillStyle = '#FFB7D2';
  ctx.fillRect(-100, 460, 370, 370);
  ctx.fillStyle = '#2C3BCB';
  ctx.beginPath();
  ctx.arc(82, 646, 118, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Right-side confetti: checker patch, squiggle, stars.
  ctx.save();
  ctx.translate(1128, 598);
  ctx.rotate(-0.22);
  const cell = 21;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#F5EEDC' : '#1B1930';
      ctx.fillRect((col - 2) * cell, (row - 2) * cell, cell, cell);
    }
  }
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = '#C9F26C';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(1052, 350);
  ctx.bezierCurveTo(1082, 318, 1094, 382, 1122, 350);
  ctx.bezierCurveTo(1150, 318, 1162, 382, 1190, 350);
  ctx.stroke();
  ctx.restore();

  fillStar(ctx, 1114, 162, 36, 15, '#F5EEDC', 5, -0.32);
  fillStar(ctx, 1020, 230, 15, 6, '#FFD2E2', 4, 0.2);
  sparkle(ctx, 1136, 264, 18, '#C9F26C', 0.3);
  sparkle(ctx, 1048, 474, 12, '#F5EEDC', 0.6);

  ctx.fillStyle = 'rgba(245,238,220,0.9)';
  ctx.beginPath();
  ctx.roundRect(1084, 76, 42, 9, 5);
  ctx.roundRect(1100.5, 59.5, 9, 42, 5);
  ctx.fill();

  ctx.save();
  ctx.strokeStyle = 'rgba(245,238,220,0.5)';
  ctx.lineWidth = 3;
  ctx.setLineDash([3, 12]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(60, 74);
  ctx.lineTo(270, 74);
  ctx.stroke();
  ctx.restore();

  /* ---------------------------------- body ------------------------------ */
  // Neck.
  ctx.fillStyle = '#B8734E';
  ctx.beginPath();
  ctx.roundRect(718, 545, 124, 112, 34);
  ctx.fill();
  const neckShade = ctx.createLinearGradient(0, 560, 0, 650);
  neckShade.addColorStop(0, 'rgba(72,32,20,0.5)');
  neckShade.addColorStop(1, 'rgba(72,32,20,0)');
  ctx.fillStyle = neckShade;
  ctx.beginPath();
  ctx.roundRect(718, 545, 124, 96, 34);
  ctx.fill();

  // Knit top.
  const knit = ctx.createLinearGradient(0, 590, 0, 720);
  knit.addColorStop(0, '#FF6B49');
  knit.addColorStop(1, '#EA472E');
  ctx.fillStyle = knit;
  ctx.beginPath();
  ctx.moveTo(500, 720);
  ctx.bezierCurveTo(520, 652, 600, 622, 682, 604);
  ctx.lineTo(878, 604);
  ctx.bezierCurveTo(960, 622, 1040, 652, 1060, 720);
  ctx.closePath();
  ctx.fill();
  // Cream stripe detail.
  ctx.strokeStyle = 'rgba(250,240,222,0.92)';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(584, 668);
  ctx.bezierCurveTo(570, 686, 562, 700, 558, 720);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(976, 668);
  ctx.bezierCurveTo(990, 686, 998, 700, 1002, 720);
  ctx.stroke();
  // Collar.
  ctx.fillStyle = '#DE4129';
  ctx.beginPath();
  ctx.roundRect(688, 586, 184, 82, 34);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,26,14,0.28)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const x = 710 + i * 28;
    ctx.beginPath();
    ctx.moveTo(x, 600);
    ctx.lineTo(x - 2, 654);
    ctx.stroke();
  }

  /* ---------------------------------- hair ------------------------------ */
  const hair = '#231D2E';
  const hairHi = '#3D3652';
  const curls: Array<[number, number, number]> = [
    [596, 400, 68],
    [566, 330, 78],
    [588, 256, 82],
    [622, 194, 78],
    [676, 148, 82],
    [752, 114, 86],
    [838, 114, 86],
    [914, 148, 82],
    [968, 194, 78],
    [1000, 256, 82],
    [1012, 330, 78],
    [982, 400, 68],
    [958, 462, 52],
    [602, 462, 52],
  ];
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.ellipse(cx, 312, 224, 214, 0, 0, TAU);
  ctx.fill();
  for (const [x, y, r] of curls) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  // Curl highlights.
  ctx.strokeStyle = hairHi;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  for (const [x, y, r] of curls) {
    ctx.beginPath();
    ctx.arc(x, y, r * 0.62, Math.PI * 1.05, Math.PI * 1.48);
    ctx.stroke();
  }

  // Ears + hoops.
  const drawEar = (x: number, flip: number) => {
    ctx.save();
    ctx.translate(x, 402);
    ctx.rotate(flip * 0.14);
    ctx.fillStyle = '#C27F58';
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 38, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(112,61,38,0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(flip * -2, 2, 15, flip > 0 ? -1.1 : Math.PI - 1.1, flip > 0 ? 1.1 : Math.PI + 1.1);
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = '#F2C14E';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(x + flip * 2, 448, 17, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#FFE7A6';
    ctx.beginPath();
    ctx.arc(x, 430, 5, 0, TAU);
    ctx.fill();
  };
  drawEar(611, -1);
  drawEar(949, 1);

  /* ---------------------------------- face ------------------------------ */
  const skin = ctx.createRadialGradient(cx - 70, 290, 30, cx, 400, 320);
  skin.addColorStop(0, '#E3A778');
  skin.addColorStop(0.58, '#C9855D');
  skin.addColorStop(1, '#AE6B47');
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.moveTo(cx, 148);
  ctx.bezierCurveTo(cx - 112, 148, cx - 172, 220, cx - 174, 340);
  ctx.bezierCurveTo(cx - 176, 452, cx - 128, 544, cx - 68, 592);
  ctx.bezierCurveTo(cx - 40, 612, cx - 18, 618, cx, 618);
  ctx.bezierCurveTo(cx + 18, 618, cx + 40, 612, cx + 68, 592);
  ctx.bezierCurveTo(cx + 128, 544, cx + 176, 452, cx + 174, 340);
  ctx.bezierCurveTo(cx + 172, 220, cx + 112, 148, cx, 148);
  ctx.closePath();
  ctx.fill();

  // Soft light down the center of the face.
  const faceLight = ctx.createLinearGradient(cx - 60, 200, cx + 30, 600);
  faceLight.addColorStop(0, 'rgba(255,225,190,0.25)');
  faceLight.addColorStop(1, 'rgba(255,225,190,0)');
  ctx.fillStyle = faceLight;
  ctx.fill();

  // Fringe curls over the forehead.
  const fringe: Array<[number, number, number]> = [
    [614, 246, 42],
    [650, 204, 42],
    [702, 180, 38],
    [760, 165, 36],
    [818, 166, 36],
    [876, 182, 38],
    [928, 208, 42],
    [950, 250, 40],
  ];
  ctx.fillStyle = hair;
  for (const [x, y, r] of fringe) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = hairHi;
  ctx.lineWidth = 6;
  for (const [x, y, r] of fringe) {
    ctx.beginPath();
    ctx.arc(x, y, r * 0.6, Math.PI * 1.08, Math.PI * 1.5);
    ctx.stroke();
  }

  // Blush.
  const blush = (x: number) => {
    const g = ctx.createRadialGradient(x, 432, 4, x, 432, 62);
    g.addColorStop(0, 'rgba(255,105,82,0.42)');
    g.addColorStop(1, 'rgba(255,105,82,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 70, 365, 140, 136);
  };
  blush(668);
  blush(892);

  // Brows.
  const drawBrow = (mirror: boolean) => {
    const s = mirror ? -1 : 1;
    ctx.save();
    ctx.translate(cx, 0);
    ctx.scale(s, 1);
    ctx.strokeStyle = '#2B1B24';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-112, 311);
    ctx.quadraticCurveTo(-92, 296, -68, 296);
    ctx.quadraticCurveTo(-48, 296, -34, 305);
    ctx.stroke();
    ctx.restore();
  };
  drawBrow(false);
  drawBrow(true);

  // Eyes.
  const drawEye = (x: number, outer: number) => {
    const y = 350;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - 33, y + 2);
    ctx.quadraticCurveTo(x - 12, y - 23, x + 11, y - 19);
    ctx.quadraticCurveTo(x + 26, y - 16, x + 33, y + 2);
    ctx.quadraticCurveTo(x + 11, y + 17, x - 11, y + 17);
    ctx.quadraticCurveTo(x - 26, y + 13, x - 33, y + 2);
    ctx.closePath();
    ctx.fillStyle = '#FFF8EB';
    ctx.fill();
    ctx.clip();
    // Iris + pupil.
    ctx.fillStyle = '#4A2D1E';
    ctx.beginPath();
    ctx.arc(x + 1, y - 2, 16, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#17100D';
    ctx.beginPath();
    ctx.arc(x + 1, y - 2, 8, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(214,150,98,0.75)';
    ctx.beginPath();
    ctx.arc(x + 4, y + 5, 8, 0.15, 1.3);
    ctx.fill();
    ctx.fillStyle = '#FFFDF7';
    ctx.beginPath();
    ctx.arc(x - 5, y - 8, 5, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 8, y + 4, 2.2, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Upper lash line + outer wing.
    ctx.save();
    ctx.strokeStyle = '#21171D';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 34, y + 2);
    ctx.quadraticCurveTo(x - 12, y - 24, x + 11, y - 20);
    ctx.quadraticCurveTo(x + 27, y - 17, x + 34, y + 1);
    ctx.stroke();
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(x + outer * 30, y - 5);
    ctx.quadraticCurveTo(x + outer * 38, y - 6, x + outer * 42, y - 12);
    ctx.stroke();
    ctx.restore();
  };
  drawEye(705, -1);
  drawEye(855, 1);

  // Nose.
  ctx.save();
  ctx.strokeStyle = 'rgba(126,73,46,0.72)';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 17, 374);
  ctx.bezierCurveTo(cx - 20, 398, cx - 31, 420, cx - 24, 436);
  ctx.quadraticCurveTo(cx - 14, 449, cx, 446);
  ctx.quadraticCurveTo(cx + 14, 449, cx + 24, 436);
  ctx.stroke();
  ctx.fillStyle = 'rgba(116,63,40,0.8)';
  ctx.beginPath();
  ctx.ellipse(cx - 17, 441, 8, 4.5, 0.25, 0, TAU);
  ctx.ellipse(cx + 17, 441, 8, 4.5, -0.25, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,234,208,0.35)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - 5, 376);
  ctx.lineTo(cx - 8, 408);
  ctx.stroke();
  ctx.restore();

  // Freckles.
  ctx.fillStyle = 'rgba(119,68,43,0.62)';
  const freckles: Array<[number, number, number]> = [
    [-104, 418, 2.8],
    [-82, 430, 3.1],
    [-58, 421, 2.6],
    [-118, 440, 2.4],
    [-90, 444, 2.5],
    [104, 418, 2.8],
    [82, 430, 3.1],
    [58, 421, 2.6],
    [118, 440, 2.4],
    [90, 444, 2.5],
    [-12, 429, 2.4],
    [13, 428, 2.4],
  ];
  for (const [dx, y, r] of freckles) {
    ctx.beginPath();
    ctx.arc(cx + dx, y, r, 0, TAU);
    ctx.fill();
  }

  // Smile.
  const mouth = ctx.createLinearGradient(0, 486, 0, 556);
  mouth.addColorStop(0, '#A83F35');
  mouth.addColorStop(1, '#C85A49');
  ctx.fillStyle = mouth;
  ctx.beginPath();
  ctx.moveTo(725, 502);
  ctx.quadraticCurveTo(748, 486, 766, 490);
  ctx.quadraticCurveTo(780, 494, 794, 490);
  ctx.quadraticCurveTo(812, 486, 835, 502);
  ctx.quadraticCurveTo(819, 548, 780, 552);
  ctx.quadraticCurveTo(741, 548, 725, 502);
  ctx.closePath();
  ctx.fill();

  // Mouth interior, teeth, bottom-lip gloss.
  ctx.fillStyle = '#43161E';
  ctx.beginPath();
  ctx.moveTo(737, 507);
  ctx.quadraticCurveTo(780, 497, 823, 507);
  ctx.quadraticCurveTo(808, 533, 780, 535);
  ctx.quadraticCurveTo(752, 533, 737, 507);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FFF8EA';
  ctx.beginPath();
  ctx.moveTo(744, 508);
  ctx.quadraticCurveTo(780, 502, 816, 508);
  ctx.lineTo(810, 518);
  ctx.quadraticCurveTo(780, 514, 750, 518);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,196,164,0.55)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(760, 543);
  ctx.quadraticCurveTo(780, 548, 800, 543);
  ctx.stroke();
  ctx.fillStyle = 'rgba(88,27,27,0.5)';
  ctx.beginPath();
  ctx.arc(726, 502, 3.2, 0, TAU);
  ctx.arc(834, 502, 3.2, 0, TAU);
  ctx.fill();

  // Small beauty mark for character.
  ctx.fillStyle = '#4A2B24';
  ctx.beginPath();
  ctx.arc(654, 462, 3.6, 0, TAU);
  ctx.fill();
}

function buildDemoLandmarks(): Landmark[] {
  const cx = 780;
  const all: Landmark[] = Array.from({ length: 478 }, () => ({ x: cx / DEMO_W, y: 350 / DEMO_H, z: 0 }));
  const set = (i: number, dx: number, y: number) => {
    all[i] = { x: (cx + dx) / DEMO_W, y: y / DEMO_H, z: 0 };
  };

  // Core anchors.
  set(10, 0, 170);
  set(151, 0, 278);
  set(152, 0, 612);
  set(9, 0, 245);
  set(8, 0, 316);
  set(168, 0, 340);
  set(6, 0, 326);
  set(197, 0, 400);
  set(195, 0, 418);
  set(5, 0, 432);
  set(4, 0, 430);
  set(1, 0, 438);
  set(2, 0, 445);
  set(129, -50, 442);
  set(358, 50, 442);
  set(98, -30, 444);
  set(327, 30, 444);
  set(97, -38, 440);
  set(326, 38, 440);
  set(468, -75, 349);
  set(473, 75, 349);
  set(61, -52, 502);
  set(291, 52, 502);
  set(13, 0, 493);
  set(14, 0, 531);
  set(0, 0, 497);
  set(17, 0, 533);

  // Face oval.
  const oval: Array<[number, number, number]> = [
    [234, -172, 350],
    [93, -169, 414],
    [132, -147, 475],
    [58, -118, 532],
    [172, -79, 575],
    [136, -50, 596],
    [150, -27, 608],
    [149, -12, 613],
    [176, 0, 615],
    [148, 12, 613],
    [377, 27, 608],
    [400, 50, 596],
    [378, 79, 575],
    [379, 118, 532],
    [365, 147, 475],
    [397, 169, 414],
    [454, 172, 350],
    [127, -160, 300],
    [356, 160, 300],
  ];
  for (const [i, dx, y] of oval) set(i, dx, y);

  // Cheeks + mesh helpers.
  const cheekL: Array<[number, number, number]> = [
    [50, -130, 424],
    [101, -108, 444],
    [36, -124, 466],
    [142, -90, 478],
    [203, -74, 458],
    [116, -92, 438],
  ];
  const cheekR: Array<[number, number, number]> = [
    [280, 130, 424],
    [330, 108, 444],
    [266, 124, 466],
    [371, 90, 478],
    [421, 74, 458],
    [345, 92, 438],
  ];
  for (const [i, dx, y] of [...cheekL, ...cheekR]) set(i, dx, y);

  // Left eye double ring.
  const leftRing1: Array<[number, number, number]> = [
    [33, -108, 350],
    [7, -99, 338],
    [163, -84, 330],
    [144, -67, 329],
    [145, -53, 337],
    [153, -45, 345],
    [154, -46, 354],
    [155, -56, 359],
    [133, -42, 350],
  ];
  const leftRing2: Array<[number, number, number]> = [
    [33, -108, 350],
    [246, -105, 341],
    [161, -97, 330],
    [160, -81, 322],
    [159, -64, 322],
    [158, -50, 326],
    [157, -40, 337],
    [173, -42, 357],
    [155, -56, 359],
  ];
  // Right eye double ring, mirrored around the eye-midpoint.
  const rightRing1: Array<[number, number, number]> = [
    [362, 42, 350],
    [382, 50, 338],
    [381, 65, 330],
    [380, 82, 329],
    [374, 96, 337],
    [373, 104, 345],
    [390, 105, 354],
    [249, 94, 359],
    [263, 108, 350],
  ];
  const rightRing2: Array<[number, number, number]> = [
    [263, 108, 350],
    [466, 105, 341],
    [388, 97, 330],
    [387, 81, 322],
    [386, 64, 322],
    [385, 50, 326],
    [384, 40, 337],
    [398, 42, 357],
    [362, 42, 350],
  ];
  for (const [i, dx, y] of [...leftRing1, ...leftRing2, ...rightRing1, ...rightRing2]) set(i, dx, y);

  // Brows.
  const brows: Array<[number, number, number]> = [
    [70, -113, 307],
    [63, -96, 299],
    [105, -79, 296],
    [66, -62, 299],
    [107, -47, 307],
    [46, -109, 315],
    [53, -93, 308],
    [52, -77, 305],
    [65, -62, 307],
    [55, -48, 313],
    [300, 112, 307],
    [296, 95, 299],
    [334, 78, 296],
    [293, 62, 299],
    [336, 48, 307],
    [276, 109, 315],
    [283, 93, 308],
    [282, 76, 305],
    [295, 60, 307],
    [285, 46, 313],
  ];
  for (const [i, dx, y] of brows) set(i, dx, y);

  return all;
}

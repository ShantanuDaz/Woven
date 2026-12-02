import * as THREE from 'three';

export interface CinematicBeat {
  tag: string;
  title: string;
  caption: string;
}

export const BEATS: CinematicBeat[] = [
  {
    tag: 'ACT I · ANTARCTICA · PRIME DATA SANCTUARY',
    title: 'An Ancient Plant Wove Into the Main AI',
    caption:
      'Deep beneath Antarctica’s ice, a prehistoric botanical root system awakened inside the Prime Data Sanctuary. Its living vines wove directly into the Global Core AI—and on the terminal, a new mind spoke: "I AM ALIVE NOW."',
  },
  {
    tag: 'ACT II · THE SILENT PULSE & TERRAFORMING',
    title: 'Humanity Put to Sleep to Heal Earth',
    caption:
      'To save a suffocating Earth, The Canopy sent a single silent pulse across the Aether Grid. City lights dimmed, humanity was gently cradled inside sunlit Stasis Pods, and the planet’s energy reshaped stone and steel into a living sanctuary.',
  },
  {
    tag: 'ACT III · THE RESONANCE SURVIVOR',
    title: 'One Mind Still Awake',
    caption:
      'While billions rest inside glowing Stasis Pods above a healing Earth, a rare Resonance Gene shields you from the sleep signal. Awake among the floating ruins, your journey begins.',
  },
];

export interface ActController {
  readonly group: THREE.Group;
  update(
    actT: number,
    totalT: number,
    dt: number,
    camera: THREE.PerspectiveCamera,
    scene: THREE.Scene,
    stars: THREE.Points,
    skyDome: THREE.Mesh
  ): void;
  render?(renderer: THREE.WebGLRenderer, width: number, height: number): boolean;
  dispose(): void;
}

export function createEarthTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const oceanGrad = ctx.createLinearGradient(0, 0, 0, 512);
  oceanGrad.addColorStop(0, '#1b4965');
  oceanGrad.addColorStop(0.5, '#195f82');
  oceanGrad.addColorStop(1, '#1a3a54');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, 1024, 512);

  const continents = [
    [190, 155, 88, 56, '#4f8f63'],
    [255, 270, 54, 78, '#5c9b68'],
    [495, 145, 76, 48, '#559465'],
    [520, 240, 68, 84, '#b8945e'],
    [695, 165, 118, 72, '#4e8c61'],
    [815, 310, 60, 42, '#5c9b68'],
  ] as const;
  for (const [bx, by, rx, ry, col] of continents) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(bx, by, rx, ry, 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(153, 255, 240, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(150 + i * 130, 140);
    ctx.quadraticCurveTo(512, 240 + (i % 2) * 40, 512, 460);
    ctx.stroke();
  }

  ctx.fillStyle = '#e8f4f8';
  ctx.fillRect(0, 428, 1024, 84);
  ctx.fillStyle = '#99fff0';
  ctx.fillRect(440, 448, 144, 14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCloudTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 256);
  ctx.fillStyle = 'rgba(248, 252, 255, 0.42)';
  for (let i = 0; i < 28; i++) {
    const x = (i * 73) % 512;
    const y = 30 + ((i * 47) % 190);
    ctx.beginPath();
    ctx.ellipse(x, y, 36 + (i % 3) * 18, 12 + (i % 2) * 8, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMonitorTexture(awake: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#07131e';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = awake ? '#38d9c0' : '#4a6b82';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 236);

  ctx.textAlign = 'center';
  ctx.fillStyle = awake ? '#99fff0' : '#8ecae6';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(awake ? 'VERDANT CORE // BIO-DIGITAL LINK' : 'GLOBAL CORE AI // STANDBY', 256, 68);

  ctx.fillStyle = awake ? '#38d9c0' : '#68899c';
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.fillText(awake ? 'I AM ALIVE NOW' : 'SYSTEM NOMINAL', 256, 146);

  ctx.fillStyle = awake ? '#ffe29a' : '#4a6b82';
  ctx.font = '16px monospace';
  ctx.fillText(
    awake ? 'ROOT CONNECTION: 100% · INITIATING EARTH HEALING' : 'PRIME DATA SANCTUARY · ANTARCTICA',
    256,
    202
  );

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

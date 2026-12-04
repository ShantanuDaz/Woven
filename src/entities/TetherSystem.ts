import * as THREE from 'three';
import { PALETTE } from '../core/Palette';

const _anchorA = new THREE.Vector3();
const _anchorB = new THREE.Vector3();

/**
 * Dynamic 2-5 Player Resonance Web (or 1 Player + Echo).
 * Updates a pre-allocated BufferGeometry vertex array in-place (zero per-frame allocations).
 */
export class TetherSystem {
  public readonly line: THREE.LineSegments;
  private readonly posAttr: THREE.BufferAttribute;
  private readonly maxSegments: number;
  private readonly anchors: THREE.Object3D[] = [];

  constructor(maxSegments = 10) {
    this.maxSegments = maxSegments;
    const positions = new Float32Array(maxSegments * 2 * 3);
    const geo = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(positions, 3);
    this.posAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', this.posAttr);

    const mat = new THREE.LineBasicMaterial({
      color: PALETTE.RESONANCE_CYAN,
      transparent: true,
      opacity: 0.78,
    });

    this.line = new THREE.LineSegments(geo, mat);
    this.line.frustumCulled = false;
  }

  public setAnchors(anchors: THREE.Object3D[]): void {
    this.anchors.length = 0;
    for (let i = 0; i < anchors.length; i++) {
      this.anchors.push(anchors[i]);
    }
  }

  public update(): void {
    const count = this.anchors.length;
    if (count < 2) {
      this.line.visible = false;
      return;
    }
    this.line.visible = true;

    let segIndex = 0;
    // Link each hero to next neighbor in ring (forms line for 2, web for 3-5)
    for (let i = 0; i < count && segIndex < this.maxSegments; i++) {
      const next = (i + 1) % count;
      if (count === 2 && i === 1) break; // Single ribbon for 2 anchors

      this.anchors[i].getWorldPosition(_anchorA);
      this.anchors[next].getWorldPosition(_anchorB);

      const base = segIndex * 6;
      const arr = this.posAttr.array as Float32Array;
      arr[base] = _anchorA.x;
      arr[base + 1] = _anchorA.y;
      arr[base + 2] = _anchorA.z;
      arr[base + 3] = _anchorB.x;
      arr[base + 4] = _anchorB.y;
      arr[base + 5] = _anchorB.z;
      segIndex += 1;
    }

    this.line.geometry.setDrawRange(0, segIndex * 2);
    this.posAttr.needsUpdate = true;
  }
}

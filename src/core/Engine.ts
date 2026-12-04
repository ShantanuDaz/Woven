import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { AssetDisposal } from './AssetDisposal';
import { PALETTE } from './Palette';
import { GeometryCache } from '../graphics/GeometryCache';
import type { LevelBiome } from './types';

const _ndcVec = new THREE.Vector2();

export class Engine {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.OrthographicCamera;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly levelGroup: THREE.Group;

  private readonly composer: EffectComposer;
  private readonly bloomPass: UnrealBloomPass;
  private readonly skyDome: THREE.Mesh;
  private readonly cameraOffset = new THREE.Vector3(22, 22, 22);
  private readonly cameraTarget = new THREE.Vector3();
  private readonly desiredCameraPos = new THREE.Vector3();
  private readonly sunLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly raycaster = new THREE.Raycaster();
  private readonly groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly rayHit = new THREE.Vector3();
  private readonly frustumSize = 12.0;

  constructor(canvas: HTMLCanvasElement) {
    const skyZenith = PALETTE.SKY_ZENITH;
    const skyHorizon = PALETTE.SKY_HORIZON;
    const fogColor = PALETTE.FOG_MIST;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(fogColor);
    this.scene.fog = new THREE.Fog(fogColor, 42, 105);

    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    const aspect = width / Math.max(1, height);
    const halfH = this.frustumSize * 0.5;

    // Intimate 45° Isometric Diorama OrthographicCamera (near: 1, far: 120 for crisp GTAO depth)
    this.camera = new THREE.OrthographicCamera(
      -halfH * aspect,
      halfH * aspect,
      halfH,
      -halfH,
      1,
      120
    );
    this.camera.position.copy(this.cameraOffset);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(width, height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Soft Matte Clay Light Rig (low-angle golden sun + warm-cool pastel bounce)
    this.hemiLight = new THREE.HemisphereLight(
      PALETTE.HEMI_SKY,
      PALETTE.HEMI_GROUND,
      0.85
    );
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(PALETTE.SUN_LIGHT, 2.6);
    this.sunLight.position.set(22, 18, 12);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 75;
    const shadowBound = 18;
    this.sunLight.shadow.camera.left = -shadowBound;
    this.sunLight.shadow.camera.right = shadowBound;
    this.sunLight.shadow.camera.top = shadowBound;
    this.sunLight.shadow.camera.bottom = -shadowBound;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(PALETTE.RIM_LIGHT, 0.35);
    this.rimLight.position.set(-16, 12, -18);
    this.scene.add(this.rimLight);

    this.levelGroup = new THREE.Group();
    this.scene.add(this.levelGroup);

    // Screen-space cerulean-to-cream sky gradient (#7EC0E8 -> #F5EFE0) above the treeline
    this.skyDome = createSkyDome(skyZenith, skyHorizon, fogColor);
    this.scene.add(this.skyDome);

    // Post-Processing Chain: RenderPass -> UnrealBloomPass -> OutputPass
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.28,
      0.4,
      0.96
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
  }

  public applyBiome(biome: LevelBiome): void {
    this.scene.background = new THREE.Color(biome.fogColor);
    this.scene.fog = new THREE.Fog(biome.fogColor, 42, 105);
    this.sunLight.color.setHex(biome.sunColor);
    this.hemiLight.color.setHex(biome.hemiSky);
    this.hemiLight.groundColor.setHex(biome.hemiGround);

    const skyMat = this.skyDome.material as THREE.ShaderMaterial;
    skyMat.uniforms.uZenithColor.value.setHex(biome.skyColor || PALETTE.SKY_ZENITH);
    skyMat.uniforms.uHorizonColor.value.setHex(biome.fogColor || PALETTE.SKY_HORIZON);
    skyMat.uniforms.uNadirColor.value.setHex(biome.fogColor || PALETTE.SKY_HORIZON);
  }

  public clearLevel(): void {
    AssetDisposal.disposeGroup(this.levelGroup);
  }

  public snapCamera(x: number, y: number, z: number): void {
    this.cameraTarget.set(x, y, z);
    this.camera.position.set(
      x + this.cameraOffset.x,
      y + this.cameraOffset.y,
      z + this.cameraOffset.z
    );
    this.camera.zoom = 0.8;
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(this.cameraTarget);
    this.sunLight.position.set(x + 22, y + 18, z + 12);
    this.sunLight.target.position.set(x, y, z);
  }

  public snapLobbyCamera(x: number, y: number, z: number): void {
    this.cameraTarget.set(x - 1.5, y + 1.4, z - 12.0);
    this.camera.position.set(x + 12.5, y + 6.8, z + 15.0);
    this.camera.zoom = 0.68;
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(this.cameraTarget);
    this.sunLight.position.set(x + 22, y + 18, z + 12);
    this.sunLight.target.position.set(x, y, z);
  }

  public updateLobbyCamera(elapsed: number, x: number, y: number, z: number): void {
    const swayX = Math.sin(elapsed * 0.35) * 0.8;
    const swayY = Math.cos(elapsed * 0.28) * 0.28;
    this.cameraTarget.set(x - 1.5 + swayX * 0.25, y + 1.4, z - 12.0);
    this.camera.position.set(x + 12.5 + swayX, y + 6.8 + swayY, z + 15.0);
    this.camera.lookAt(this.cameraTarget);
  }

  public isCameraDiveComplete(): boolean {
    return Math.abs(1 - this.camera.zoom) < 0.035;
  }

  public updateCamera(targetX: number, targetY: number, targetZ: number, dt: number): void {
    if (Math.abs(1 - this.camera.zoom) > 0.001) {
      this.camera.zoom += (1 - this.camera.zoom) * Math.min(1, 2.8 * dt);
      if (Math.abs(1 - this.camera.zoom) <= 0.001) this.camera.zoom = 1;
      this.camera.updateProjectionMatrix();
    }
    const smooth = 1 - Math.exp(-5.5 * dt);
    this.cameraTarget.x += (targetX - this.cameraTarget.x) * smooth;
    this.cameraTarget.y += (targetY - this.cameraTarget.y) * smooth;
    this.cameraTarget.z += (targetZ - this.cameraTarget.z) * smooth;

    this.desiredCameraPos.set(
      this.cameraTarget.x + this.cameraOffset.x,
      this.cameraTarget.y + this.cameraOffset.y,
      this.cameraTarget.z + this.cameraOffset.z
    );
    this.camera.position.lerp(this.desiredCameraPos, smooth);
    this.camera.lookAt(this.cameraTarget);

    this.sunLight.position.set(
      this.cameraTarget.x + 22,
      this.cameraTarget.y + 18,
      this.cameraTarget.z + 12
    );
    this.sunLight.target.position.copy(this.cameraTarget);
  }

  public screenToWorldOnPlane(
    ndcX: number,
    ndcY: number,
    planeY: number,
    out: { x: number; z: number }
  ): boolean {
    this.groundPlane.constant = -planeY;
    _ndcVec.set(ndcX, ndcY);
    this.raycaster.setFromCamera(_ndcVec, this.camera);
    const hit = this.raycaster.ray.intersectPlane(this.groundPlane, this.rayHit);
    if (hit) {
      out.x = this.rayHit.x;
      out.z = this.rayHit.z;
      return true;
    }
    return false;
  }

  public resize(width: number, height: number): void {
    if (width <= 0 || height <= 0) return;
    const aspect = width / height;
    const halfH = this.frustumSize * 0.5;
    this.camera.left = -halfH * aspect;
    this.camera.right = halfH * aspect;
    this.camera.top = halfH;
    this.camera.bottom = -halfH;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.composer.setSize(width, height);
    this.bloomPass.setSize(width, height);
  }

  public render(): void {
    this.composer.render();
  }

  public dispose(): void {
    this.clearLevel();
    this.composer.dispose();
    this.renderer.dispose();
  }
}

export function createBlobShadow(radius = 0.55, opacity = 0.32): THREE.Mesh {
  const geo = GeometryCache.getOrCreate(`shadow:${radius.toFixed(2)}`, () => {
    const g = new THREE.CircleGeometry(radius, 18);
    g.rotateX(-Math.PI / 2);
    return g;
  });
  const mat = new THREE.MeshBasicMaterial({
    color: PALETTE.HEMI_GROUND,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 1;
  return mesh;
}

export function createAdditiveHalo(color: number, radius = 0.6, opacity = 0.35): THREE.Mesh {
  const geo = GeometryCache.getOrCreate(
    `halo:${radius.toFixed(2)}`,
    () => new THREE.SphereGeometry(radius, 12, 12)
  );
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * Screen-space sky gradient (#7EC0E8 cerulean top -> #F5EFE0 warm cream horizon).
 */
export function createSkyDome(
  zenithHex: number = PALETTE.SKY_ZENITH,
  horizonHex: number = PALETTE.SKY_HORIZON,
  nadirHex: number = PALETTE.SKY_HORIZON
): THREE.Mesh {
  const geo = new THREE.SphereGeometry(110, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uZenithColor: { value: new THREE.Color(zenithHex) },
      uHorizonColor: { value: new THREE.Color(horizonHex) },
      uNadirColor: { value: new THREE.Color(nadirHex) },
    },
    vertexShader: `
      varying float vScreenY;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vec4 clip = projectionMatrix * viewMatrix * wp;
        vScreenY = clip.y / max(clip.w, 0.0001);
        gl_Position = clip;
      }
    `,
    fragmentShader: `
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uNadirColor;
      varying float vScreenY;
      void main() {
        float t = smoothstep(-0.55, 0.75, vScreenY);
        vec3 col = mix(uHorizonColor, uZenithColor, t);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

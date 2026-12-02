import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { PALETTE } from './Palette';
import type { LevelBiome } from './types';

export class SceneManager {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly levelGroup: THREE.Group;

  private readonly composer: EffectComposer;
  private readonly bloomPass: UnrealBloomPass;
  private readonly cameraOffset = new THREE.Vector3(16, 18, 16);
  private readonly cameraTarget = new THREE.Vector3();
  private readonly desiredCameraPos = new THREE.Vector3();
  private readonly sunLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly raycaster = new THREE.Raycaster();
  private readonly groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly rayHit = new THREE.Vector3();

  constructor(canvas: HTMLCanvasElement) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(PALETTE.FOG_MIST);
    this.scene.fog = new THREE.FogExp2(PALETTE.FOG_MIST, 0.014);

    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;

    // Narrow-FOV isometric diorama camera (Tunic-style)
    this.camera = new THREE.PerspectiveCamera(32, width / height, 0.5, 160);
    this.camera.position.copy(this.cameraOffset);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    // Light Rig (ART_BIBLE Section 2)
    this.hemiLight = new THREE.HemisphereLight(PALETTE.HEMI_SKY, PALETTE.HEMI_GROUND, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(PALETTE.SUN_LIGHT, 2.1);
    this.sunLight.position.set(20, 26, 12);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 80;
    const shadowBound = 24;
    this.sunLight.shadow.camera.left = -shadowBound;
    this.sunLight.shadow.camera.right = shadowBound;
    this.sunLight.shadow.camera.top = shadowBound;
    this.sunLight.shadow.camera.bottom = -shadowBound;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Opposite cool rim light to separate character silhouettes from floors
    this.rimLight = new THREE.DirectionalLight(PALETTE.RIM_LIGHT, 0.55);
    this.rimLight.position.set(-16, 12, -18);
    this.scene.add(this.rimLight);

    this.levelGroup = new THREE.Group();
    this.scene.add(this.levelGroup);

    // Gradient Sky Dome so floating islands sit in a sunlit sky instead of a flat gray void
    this.scene.add(createSkyDome());

    // Selective Bloom Post-Processing (ART_BIBLE Section 2)
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.42, // strength
      0.55, // radius
      0.92  // threshold
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
  }

  public applyBiome(biome: LevelBiome): void {
    this.scene.background = new THREE.Color(biome.skyColor);
    this.scene.fog = new THREE.FogExp2(biome.fogColor, biome.fogDensity);
    this.sunLight.color.setHex(biome.sunColor);
    this.hemiLight.color.setHex(biome.hemiSky);
    this.hemiLight.groundColor.setHex(biome.hemiGround);
  }

  public clearLevel(): void {
    while (this.levelGroup.children.length > 0) {
      const child = this.levelGroup.children[0];
      this.levelGroup.remove(child);
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mat = mesh.material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => m.dispose());
          } else if (mat) {
            mat.dispose();
          }
        }
      });
    }
  }

  public snapCamera(x: number, y: number, z: number): void {
    this.cameraTarget.set(x, y, z);
    this.camera.position.set(
      x + this.cameraOffset.x,
      y + this.cameraOffset.y,
      z + this.cameraOffset.z
    );
    this.camera.lookAt(this.cameraTarget);
    this.sunLight.position.set(x + 20, y + 26, z + 12);
    this.sunLight.target.position.set(x, y, z);
  }

  public updateCamera(targetX: number, targetY: number, targetZ: number, dt: number): void {
    const smooth = 1 - Math.exp(-8 * dt);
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

    // Keep shadow frustum centered near active hero
    this.sunLight.position.set(
      this.cameraTarget.x + 20,
      this.cameraTarget.y + 26,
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
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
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
    this.camera.aspect = width / height;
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

/**
 * Creates a crisp dark blob shadow disc for Tunic-style jump readability.
 */
export function createBlobShadow(radius = 0.55, opacity = 0.28): THREE.Mesh {
  const geo = new THREE.CircleGeometry(radius, 18);
  geo.rotateX(-Math.PI / 2);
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

/**
 * Creates a subtle additive glow halo around luminous cores.
 */
export function createAdditiveHalo(color: number, radius = 0.6, opacity = 0.35): THREE.Mesh {
  const geo = new THREE.SphereGeometry(radius, 12, 12);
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
 * Creates a lightweight gradient sky dome (warm horizon -> serene azure zenith).
 */
export function createSkyDome(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(115, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(0x7eb8da) },
      uMidColor: { value: new THREE.Color(PALETTE.FOG_MIST) },
      uBottomColor: { value: new THREE.Color(PALETTE.FOG_GOLDEN) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uBottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(uMidColor, uTopColor, smoothstep(0.0, 0.55, max(h, 0.0)));
        col = mix(col, uBottomColor, smoothstep(0.0, -0.35, min(h, 0.0)));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

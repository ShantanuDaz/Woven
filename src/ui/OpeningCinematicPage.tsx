import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ArrowRight, ArrowLeft, SkipForward, Sparkles } from 'lucide-react';
import { PALETTE } from '../engine/Palette';
import { createSkyDome } from '../engine/SceneManager';
import { useGameStore } from '../store/useGameStore';
import { BEATS, createCloudTexture, createEarthTexture } from '../opening-acts/shared';
import { createAct1Antarctica } from '../opening-acts/Act1Antarctica';
import { createAct2Terraforming } from '../opening-acts/Act2Terraforming';
import { createAct3Awakening } from '../opening-acts/Act3Awakening';

export function OpeningCinematicPage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const beatRef = useRef(0);
  const actTimeRef = useRef(0);
  const [beatIndex, setBeatIndex] = useState(0);

  const hasSavedProfile = useGameStore((s) => s.hasSavedProfile);
  const setScreen = useGameStore((s) => s.setScreen);

  const finishCinematic = () => {
    setScreen(hasSavedProfile ? 'resting-hub' : 'character-setup');
  };

  useEffect(() => {
    beatRef.current = beatIndex;
    actTimeRef.current = 0;
  }, [beatIndex]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const scene = new THREE.Scene();
    const width = window.innerWidth;
    const height = window.innerHeight;
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.4, 240);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    // ART_BIBLE Light Rig
    scene.add(new THREE.HemisphereLight(PALETTE.HEMI_SKY, PALETTE.HEMI_GROUND, 0.85));
    const sun = new THREE.DirectionalLight(PALETTE.SUN_LIGHT, 2.1);
    sun.position.set(16, 22, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(sun);
    const rim = new THREE.DirectionalLight(PALETTE.RIM_LIGHT, 0.65);
    rim.position.set(-14, 10, -14);
    scene.add(rim);

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(width, height), 0.42, 0.55, 0.92);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    // Deep space starfield (only shown during Act I orbital Earth zoom)
    const starCount = 450;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 65 + Math.random() * 45;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPos[i * 3 + 2] = r * Math.cos(phi);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xe6f4ff, size: 0.25, transparent: true, opacity: 0.85 })
    );
    scene.add(stars);

    const skyDome = createSkyDome();
    skyDome.visible = false;
    scene.add(skyDome);

    const earthTex = createEarthTexture();
    const cloudTex = createCloudTexture();

    const acts = [
      createAct1Antarctica(earthTex, cloudTex),
      createAct2Terraforming(),
      createAct3Awakening(earthTex, cloudTex),
    ];
    for (const act of acts) {
      scene.add(act.group);
    }

    let rafId = 0;
    let totalT = 0;
    let last = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      totalT += dt;
      actTimeRef.current += dt;

      const active = beatRef.current;
      for (let i = 0; i < acts.length; i++) {
        acts[i].group.visible = i === active;
      }
      acts[active]?.update(actTimeRef.current, totalT, dt, camera, scene, stars, skyDome);

      composer.render();
    };
    rafId = requestAnimationFrame(animate);

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      composer.setSize(w, h);
      bloom.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      for (const act of acts) act.dispose();
      earthTex.dispose();
      cloudTex.dispose();
      composer.dispose();
      renderer.dispose();
    };
  }, []);

  const beat = BEATS[beatIndex];
  const isLast = beatIndex === BEATS.length - 1;

  return (
    <div className="cinematic-shell">
      <canvas ref={canvasRef} className="cinematic-canvas" />

      <div className="cinematic-top-bar">
        <span className="brand-pill">
          <Sparkles size={13} /> WOVEN
        </span>
        <button type="button" className="hud-btn" onClick={finishCinematic}>
          Skip <SkipForward size={14} />
        </button>
      </div>

      <div className="cinematic-caption-wrap">
        <div className="glass-card cinematic-caption-card">
          <div className="story-chapter" style={{ color: '#5ef2ff' }}>
            {beat.tag}
          </div>
          <h2>{beat.title}</h2>
          <p>{beat.caption}</p>

          <div className="story-footer">
            <div className="story-dots">
              {BEATS.map((_, i) => (
                <span
                  key={i}
                  className={`story-dot ${i === beatIndex ? 'active' : ''}`}
                  style={i === beatIndex ? { background: '#38d9c0' } : undefined}
                />
              ))}
            </div>

            <div className="chip-row">
              {beatIndex > 0 && (
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={() => setBeatIndex((i) => i - 1)}
                >
                  <ArrowLeft size={14} /> Back
                </button>
              )}
              {!isLast ? (
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  onClick={() => setBeatIndex((i) => i + 1)}
                >
                  Next <ArrowRight size={14} />
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  onClick={finishCinematic}
                >
                  {hasSavedProfile ? 'Return to Sanctuary' : 'Create Your Hero'}{' '}
                  <ArrowRight size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

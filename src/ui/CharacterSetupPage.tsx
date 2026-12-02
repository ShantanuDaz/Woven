import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Sparkles, ArrowRight, UserCheck } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import type { HeroProfile, HoodStyle } from '../store/journeyDb';
import { Hero } from '../entities/Hero';
import { PALETTE } from '../engine/Palette';

const CLOAK_PALETTE = [
  { label: 'Cyan Resonance', hex: '#38D9C0' },
  { label: 'Amber Resonance', hex: '#F2A649' },
  { label: 'Terracotta', hex: '#C87D55' },
  { label: 'Sunlit Sage', hex: '#5C8D62' },
  { label: 'Violet Static', hex: '#8B5CF6' },
  { label: 'Aether Teal', hex: '#5BA8A0' },
];

const TUNIC_PALETTE = [
  { label: 'Limestone', hex: '#D8D2C5' },
  { label: 'Mid Stone', hex: '#A6A29A' },
  { label: 'Slate', hex: '#686B7A' },
  { label: 'Warm Wood', hex: '#8F563B' },
];

const GLOW_PALETTE = [
  { label: 'Cyan Core', hex: '#99FFF0' },
  { label: 'Amber Core', hex: '#FFE29A' },
  { label: 'Sunlit Tip', hex: '#78A873' },
  { label: 'Alert Rose', hex: '#E11D48' },
];

const HOOD_STYLES: Array<{ id: HoodStyle; label: string }> = [
  { id: 'pointed', label: 'Traveler Hood' },
  { id: 'crown', label: 'Resonant Crown' },
  { id: 'cowl', label: 'Draped Cowl' },
];

function HeroPreview3D({
  cloakColor,
  tunicColor,
  glowColor,
  hoodStyle,
}: {
  cloakColor: string;
  tunicColor: string;
  glowColor: string;
  hoodStyle: HoodStyle;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroRef = useRef<Hero | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 220 / 240, 0.2, 40);
    camera.position.set(2.8, 2.3, 3.2);
    camera.lookAt(0, 0.85, 0);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(220, 240, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    scene.add(new THREE.HemisphereLight(PALETTE.HEMI_SKY, PALETTE.HEMI_GROUND, 0.95));
    const sun = new THREE.DirectionalLight(PALETTE.SUN_LIGHT, 2.0);
    sun.position.set(4, 6, 3);
    scene.add(sun);
    const rim = new THREE.DirectionalLight(PALETTE.RIM_LIGHT, 0.7);
    rim.position.set(-4, 3, -4);
    scene.add(rim);

    // Sunlit stone pedestal
    const pedestal = new THREE.Mesh(
      new RoundedBoxGeometry(1.5, 0.35, 1.5, 2, 0.06),
      new THREE.MeshStandardMaterial({ color: PALETTE.STONE_MID, roughness: 0.78 })
    );
    pedestal.position.y = -0.18;
    scene.add(pedestal);

    const hero = new Hero();
    heroRef.current = hero;
    scene.add(hero.group);
    scene.add(hero.shadow);

    let rafId = 0;
    let t = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      t += 0.016;
      hero.group.rotation.y = t * 0.7;
      hero.group.position.y = Math.sin(t * 2.2) * 0.04;
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      heroRef.current = null;
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    if (!heroRef.current) return;
    const fakeProfile: HeroProfile = {
      id: 'local-hero',
      name: '',
      cloakColor,
      tunicColor,
      glowColor,
      hoodStyle,
      audioMuted: false,
      touchMode: 'auto',
      highQuality: true,
      createdAt: 0,
    };
    heroRef.current.applyProfile(fakeProfile);
  }, [cloakColor, tunicColor, glowColor, hoodStyle]);

  return <canvas ref={canvasRef} width={220} height={240} style={{ display: 'block' }} />;
}

export function CharacterSetupPage() {
  const profile = useGameStore((s) => s.profile);
  const hasSavedProfile = useGameStore((s) => s.hasSavedProfile);
  const updateProfile = useGameStore((s) => s.updateProfile);
  const setScreen = useGameStore((s) => s.setScreen);

  const [name, setName] = useState(profile.name);
  const [cloakColor, setCloakColor] = useState(profile.cloakColor);
  const [tunicColor, setTunicColor] = useState(profile.tunicColor);
  const [glowColor, setGlowColor] = useState(profile.glowColor);
  const [hoodStyle, setHoodStyle] = useState<HoodStyle>(profile.hoodStyle);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await updateProfile({
      name: name.trim() || 'Lyra',
      cloakColor,
      tunicColor,
      glowColor,
      hoodStyle,
    });
    setSaving(false);
    setScreen('resting-hub');
  };

  return (
    <div className="screen-backdrop">
      <form className="glass-card setup-card" onSubmit={handleSave}>
        <div className="brand-header">
          <span className="brand-pill">
            <Sparkles size={14} /> WOVEN
          </span>
          <h1>{hasSavedProfile ? 'Refine Your Awakened Hero' : 'Awaken Your Hero'}</h1>
          <p className="muted-copy">
            Your Resonance Gene shielded you from The Canopy&apos;s sleep pulse. Shape your
            traveler before entering the Sanctuary.
          </p>
        </div>

        <div className="setup-grid">
          {/* Live 3D Hero Preview */}
          <div className="hero-preview-box">
            <HeroPreview3D
              cloakColor={cloakColor}
              tunicColor={tunicColor}
              glowColor={glowColor}
              hoodStyle={hoodStyle}
            />
            <div className="preview-name">{name.trim() || 'Lyra'}</div>
          </div>

          {/* Controls */}
          <div className="setup-fields">
            <label htmlFor="hero-name" className="field-label">
              <span>Hero Name</span>
              <input
                id="hero-name"
                name="heroName"
                type="text"
                maxLength={18}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name..."
                className="text-input"
              />
            </label>

            <div className="field-group">
              <span className="field-title">Headgear</span>
              <div className="chip-row">
                {HOOD_STYLES.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    className={`choice-chip ${hoodStyle === h.id ? 'selected' : ''}`}
                    onClick={() => setHoodStyle(h.id)}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="field-group">
              <span className="field-title">Cloak Color</span>
              <div className="swatch-row">
                {CLOAK_PALETTE.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    aria-label={c.label}
                    className={`color-swatch ${cloakColor.toUpperCase() === c.hex ? 'selected' : ''}`}
                    style={{ background: c.hex }}
                    onClick={() => setCloakColor(c.hex)}
                  />
                ))}
              </div>
            </div>

            <div className="field-group">
              <span className="field-title">Tunic &amp; Scarf</span>
              <div className="swatch-row">
                {TUNIC_PALETTE.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    aria-label={c.label}
                    className={`color-swatch ${tunicColor.toUpperCase() === c.hex ? 'selected' : ''}`}
                    style={{ background: c.hex }}
                    onClick={() => setTunicColor(c.hex)}
                  />
                ))}
              </div>
            </div>

            <div className="field-group">
              <span className="field-title">Resonance Glow</span>
              <div className="swatch-row">
                {GLOW_PALETTE.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    aria-label={c.label}
                    className={`color-swatch ${glowColor.toUpperCase() === c.hex ? 'selected' : ''}`}
                    style={{ background: c.hex }}
                    onClick={() => setGlowColor(c.hex)}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="card-footer-actions">
          {hasSavedProfile && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setScreen('resting-hub')}
            >
              Cancel
            </button>
          )}
          <button type="submit" className="btn-primary" disabled={saving}>
            {hasSavedProfile ? <UserCheck size={16} /> : <ArrowRight size={16} />}
            {saving ? 'Saving...' : hasSavedProfile ? 'Save Hero' : 'Enter Sanctuary'}
          </button>
        </div>
      </form>
    </div>
  );
}

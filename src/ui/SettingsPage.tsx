import { useState } from 'react';
import {
  ArrowLeft,
  Volume2,
  VolumeX,
  Smartphone,
  Sparkles,
  UserCog,
  Trash2,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import type { TouchControlMode } from '../store/journeyDb';

export function SettingsPage() {
  const profile = useGameStore((s) => s.profile);
  const returnScreen = useGameStore((s) => s.returnScreen);
  const updateProfile = useGameStore((s) => s.updateProfile);
  const setScreen = useGameStore((s) => s.setScreen);
  const wipeAllSaves = useGameStore((s) => s.wipeAllSaves);

  const [confirmWipe, setConfirmWipe] = useState(false);

  const touchOptions: Array<{ id: TouchControlMode; label: string }> = [
    { id: 'auto', label: 'Auto Detect' },
    { id: 'always', label: 'Always On (Mobile)' },
    { id: 'desktop', label: 'Desktop Only' },
  ];

  return (
    <div className="screen-backdrop">
      <div className="glass-card settings-card">
        <div className="page-top-bar">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setScreen(returnScreen)}
          >
            <ArrowLeft size={15} /> Back
          </button>
          <h2>Settings</h2>
          <div style={{ width: 70 }} />
        </div>

        <div className="settings-list">
          {/* Audio */}
          <div className="setting-row">
            <div>
              <div className="setting-title">Sound &amp; Ambience</div>
              <div className="setting-desc">Harmonic chimes, sever pulses &amp; footsteps</div>
            </div>
            <button
              type="button"
              className={`choice-chip ${!profile.audioMuted ? 'selected' : ''}`}
              onClick={() => void updateProfile({ audioMuted: !profile.audioMuted })}
            >
              {profile.audioMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
              {profile.audioMuted ? 'Muted' : 'Enabled'}
            </button>
          </div>

          {/* Touch Controls */}
          <div className="setting-row">
            <div>
              <div className="setting-title">
                <Smartphone size={14} style={{ display: 'inline', marginRight: 6 }} />
                Controls Mode
              </div>
              <div className="setting-desc">On-screen virtual thumbstick &amp; action buttons</div>
            </div>
            <div className="chip-row">
              {touchOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`choice-chip ${profile.touchMode === opt.id ? 'selected' : ''}`}
                  onClick={() => void updateProfile({ touchMode: opt.id })}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Graphics Quality */}
          <div className="setting-row">
            <div>
              <div className="setting-title">
                <Sparkles size={14} style={{ display: 'inline', marginRight: 6 }} />
                Render Resolution
              </div>
              <div className="setting-desc">Higher sharpness vs. maximum battery life</div>
            </div>
            <button
              type="button"
              className={`choice-chip ${profile.highQuality ? 'selected' : ''}`}
              onClick={() => void updateProfile({ highQuality: !profile.highQuality })}
            >
              {profile.highQuality ? 'Crisp (Up to 2x)' : 'Performance (1x)'}
            </button>
          </div>

          {/* Edit Hero */}
          <div className="setting-row">
            <div>
              <div className="setting-title">Awakened Hero</div>
              <div className="setting-desc">Customize name, cloak, tunic, and resonance glow</div>
            </div>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setScreen('character-setup')}
            >
              <UserCog size={15} /> Edit Character
            </button>
          </div>

          {/* Reset Saves */}
          <div className="setting-row danger-row">
            <div>
              <div className="setting-title">Saved Progress</div>
              <div className="setting-desc">Erase hero profile and all recorded Journeys</div>
            </div>
            {!confirmWipe ? (
              <button
                type="button"
                className="btn-danger"
                onClick={() => setConfirmWipe(true)}
              >
                <Trash2 size={14} /> Reset All
              </button>
            ) : (
              <div className="chip-row">
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => void wipeAllSaves()}
                >
                  Confirm Wipe
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setConfirmWipe(false)}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

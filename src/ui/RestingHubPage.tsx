import { useState } from 'react';
import {
  Settings,
  Plus,
  Play,
  Users,
  Compass,
  Trash2,
  UserCog,
  Sparkles,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function RestingHubPage() {
  const profile = useGameStore((s) => s.profile);
  const journeys = useGameStore((s) => s.journeys);
  const openSettings = useGameStore((s) => s.openSettings);
  const setScreen = useGameStore((s) => s.setScreen);
  const createJourney = useGameStore((s) => s.createJourney);
  const launchJourney = useGameStore((s) => s.launchJourney);
  const removeJourney = useGameStore((s) => s.removeJourney);

  const [showNewForm, setShowNewForm] = useState(journeys.length === 0);
  const [journeyName, setJourneyName] = useState('');
  const [partyInput, setPartyInput] = useState('');
  const [creating, setCreating] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    const companions = partyInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);
    const created = await createJourney(journeyName, companions);
    setCreating(false);
    setJourneyName('');
    setPartyInput('');
    setShowNewForm(false);
    launchJourney(created.id);
  };

  return (
    <div className="screen-backdrop">
      <div className="glass-card hub-card">
        {/* Top Sanctuary Bar */}
        <div className="hub-header">
          <div className="hero-badge">
            <span
              className="hero-dot"
              style={{
                background: profile.cloakColor,
                boxShadow: `0 0 12px ${profile.glowColor}`,
              }}
            />
            <div>
              <div className="hub-welcome">Sanctuary Resting Grounds</div>
              <div className="hub-hero-name">{profile.name}</div>
            </div>
          </div>

          <div className="chip-row">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setScreen('opening-cinematic')}
            >
              <Sparkles size={15} /> Story
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setScreen('character-setup')}
            >
              <UserCog size={15} /> Hero
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => openSettings('resting-hub')}
            >
              <Settings size={15} /> Settings
            </button>
          </div>
        </div>

        {/* Journeys Section */}
        <div className="hub-section-head">
          <h2>
            <Compass size={18} style={{ display: 'inline', marginRight: 8 }} />
            Your Journeys ({journeys.length})
          </h2>
          {!showNewForm && (
            <button
              type="button"
              className="btn-primary btn-sm"
              onClick={() => setShowNewForm(true)}
            >
              <Plus size={15} /> New Journey
            </button>
          )}
        </div>

        {/* New Journey Form */}
        {showNewForm && (
          <form className="new-journey-box" onSubmit={handleCreate}>
            <div className="new-journey-grid">
              <label htmlFor="journey-name" className="field-label">
                <span>Journey Name</span>
                <input
                  id="journey-name"
                  name="journeyName"
                  type="text"
                  maxLength={28}
                  value={journeyName}
                  onChange={(e) => setJourneyName(e.target.value)}
                  placeholder={`${profile.name}'s Awakening`}
                  className="text-input"
                />
              </label>
              <label htmlFor="party-companions" className="field-label">
                <span>Party Companions (1–4 names, comma-separated, optional)</span>
                <input
                  id="party-companions"
                  name="partyCompanions"
                  type="text"
                  value={partyInput}
                  onChange={(e) => setPartyInput(e.target.value)}
                  placeholder="e.g. Aria, Kael (leave blank for solo)"
                  className="text-input"
                />
              </label>
            </div>
            <div className="card-footer-actions">
              {journeys.length > 0 && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowNewForm(false)}
                >
                  Cancel
                </button>
              )}
              <button type="submit" className="btn-primary" disabled={creating}>
                <Sparkles size={15} />
                {creating ? 'Creating...' : 'Begin Journey'}
              </button>
            </div>
          </form>
        )}

        {/* Saved Journeys List */}
        <div className="journey-list">
          {journeys.length === 0 && !showNewForm ? (
            <div className="empty-journeys">
              No journeys recorded yet. Start a new Journey to awaken the world.
            </div>
          ) : (
            journeys.map((j) => (
              <div key={j.id} className="journey-item">
                <div className="journey-info">
                  <div className="journey-title">{j.name}</div>
                  <div className="journey-meta">
                    <span>
                      <Users size={12} style={{ display: 'inline', marginRight: 4 }} />
                      {j.partyMembers.join(', ')} ({j.partyMembers.length}/5)
                    </span>
                    <span>Region: {j.currentRegion.toUpperCase()}</span>
                    <span>Levels: {j.completedLevels.length}/75</span>
                  </div>
                  {j.timeline.length > 0 && (
                    <div className="journey-latest">
                      Latest: {j.timeline[0].summary}
                    </div>
                  )}
                </div>

                <div className="journey-actions">
                  <button
                    type="button"
                    className="btn-primary btn-sm"
                    onClick={() => launchJourney(j.id)}
                  >
                    <Play size={14} /> {j.hasSeenIntro ? 'Resume' : 'Start'}
                  </button>
                  <button
                    type="button"
                    className="btn-icon-danger"
                    title="Delete Journey"
                    onClick={() => void removeJourney(j.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

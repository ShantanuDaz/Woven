import { ArrowRight, Sparkles } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function StoryIntroPage() {
  const markIntroSeenAndPlay = useGameStore((s) => s.markIntroSeenAndPlay);
  const profile = useGameStore((s) => s.profile);

  return (
    <div className="screen-backdrop story-backdrop">
      <div className="glass-card story-card">
        <div className="story-top">
          <span className="story-chapter" style={{ color: '#ffe066' }}>
            <Sparkles size={13} /> REGION 1 · EUROPE
          </span>
        </div>

        <div className="story-body">
          <h1>The Path Ahead</h1>
          <p>
            To restore the sleeping world, you must journey across seven bio-terraformed regions,
            recovering Resonance Shards and unlocking each Overlord&apos;s Master Key.
          </p>
          <p>
            You do not destroy—channel <strong>Mind Sever</strong> to free collared wildlife
            and gently power down Sentry Bots. Only one other human walks awake:{' '}
            <strong>Vaelen</strong>, Second-in-Command to The Canopy.
          </p>
          <p className="story-hero-call">
            Step into the sunlight, <strong>{profile.name}</strong>.
          </p>
        </div>

        <div className="story-footer" style={{ justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn-primary"
            onClick={() => void markIntroSeenAndPlay()}
          >
            Enter Sunlit Piazza <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

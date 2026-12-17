import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type LeaderboardEntry = {
  teamName: string;
  totalPoints: number;
  rank: number;
};

type LeaderboardState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'loaded'; leaderboard: LeaderboardEntry[] };

export default function Leaderboard() {
  const [state, setState] = useState<LeaderboardState>({ status: 'loading' });

  useEffect(() => {
    getJson<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard')
      .then(({ leaderboard }) => setState({ status: 'loaded', leaderboard }))
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : 'Unknown error';
        setState({ status: 'error', message });
      });
  }, []);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Leaderboard</h2>
        <p>Compare team point totals.</p>
        {state.status === 'loading' && <p role="status">Loading leaderboard...</p>}
        {state.status === 'error' && <p role="alert">Unable to load leaderboard: {state.message}</p>}
        {state.status === 'loaded' && state.leaderboard.length === 0 && (
          <p role="status">No leaderboard rankings yet.</p>
        )}
        {state.status === 'loaded' && state.leaderboard.length > 0 && (
          <ol>
            {state.leaderboard.map((entry, index) => (
              <li key={`${entry.teamName}-${index}`}>
                {entry.rank}. {entry.teamName} - {entry.totalPoints} points
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

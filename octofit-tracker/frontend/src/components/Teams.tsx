import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Team = {
  _id?: string;
  name: string;
  members: Array<string | { name?: string; email?: string }>;
};

type TeamState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'loaded'; teams: Team[] };

export default function Teams() {
  const [state, setState] = useState<TeamState>({ status: 'loading' });

  useEffect(() => {
    getJson<{ teams: Team[] }>('/api/teams')
      .then(({ teams }) => setState({ status: 'loaded', teams }))
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : 'Unknown error';
        setState({ status: 'error', message });
      });
  }, []);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Teams</h2>
        <p>Manage teams and members.</p>
        {state.status === 'loading' && <p role="status">Loading teams...</p>}
        {state.status === 'error' && <p role="alert">Unable to load teams: {state.message}</p>}
        {state.status === 'loaded' && state.teams.length === 0 && (
          <p role="status">No teams yet.</p>
        )}
        {state.status === 'loaded' && state.teams.length > 0 && (
          <ul>
            {state.teams.map((team, index) => (
              <li key={team._id ?? index}>
                {team.name}
                {team.members.length > 0 && (
                  <> - Members: {team.members.map((member) => typeof member === 'string' ? member : member.name ?? member.email ?? 'Unnamed member').join(', ')}</>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

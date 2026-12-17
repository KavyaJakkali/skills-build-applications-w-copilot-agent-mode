import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Suggestion = {
  _id?: string;
  title: string;
  reason: string;
};

type WorkoutState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'loaded'; suggestions: Suggestion[] };

export default function Workouts() {
  const [state, setState] = useState<WorkoutState>({ status: 'loading' });

  useEffect(() => {
    getJson<{ suggestions: Suggestion[] }>('/api/workouts/suggestions/mona%40example.com')
      .then(({ suggestions }) => setState({ status: 'loaded', suggestions }))
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : 'Unknown error';
        setState({ status: 'error', message });
      });
  }, []);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Workout suggestions</h2>
        <p>Recommend workouts from activity patterns.</p>
        {state.status === 'loading' && <p role="status">Loading workout suggestions...</p>}
        {state.status === 'error' && <p role="alert">Unable to load workout suggestions: {state.message}</p>}
        {state.status === 'loaded' && state.suggestions.length === 0 && (
          <p role="status">No workout suggestions yet.</p>
        )}
        {state.status === 'loaded' && state.suggestions.length > 0 && (
          <ul>
            {state.suggestions.map((suggestion, index) => (
              <li key={suggestion._id ?? index}>{suggestion.title} - {suggestion.reason}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

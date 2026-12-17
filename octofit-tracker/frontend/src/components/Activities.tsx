import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Activity = {
  _id?: string;
  type: string;
  minutes: number;
  points: number;
};

type ActivityState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'loaded'; activities: Activity[] };

export default function Activities() {
  const [state, setState] = useState<ActivityState>({ status: 'loading' });

  useEffect(() => {
    getJson<{ activities: Activity[] }>('/api/activities')
      .then(({ activities }) => setState({ status: 'loaded', activities }))
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : 'Unknown error';
        setState({ status: 'error', message });
      });
  }, []);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Activities</h2>
        <p>Track student activity minutes and points.</p>
        {state.status === 'loading' && <p role="status">Loading activities...</p>}
        {state.status === 'error' && <p role="alert">Unable to load activities: {state.message}</p>}
        {state.status === 'loaded' && state.activities.length === 0 && (
          <p role="status">No activities yet.</p>
        )}
        {state.status === 'loaded' && state.activities.length > 0 && (
          <ul>
            {state.activities.map((activity, index) => (
              <li key={activity._id ?? index}>
                {activity.type} - {activity.minutes} minutes - {activity.points} points
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

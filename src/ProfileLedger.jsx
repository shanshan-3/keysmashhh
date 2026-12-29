import { parseMode } from "./engine.js";
import { formatMode } from "./history.js";
import ProfileImprovement from "./ProfileImprovement.jsx";
import ProfileActivity from "./ProfileActivity.jsx";

function formatTypingTime(seconds) {
  if (seconds == null) return "N/A";
  const total = Math.round(Number(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours) return `${hours}h ${minutes}m`;
  if (minutes) return `${minutes}m ${total % 60}s`;
  return `${total}s`;
}

const extrasRank = (mode) =>
  (mode.punctuation ? 1 : 0) + (mode.numbers ? 2 : 0);

// Timed tests, then word tests, then old tests that had both limits.
function compareModes(a, b) {
  const first = parseMode(a.mode);
  const second = parseMode(b.mode);
  if (first && second)
    return (
      !!(first.words && first.seconds) - !!(second.words && second.seconds) ||
      (first.words || 0) - (second.words || 0) ||
      (first.seconds || 0) - (second.seconds || 0) ||
      extrasRank(first) - extrasRank(second)
    );
  if (first || second) return first ? -1 : 1;
  return a.mode.localeCompare(b.mode, "en");
}

export default function ProfileLedger({ profile, children, onRace }) {
  const records = profile?.personal_bests || [];
  const practicedModes = [...records].sort(
    (a, b) =>
      b.run_count - a.run_count ||
      b.wpm - a.wpm ||
      a.mode.localeCompare(b.mode, "en"),
  );
  const featured = practicedModes.slice(0, 4);
  const allModes = [...records].sort(compareModes);

  return (
    <>
      {profile && (
        <>
          <dl className="profile-totals">
            <div>
              <dt>Tests finished</dt>
              <dd>{profile.run_count}</dd>
            </div>
            <div>
              <dt>Usual words a minute</dt>
              <dd>{profile.average_wpm ?? "N/A"}</dd>
            </div>
            <div>
              <dt>Keys right</dt>
              <dd>
                {profile.average_accuracy == null
                  ? "N/A"
                  : `${profile.average_accuracy}%`}
              </dd>
            </div>
            <div>
              <dt>Time spent typing</dt>
              <dd>{formatTypingTime(profile.recorded_typing_seconds)}</dd>
            </div>
          </dl>
          <p className="profile-data-note">Counts tests saved online.</p>
        </>
      )}
      {children}
      {!profile ? null : Number(profile.run_count) === 0 ? (
        <section className="state-panel">
          <h2>No saved tests yet.</h2>
          <p>Scores appear here after the first test saved online.</p>
        </section>
      ) : (
        <section
          className="profile-records"
          aria-labelledby="profile-records-title"
        >
          <div className="section-heading">
            <h2 id="profile-records-title">Personal records.</h2>
          </div>
          <ol className="record-sheet">
            {featured.map((record, index) => (
              <li key={record.mode}>
                <span className="record-number" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="record-mode">
                  <h3>{formatMode(record.mode)}</h3>
                  <span>
                    {record.run_count}{" "}
                    {Number(record.run_count) === 1 ? "test" : "tests"}
                  </span>
                </div>
                <strong className="record-wpm">
                  {record.wpm}
                  <small> words a minute</small>
                </strong>
                <span className="record-accuracy">
                  {record.accuracy}% accuracy
                </span>
                {onRace && (
                  <button
                    className="button record-race"
                    aria-label={`Race this score: ${formatMode(record.mode)}`}
                    onClick={() => onRace(record.mode)}
                  >
                    Race this score
                  </button>
                )}
              </li>
            ))}
          </ol>
          <details className="all-records">
            <summary>See all test types ({records.length})</summary>
            <div
              className="table-scroll"
              role="region"
              aria-label="All personal records"
              tabIndex={0}
            >
              <table>
                <thead>
                  <tr>
                    <th scope="col">Test type</th>
                    <th scope="col">Best words a minute</th>
                    <th scope="col">Accuracy</th>
                    <th scope="col">Tests</th>
                    {onRace && <th scope="col">Race</th>}
                  </tr>
                </thead>
                <tbody>
                  {allModes.map((record) => (
                    <tr key={record.mode}>
                      <th scope="row">{formatMode(record.mode)}</th>
                      <td>{record.wpm}</td>
                      <td>{record.accuracy}%</td>
                      <td>{record.run_count}</td>
                      {onRace && (
                        <td>
                          <button
                            className="text-button"
                            aria-label={`Race this score: ${formatMode(record.mode)}`}
                            onClick={() => onRace(record.mode)}
                          >
                            Race this score
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>
      )}
      {profile && (
        <ProfileImprovement
          modes={practicedModes}
          trends={profile.weekly_mode_trends}
        />
      )}
      {profile && <ProfileActivity activity={profile.weekly_activity || []} />}
    </>
  );
}

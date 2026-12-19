import { backend } from '../data';
import { useRoom } from '../room';
import { isNewYearsDay, nextNewYear, pad, splitCountdown, timeAgo, useNow } from '../hooks';
import { Back, Lantern } from '../components/Icons';

export default function LanternWall() {
  const { room, me, go, run } = useRoom();
  const now = useNow();
  const c = splitCountdown(now);
  const newYear = isNewYearsDay(new Date(now));

  const members = [...room.members].sort((a, b) => Number(b.lanternLit) - Number(a.lanternLit) || a.name.localeCompare(b.name));
  const lit = members.filter((m) => m.lanternLit).length;
  const myLit = !!room.members.find((m) => m.id === me.id)?.lanternLit;
  const latestNote = [...room.notes].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

  return (
    <div className="screen night">
      <svg className="stars" viewBox="0 0 390 220" preserveAspectRatio="none" aria-hidden="true">
        {[[40, 120, 1.5], [120, 40, 1], [200, 30, 1.5], [270, 60, 1], [360, 130, 1.5], [90, 200, 1], [310, 190, 1], [160, 90, 1]].map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#FFF4E2" />
        ))}
      </svg>

      <div className="topbar" style={{ position: 'relative', justifyContent: 'space-between' }}>
        <button type="button" className="icon-btn" aria-label="Back to the room" onClick={() => go('room')}>
          <Back />
        </button>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 999, background: 'var(--coral)', color: 'var(--ink)', fontSize: 13, fontWeight: 800, letterSpacing: 1, textTransform: 'uppercase' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--ink)' }} /> Live
        </span>
      </div>

      <div style={{ position: 'relative' }}>
        <h1 className="h-display" style={{ fontSize: 30 }}>Lantern wall</h1>
        <p style={{ margin: '2px 0 0', fontSize: 15, color: 'var(--muted)' }}>Every homie who's coming lights a lantern.</p>
      </div>

      {newYear ? (
        <p className="h-display" style={{ position: 'relative', fontSize: 34, color: 'var(--amber)', textAlign: 'center' }}>Happy New Year, homies!</p>
      ) : (
        <>
          <div className="clock" style={{ position: 'relative' }} role="timer" aria-label={`${c.days} days, ${c.hours} hours, ${c.minutes} minutes to midnight`}>
            <div><b>{pad(c.days)}</b><span>days</span></div>
            <div><b>{pad(c.hours)}</b><span>hrs</span></div>
            <div><b>{pad(c.minutes)}</b><span>min</span></div>
            <div><b>{pad(c.seconds)}</b><span>sec</span></div>
          </div>
          <span style={{ position: 'relative', marginTop: -6, textAlign: 'center', fontSize: 14, color: 'var(--muted)' }}>
            to midnight, 1 January {nextNewYear(new Date(now)).getFullYear()}
          </span>
        </>
      )}

      <div className="row" style={{ position: 'relative', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h2 className="eyebrow">Who's coming</h2>
        <span style={{ fontSize: 14, fontWeight: 700 }}>
          <span style={{ color: 'var(--amber)' }}>{lit} lit</span> · <span style={{ color: 'var(--muted)' }}>{members.length - lit} not yet</span>
        </span>
      </div>

      <div className="lanterns" style={{ position: 'relative' }}>
        {members.map((m) => (
          <div key={m.id} className={`lantern${m.lanternLit ? ' lit' : ''}`}>
            <span className="string" />
            <span className="cap" />
            <span
              className="body"
              style={m.lanternLit ? { background: m.color, borderColor: m.color, boxShadow: `0 0 18px ${m.color}AA` } : undefined}
            >
              {m.name.trim()[0]?.toUpperCase()}
            </span>
            <span className="base" />
            <span className="name">{m.id === me.id ? 'You' : m.name}</span>
          </div>
        ))}
      </div>

      <button
        type="button"
        className={`btn ${myLit ? 'btn-amber' : 'btn-outline'}`}
        style={{ position: 'relative' }}
        aria-pressed={myLit}
        onClick={() => run(() => backend.setLantern(me.id, !myLit))}
      >
        <Lantern size={18} />
        {myLit ? 'Your lantern is lit. See you there!' : 'Light my lantern, I’m coming'}
      </button>

      {latestNote && (
        <div className="card row" style={{ position: 'relative', padding: '10px 14px' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--sage)', flexShrink: 0 }} />
          <span style={{ fontSize: 14, fontWeight: 600, overflowWrap: 'anywhere' }}>
            {latestNote.authorName}: {latestNote.text.length > 70 ? `${latestNote.text.slice(0, 70)}…` : latestNote.text} · {timeAgo(latestNote.createdAt)}
          </span>
        </div>
      )}
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import { backend, DOOR_TAG_COLORS, type Session } from '../data';
import { Arrow, House } from '../components/Icons';

const NAME_KEY = 'homie-last-name';

export default function Join({ onEnter }: { onEnter: (s: Session) => void }) {
  const invitedCode = new URLSearchParams(window.location.search).get('code') ?? '';
  const [mode, setMode] = useState<'join' | 'create'>('join');
  const [code, setCode] = useState(invitedCode);
  const [partyName, setPartyName] = useState("Floor 3 New Year's");
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) ?? '');
  const [color, setColor] = useState(DOOR_TAG_COLORS[1]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const initial = name.trim()[0]?.toUpperCase() ?? 'A';

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    const me = { name: name.trim(), color };
    if (!me.name) return setError('Tell your floor what to call you.');
    if (mode === 'join' && !code.trim()) return setError('Enter the room code from your host.');
    if (mode === 'create' && !partyName.trim()) return setError('Give your party a name.');
    setBusy(true);
    try {
      localStorage.setItem(NAME_KEY, me.name);
      const session =
        mode === 'join' ? await backend.joinParty(code, me) : await backend.createParty(partyName.trim(), me);
      onEnter(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open the door. Try again.');
      setBusy(false);
    }
  }

  return (
    <form className="screen" onSubmit={submit}>
      <div className="row" style={{ gap: 8 }}>
        <House size={26} color="#F5B841" />
        <span className="h-display" style={{ fontSize: 22 }}>homie</span>
      </div>

      <DoorArt />

      <div>
        <h1 className="h-display" style={{ fontSize: 34, lineHeight: 1.1 }}>
          {mode === 'join' ? 'Knock knock.' : 'Open a party room.'}
        </h1>
        <p style={{ margin: '6px 0 0', color: 'var(--muted)', fontSize: 16, lineHeight: 1.4 }}>
          {mode === 'join'
            ? "Got a code from your floor? The party's behind this door."
            : "Name it, share the code, and everyone who's staying back can come in."}
        </p>
      </div>

      {mode === 'join' ? (
        <div className="field">
          <label className="eyebrow" htmlFor="code">Room code</label>
          <input
            id="code"
            className="input code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="HOMIE-7K2"
            autoCapitalize="characters"
            autoComplete="off"
          />
        </div>
      ) : (
        <div className="field">
          <label className="eyebrow" htmlFor="partyName">Party name</label>
          <input id="partyName" className="input" value={partyName} maxLength={40} onChange={(e) => setPartyName(e.target.value)} />
        </div>
      )}

      <div className="field">
        <label className="eyebrow" htmlFor="name">What does your floor call you?</label>
        <input id="name" className="input" value={name} maxLength={24} placeholder="Aisha" onChange={(e) => setName(e.target.value)} autoComplete="given-name" />
      </div>

      <div className="field">
        <span className="eyebrow" id="tagLabel">Pick your door tag</span>
        <div className="tag-picker" role="group" aria-labelledby="tagLabel">
          {DOOR_TAG_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={color === c}
              aria-label={`Door tag colour ${c}`}
              style={{ background: c }}
              onClick={() => setColor(c)}
            >
              {initial}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      <div className="spacer" />

      <button type="submit" className="btn btn-amber btn-block" disabled={busy}>
        {busy ? 'Opening…' : mode === 'join' ? 'Step inside' : 'Open the room'}
        {!busy && <Arrow />}
      </button>
      <button
        type="button"
        className="btn btn-sm"
        style={{ background: 'transparent', color: 'var(--amber)', textDecoration: 'underline' }}
        onClick={() => {
          setError('');
          setMode(mode === 'join' ? 'create' : 'join');
        }}
      >
        {mode === 'join' ? 'or open a new party room' : 'I have a code already'}
      </button>
    </form>
  );
}

function DoorArt() {
  const bulbs = [
    [38, 38, '#F5B841'], [66, 48, '#F0785A'], [96, 53, '#8FCB9B'],
    [126, 53, '#F5B841'], [156, 48, '#F0785A'], [184, 38, '#8FCB9B'],
  ] as const;
  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      <svg width="220" height="176" viewBox="0 10 220 180" role="img" aria-label="A hostel room door with fairy lights">
        <path d="M20 30 Q110 70 200 30" fill="none" stroke="#6B5E8A" strokeWidth="2" />
        {bulbs.map(([x, y, c]) => <circle key={x} cx={x} cy={y} r="5" fill={c} />)}
        <rect x="62" y="66" width="96" height="114" rx="6" fill="#3A3157" stroke="#6B5E8A" strokeWidth="2" />
        <rect x="74" y="80" width="72" height="40" rx="3" fill="none" stroke="#6B5E8A" strokeWidth="2" />
        <rect x="74" y="128" width="72" height="40" rx="3" fill="none" stroke="#6B5E8A" strokeWidth="2" />
        <circle cx="146" cy="128" r="4" fill="#F5B841" />
        <rect x="50" y="180" width="120" height="6" rx="3" fill="#F5B841" opacity=".85" />
      </svg>
    </div>
  );
}

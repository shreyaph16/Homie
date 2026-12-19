import { useEffect, useState } from 'react';
import { backend } from '../data';
import { buildActivityLog } from '../data/activity';
import { Tag, useRoom } from '../room';
import { isNewYearsDay, pad, splitCountdown, useNow } from '../hooks';
import { Board, Chevron, Clock, Copy, Jar, Kettle, Lantern, Pencil, Sparkle, Share } from '../components/Icons';

export default function Room() {
  const { room, me, go, toast, run, leave } = useRoom();
  const party = room.party!;
  const now = useNow();
  const c = splitCountdown(now);

  const [name, setName] = useState(party.name);
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  const [summarizing, setSummarizing] = useState(false);

  // Follow renames by other people, unless I'm typing.
  useEffect(() => {
    if (!editing) setName(party.name);
  }, [party.name, editing]);

  const inviteUrl = `${window.location.origin}${window.location.pathname}?code=${party.code}`;
  const inviteText = `Join "${party.name}" on Homie. Room code: ${party.code}`;

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(party.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast(`Room code: ${party.code}`);
    }
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: party.name, text: inviteText, url: inviteUrl });
      } catch {
        /* closed the share sheet */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(`${inviteText}\n${inviteUrl}`);
      toast('Invite link copied. Paste it in your floor group.');
    } catch {
      toast(inviteUrl);
    }
  }

  async function saveName() {
    setEditing(false);
    const next = name.trim();
    if (!next || next === party.name) return setName(party.name);
    await run(() => backend.renameParty(party.id, next));
  }

  async function catchMeUp() {
    setSummarizing(true);
    setSummary('');
    try {
      setSummary(await backend.catchMeUp(party.name, buildActivityLog(room)));
    } catch (e) {
      setSummary(e instanceof Error ? e.message : 'Catch me up is not available right now.');
    } finally {
      setSummarizing(false);
    }
  }

  const unseen = room.notes.filter((n) => !n.seenBy.includes(me.id)).length;
  const lit = room.members.filter((m) => m.lanternLit).length;
  const dishes = room.dishes.length;
  const doormat = [...room.members].sort((a, b) => Number(b.id === me.id) - Number(a.id === me.id));

  return (
    <div className="screen">
      <svg className="lights" viewBox="0 0 390 34" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 4 Q97 34 195 10 Q292 -6 390 20" fill="none" stroke="#6B5E8A" strokeWidth="2" />
        {[[30, 13, '#F5B841'], [75, 20, '#F0785A'], [120, 21, '#8FCB9B'], [165, 15, '#F5B841'], [210, 8, '#8EC5F0'], [255, 5, '#F0785A'], [300, 8, '#F5B841'], [345, 13, '#8FCB9B']].map(([x, y, f]) => (
          <circle key={x} cx={x} cy={y} r="5" fill={String(f)} />
        ))}
      </svg>

      <div className="field" style={{ gap: 4 }}>
        <label className="eyebrow" htmlFor="partyName">Your party · tap to rename</label>
        <div className="party-name">
          <input
            id="partyName"
            value={name}
            maxLength={40}
            onFocus={() => setEditing(true)}
            onChange={(e) => setName(e.target.value)}
            onBlur={saveName}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          />
          <Pencil color="#F5B841" />
        </div>
      </div>

      <div className="code-chip">
        <div className="grow" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
          <span className="eyebrow" style={{ fontSize: 12 }}>Room code</span>
          <span className="code">{party.code}</span>
        </div>
        <button type="button" className="btn btn-sm btn-amber" style={copied ? { background: 'var(--sage)' } : undefined} onClick={copyCode}>
          <Copy size={16} /> {copied ? 'Copied' : 'Copy'}
        </button>
        <button type="button" className="icon-btn" style={{ background: 'transparent', border: '2px solid var(--amber)', color: 'var(--amber)', borderRadius: 12 }} aria-label="Share invite" onClick={share}>
          <Share size={18} />
        </button>
      </div>

      <button type="button" className="countdown-card" onClick={() => go('lanterns')}>
        <Clock size={40} color="#F5B841" />
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
          <span className="big">
            {isNewYearsDay(new Date(now)) ? 'Happy New Year!' : `${c.days}d ${pad(c.hours)}h ${pad(c.minutes)}m ${pad(c.seconds)}s`}
          </span>
          <span style={{ fontSize: 14, color: 'var(--muted)' }}>until midnight, together</span>
        </div>
        <Chevron color="#C9BFD9" />
      </button>

      <div className="tiles">
        <button type="button" className="tile cork-tile" onClick={() => go('corkboard')}>
          <Board size={28} />
          <span className="t">Corkboard</span>
          <span className="s">{room.polls.length} votes · {room.chores.filter((x) => !x.assigneeId).length} open chores</span>
          {unseen > 0 && <span className="badge">{unseen}</span>}
        </button>
        <button type="button" className="tile" onClick={() => go('kettle')}>
          <Kettle size={28} color="#F0785A" />
          <span className="t">The kettle</span>
          <span className="s">{dishes} of {room.members.length} dishes in</span>
        </button>
        <button type="button" className="tile" onClick={() => go('lanterns')}>
          <Lantern size={28} color="#8EC5F0" />
          <span className="t">Lantern wall</span>
          <span className="s">{lit} coming · live</span>
        </button>
        <button type="button" className="tile" onClick={() => go('jar')}>
          <Jar size={28} color="#F5B841" />
          <span className="t">Memory jar</span>
          <span className="s">{room.photos.length} {room.photos.length === 1 ? 'photo' : 'photos'} so far</span>
        </button>
      </div>

      <div className="doormat">
        <span className="eyebrow">In the room</span>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          {doormat.slice(0, 6).map((m) => <Tag key={m.id} name={m.name} color={m.color} />)}
          <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--muted)', marginLeft: 4 }}>
            {room.members.length === 1 ? 'Just you so far. Share the code!' : `${room.members.length} homies`}
          </span>
        </div>
      </div>

      <div className="spacer" />

      <div className="row">
        <button type="button" className="btn btn-amber grow" onClick={() => go('corkboard')}>
          <Pencil size={18} /> Pin a note
        </button>
        <button type="button" className="btn btn-outline grow" onClick={catchMeUp}>
          <Sparkle size={18} /> Catch me up
        </button>
      </div>
      <button type="button" className="btn btn-sm" style={{ background: 'transparent', color: 'var(--muted)' }} onClick={leave}>
        Leave this room
      </button>

      {summary !== null && (
        <div className="sheet-backdrop" onClick={() => !summarizing && setSummary(null)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="cmuTitle" onClick={(e) => e.stopPropagation()}>
            <h2 id="cmuTitle">While you were away</h2>
            <div className="summary" aria-live="polite">{summarizing ? 'Homie is reading the board…' : summary}</div>
            <button type="button" className="btn btn-dark" onClick={() => setSummary(null)} disabled={summarizing}>
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import { backend, MAX_POLLS } from '../data';
import { byCreated } from '../data/util';
import { Tag, useRoom } from '../room';
import { timeAgo } from '../hooks';
import { Back, Check, Pin, Plus } from '../components/Icons';

const TOKEN_COLORS = ['#F0785A', '#F5B841', '#8FCB9B', '#8EC5F0', '#C3A6F2'];
const STICKY_COLORS = ['#FFE58A', '#FFC4B5', '#BFE6C6', '#C9DDF7'];

export default function Corkboard() {
  const { room, me, go, run } = useRoom();
  const partyId = room.party!.id;

  const [note, setNote] = useState('');
  const [composer, setComposer] = useState(false);
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [selectedChore, setSelectedChore] = useState<string | null>(null);
  const [newChore, setNewChore] = useState('');

  const notes = [...room.notes].sort(byCreated).reverse();
  const polls = [...room.polls].sort(byCreated).reverse();
  const chores = [...room.chores].sort(byCreated);
  const full = polls.length >= MAX_POLLS;
  const chore = chores.find((c) => c.id === selectedChore);
  const memberById = (id: string | null) => room.members.find((m) => m.id === id);

  async function pinNote(e: FormEvent) {
    e.preventDefault();
    const text = note.trim();
    if (!text) return;
    if (await run(() => backend.addNote(partyId, me, text))) setNote('');
  }

  async function putJarOut(e: FormEvent) {
    e.preventDefault();
    const q = question.trim();
    const opts = options.map((o) => o.trim()).filter(Boolean);
    if (!q || opts.length < 2) return;
    if (await run(() => backend.createPoll(partyId, q, opts, me.name))) {
      setComposer(false);
      setQuestion('');
      setOptions(['', '']);
    }
  }

  async function addChore(e: FormEvent) {
    e.preventDefault();
    const t = newChore.trim();
    if (!t) return;
    if (await run(() => backend.addChore(partyId, t))) setNewChore('');
  }

  return (
    <div className="screen cork">
      <div className="topbar dark">
        <button type="button" className="icon-btn" aria-label="Back to the room" onClick={() => go('room')}>
          <Back />
        </button>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <h1>The Corkboard</h1>
          <span className="sub">Notes, votes and chores for the party</span>
        </div>
      </div>

      {/* Notes */}
      {notes.length === 0 && <p className="empty">No notes yet. Pin the first one below.</p>}
      {notes.slice(0, 6).map((n, i) => {
        const seen = n.seenBy.includes(me.id);
        return (
          <article key={n.id} className="note" style={{ transform: `rotate(${i % 2 ? 0.8 : -1}deg)` }}>
            <span className="pin" />
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="by">Pinned by {n.authorName}</span>
              <span className="when">{timeAgo(n.createdAt)}</span>
            </div>
            <p>{n.text}</p>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="when" style={{ fontSize: 13 }}>Seen by {n.seenBy.length} of {room.members.length}</span>
              <button
                type="button"
                className="btn btn-sm btn-ghost-brown"
                aria-pressed={seen}
                disabled={seen}
                style={seen ? { background: 'var(--brown)', color: 'var(--paper)', opacity: 1 } : undefined}
                onClick={() => run(() => backend.markSeen(n, me.id))}
              >
                {seen ? 'Seen' : 'Mark seen'}
              </button>
            </div>
          </article>
        );
      })}

      {/* Vote jars */}
      <div className="section-bar">
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <h2>Vote jars</h2>
          <span className="sub">{polls.length} of {MAX_POLLS} jars out{full ? ' · board is full' : ''}</span>
        </div>
        <button type="button" className="btn btn-sm btn-amber" disabled={full || composer} onClick={() => setComposer(true)}>
          <Plus size={16} /> New vote
        </button>
      </div>

      {composer && !full && (
        <form className="paper-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }} onSubmit={putJarOut}>
          <label className="eyebrow" htmlFor="pq">Question</label>
          <input id="pq" className="input paper" value={question} maxLength={80} placeholder="Secret Homie budget?" onChange={(e) => setQuestion(e.target.value)} />
          {options.map((o, i) => (
            <input
              key={i}
              className="input paper"
              aria-label={`Option ${i + 1}`}
              value={o}
              maxLength={40}
              placeholder={['₹100', '₹200', '₹300', '₹500'][i] ?? 'Another option'}
              onChange={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))}
            />
          ))}
          {options.length < 4 && (
            <button type="button" className="btn btn-sm btn-ghost-brown" onClick={() => setOptions([...options, ''])}>
              <Plus size={16} /> Add an option
            </button>
          )}
          <div className="row">
            <button type="submit" className="btn btn-dark grow" disabled={!question.trim() || options.filter((o) => o.trim()).length < 2}>
              Put the jar out
            </button>
            <button type="button" className="btn btn-sm btn-ghost-brown" onClick={() => setComposer(false)}>Cancel</button>
          </div>
        </form>
      )}

      {polls.map((p) => {
        const myVote = room.votes.find((v) => v.pollId === p.id && v.memberId === me.id);
        return (
          <section key={p.id} className="dark-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }} aria-label={p.question}>
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span className="h-display" style={{ fontSize: 17 }}>{p.question}</span>
              <span style={{ fontSize: 13, color: 'var(--muted)', whiteSpace: 'nowrap' }}>{timeAgo(p.createdAt)}</span>
            </div>
            {p.options.map((opt, i) => {
              const voters = room.votes.filter((v) => v.pollId === p.id && v.optionIndex === i);
              const mine = myVote?.optionIndex === i;
              return (
                <button
                  key={i}
                  type="button"
                  className="poll-option"
                  aria-pressed={mine}
                  onClick={() => run(() => backend.vote(partyId, p.id, me.id, mine ? null : i))}
                >
                  <span className="label">{opt}</span>
                  <span className="tube">
                    {voters.slice(0, 14).map((v, k) => (
                      <span key={v.id} className="token" style={{ background: v.memberId === me.id ? '#FFF4E2' : TOKEN_COLORS[k % TOKEN_COLORS.length] }} />
                    ))}
                  </span>
                  <b style={{ minWidth: 20, textAlign: 'right' }}>{voters.length}</b>
                </button>
              );
            })}
          </section>
        );
      })}

      {/* Chores */}
      <div className="section-bar" style={{ padding: '12px 14px' }}>
        <h2>Chores</h2>
        <span className="sub">Tap a sticky to assign it</span>
      </div>

      {chores.length === 0 && <p className="empty">No chores yet. Stick one below.</p>}
      <div className="stickies">
        {chores.map((c, i) => {
          const who = memberById(c.assigneeId);
          return (
            <button
              key={c.id}
              type="button"
              className="sticky"
              aria-pressed={selectedChore === c.id}
              style={{ background: STICKY_COLORS[i % STICKY_COLORS.length], transform: `rotate(${i % 2 ? -1.5 : 1.5}deg)` }}
              onClick={() => setSelectedChore(selectedChore === c.id ? null : c.id)}
            >
              <span className="title">{c.title}</span>
              <span className="who">
                {who ? <Tag name={who.name} color={who.color} /> : <span className="tag" style={{ background: '#fff' }}>?</span>}
                {who ? (who.id === me.id ? "You're on it" : `${who.name}'s on it`) : 'Nobody yet'}
                {who && <Check size={14} />}
              </span>
            </button>
          );
        })}
      </div>

      {chore && (
        <div className="paper-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span className="h-display" style={{ fontSize: 16 }}>Who's doing "{chore.title}"?</span>
          <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
            {room.members.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={chore.assigneeId === m.id}
                aria-label={`Assign to ${m.id === me.id ? 'me' : m.name}`}
                title={m.name}
                onClick={() => run(() => backend.assignChore(chore.id, chore.assigneeId === m.id ? null : m.id))}
                style={{
                  width: 44, height: 44, borderRadius: 12, cursor: 'pointer', padding: 0,
                  border: `3px solid ${chore.assigneeId === m.id ? 'var(--ink)' : 'transparent'}`,
                  background: m.color, color: 'var(--ink)', fontFamily: 'var(--display)', fontWeight: 600, fontSize: 16,
                }}
              >
                {m.name.trim()[0]?.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      )}

      <form className="chore-input" onSubmit={addChore}>
        <label className="sr-only" htmlFor="newChore">New chore</label>
        <input id="newChore" value={newChore} maxLength={60} placeholder="New chore, e.g. borrow a speaker" onChange={(e) => setNewChore(e.target.value)} />
        <button type="submit" className="btn btn-sm btn-ghost-brown" disabled={!newChore.trim()}>Stick it</button>
      </form>

      <div className="spacer" />

      <form className="note-composer" onSubmit={pinNote}>
        <label className="sr-only" htmlFor="note">Write a note for the board</label>
        <input id="note" value={note} maxLength={280} placeholder="Write a note for the board…" onChange={(e) => setNote(e.target.value)} />
        <button type="submit" className="btn btn-sm btn-amber" aria-label="Pin note" disabled={!note.trim()} style={{ width: 48, padding: 0 }}>
          <Pin />
        </button>
      </form>
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import { backend, DISH_CATEGORIES } from '../data';
import { byCreated } from '../data/util';
import { Tag, useRoom } from '../room';
import { Back, Bulb, Kettle as KettleIcon } from '../components/Icons';

const CAT_COLORS: Record<string, string> = {
  Snacks: '#F5B841',
  Mains: '#F0785A',
  Sweets: '#FFC4B5',
  Drinks: '#8EC5F0',
  'Taste of home': '#8FCB9B',
};

export default function Kettle() {
  const { room, me, go, run, toast } = useRoom();
  const partyId = room.party!.id;
  const mine = room.dishes.find((d) => d.memberId === me.id);

  const [dish, setDish] = useState(mine?.dish ?? '');
  const [category, setCategory] = useState<string>(mine?.category ?? 'Taste of home');

  const dishes = [...room.dishes].sort(byCreated);
  const said = dishes.length;
  const total = Math.max(room.members.length, 1);
  const pending = room.members.filter((m) => !room.dishes.some((d) => d.memberId === m.id));
  const count = (cat: string) => dishes.filter((d) => d.category === cat).length;

  let tip = '';
  if (count('Snacks') >= 3 && count('Sweets') <= 1) tip = `${count('Snacks')} people are bringing snacks and only ${count('Sweets')} sweet. Something sweet or a home dish would be perfect.`;
  else if (said >= 3 && count('Drinks') === 0) tip = 'Nobody is bringing drinks yet. Chai, cold coffee or juice?';

  async function save(e: FormEvent) {
    e.preventDefault();
    const text = dish.trim();
    if (!text) return;
    if (await run(() => backend.saveDish(partyId, me, text, category))) toast(mine ? 'Updated. Thanks!' : 'Added to the kettle!');
  }

  async function nudge() {
    const names = pending.filter((m) => m.id !== me.id).map((m) => m.name);
    if (!names.length) return;
    const ok = await run(() => backend.addNote(partyId, me, `Potluck check: ${names.join(', ')}, tell the kettle what you're bringing!`));
    if (ok) toast('Nudge pinned on the Corkboard');
  }

  return (
    <div className="screen">
      <div className="topbar">
        <button type="button" className="icon-btn" aria-label="Back to the room" onClick={() => go('room')}>
          <Back />
        </button>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <h1>The kettle</h1>
          <span className="sub">Potluck: what's everyone bringing?</span>
        </div>
      </div>

      <div className="card row" style={{ gap: 14 }}>
        <KettleIcon size={50} color="#F0785A" strokeWidth={1.6} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
          <span className="h-display" style={{ fontSize: 18 }}>{said} of {total} homies have said</span>
          <div className="progress" aria-hidden="true">
            {Array.from({ length: Math.min(total, 24) }, (_, i) => (
              <span key={i} style={i < said ? { background: 'var(--coral)' } : undefined} />
            ))}
          </div>
        </div>
      </div>

      <form className="paper-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }} onSubmit={save}>
        <label htmlFor="dish" style={{ fontFamily: 'var(--hand)', fontSize: 26, lineHeight: 1 }}>I'm bringing…</label>
        <input id="dish" className="input paper" value={dish} maxLength={60} placeholder="Mum's coconut ladoos" onChange={(e) => setDish(e.target.value)} />
        <div className="chips" role="group" aria-label="Kind of dish">
          {DISH_CATEGORIES.map((c) => (
            <button key={c} type="button" className="chip" aria-pressed={category === c} onClick={() => setCategory(c)}>
              {c}
            </button>
          ))}
        </div>
        <button type="submit" className="btn btn-dark" disabled={!dish.trim()}>
          {mine ? 'Update what I’m bringing' : 'Add to the kettle'}
        </button>
      </form>

      {tip && (
        <div className="tip">
          <Bulb size={24} color="#F5B841" />
          <span>{tip}</span>
        </div>
      )}

      <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h2 className="eyebrow">In the kettle so far</h2>
        {dishes.length === 0 && <p className="empty">Nothing yet. Be the first!</p>}
        {dishes.map((d) => (
          <div key={d.id} className={`list-row${d.memberId === me.id ? ' mine' : ''}`}>
            <Tag name={d.memberName} color={d.memberColor} />
            <div className="main">
              <b>{d.dish}</b>
              <span>{d.memberId === me.id ? 'You' : d.memberName}</span>
            </div>
            <span className="cat" style={{ color: CAT_COLORS[d.category] ?? 'var(--paper)' }}>{d.category}</span>
          </div>
        ))}
      </section>

      <div className="spacer" />

      {pending.length > 0 && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span className="eyebrow">Haven't said yet</span>
          <span style={{ fontSize: 16, fontWeight: 700 }}>{pending.map((m) => (m.id === me.id ? 'You' : m.name)).join(', ')}</span>
          {pending.some((m) => m.id !== me.id) && (
            <button type="button" className="btn btn-sm btn-outline" onClick={nudge}>Send a gentle nudge</button>
          )}
        </div>
      )}
    </div>
  );
}

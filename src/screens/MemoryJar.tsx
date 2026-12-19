import { useEffect, useRef, useState, type FormEvent } from 'react';
import { backend, type Photo } from '../data';
import { useRoom } from '../room';
import { clockTime } from '../hooks';
import { Back, Camera, Jar, Upload } from '../components/Icons';

type Filter = 'All' | 'Before 12' | 'After 12' | 'Mine';
const FILTERS: Filter[] = ['All', 'Before 12', 'After 12', 'Mine'];

function isAfterMidnight(iso: string): boolean {
  const d = new Date(iso);
  return d.getMonth() === 0 && d.getDate() === 1;
}

export default function MemoryJar() {
  const { room, me, go, run, toast } = useRoom();
  const partyId = room.party!.id;
  const pickRef = useRef<HTMLInputElement>(null);
  const snapRef = useRef<HTMLInputElement>(null);

  const [filter, setFilter] = useState<Filter>('All');
  const [pending, setPending] = useState<File[]>([]);
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);

  const photos = [...room.photos]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .filter((p) =>
      filter === 'All' ? true : filter === 'Mine' ? p.memberId === me.id : filter === 'After 12' ? isAfterMidnight(p.createdAt) : !isAfterMidnight(p.createdAt),
    );
  const contributors = new Set(room.photos.map((p) => p.memberName)).size;

  function onPick(files: FileList | null) {
    const list = Array.from(files ?? []).filter((f) => f.type.startsWith('image/')).slice(0, 10);
    if (list.length) setPending(list);
  }

  async function uploadAll(e: FormEvent) {
    e.preventDefault();
    setUploading(true);
    let done = 0;
    for (const file of pending) {
      const ok = await run(() => backend.uploadPhoto(partyId, me, file, caption.trim()));
      if (!ok) break;
      done++;
    }
    setUploading(false);
    setPending([]);
    setCaption('');
    if (done) toast(done === 1 ? 'Dropped in the jar!' : `${done} photos dropped in the jar!`);
  }

  return (
    <div className="screen">
      <div className="topbar">
        <button type="button" className="icon-btn" aria-label="Back to the room" onClick={() => go('room')}>
          <Back />
        </button>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <h1>Memory jar</h1>
          <span className="sub">Photos from the night, for this room only</span>
        </div>
      </div>

      <div className="card row" style={{ gap: 14 }}>
        <Jar size={46} color="#F5B841" strokeWidth={1.6} />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span className="h-display" style={{ fontSize: 20 }}>{room.photos.length} {room.photos.length === 1 ? 'photo' : 'photos'} · {contributors} {contributors === 1 ? 'homie' : 'homies'}</span>
          <span style={{ fontSize: 14, color: 'var(--muted)' }}>Everyone in the room can add to it</span>
        </div>
      </div>

      <div className="row">
        <button type="button" className="drop-zone" onClick={() => pickRef.current?.click()}>
          <Upload size={26} color="#F5B841" />
          Add photos from tonight
        </button>
        <button type="button" className="btn btn-amber" style={{ width: 96, minHeight: 96, flexDirection: 'column', borderRadius: 20 }} onClick={() => snapRef.current?.click()}>
          <Camera size={26} />
          Snap
        </button>
        <input ref={pickRef} type="file" accept="image/*" multiple hidden onChange={(e) => { onPick(e.target.files); e.target.value = ''; }} />
        <input ref={snapRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { onPick(e.target.files); e.target.value = ''; }} />
      </div>

      <div className="chips" role="group" aria-label="Filter photos">
        {FILTERS.map((f) => (
          <button key={f} type="button" className="chip dark" aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f}
          </button>
        ))}
      </div>

      {photos.length === 0 && <p className="empty">No photos here yet. The jar is waiting.</p>}
      <div className="polaroids">
        {photos.map((p, i) => <Polaroid key={p.id} photo={p} tilt={[-2, 1.5, 1, -1.5][i % 4]} mine={p.memberId === me.id} />)}
      </div>

      {pending.length > 0 && (
        <div className="sheet-backdrop" onClick={() => !uploading && setPending([])}>
          <form className="sheet" role="dialog" aria-modal="true" aria-labelledby="dropTitle" onClick={(e) => e.stopPropagation()} onSubmit={uploadAll}>
            <h2 id="dropTitle">Drop {pending.length === 1 ? 'this photo' : `${pending.length} photos`} in the jar</h2>
            <label htmlFor="caption" style={{ fontFamily: 'var(--hand)', fontSize: 24 }}>Add a caption (optional)</label>
            <input id="caption" className="input paper" value={caption} maxLength={60} placeholder="Corridor glow-up" onChange={(e) => setCaption(e.target.value)} />
            <button type="submit" className="btn btn-dark" disabled={uploading}>{uploading ? 'Dropping in…' : 'Drop it in'}</button>
            <button type="button" className="btn btn-sm btn-ghost-brown" disabled={uploading} onClick={() => setPending([])}>Cancel</button>
          </form>
        </div>
      )}
    </div>
  );
}

function Polaroid({ photo, tilt, mine }: { photo: Photo; tilt: number; mine: boolean }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    backend.photoUrl(photo.path).then((u) => alive && setUrl(u)).catch(() => alive && setUrl(null));
    return () => {
      alive = false;
    };
  }, [photo.path]);

  return (
    <figure className="polaroid" style={{ transform: `rotate(${tilt}deg)`, margin: 0 }}>
      {url ? <img className="img" src={url} alt={photo.caption || `Photo by ${photo.memberName}`} loading="lazy" /> : <div className="img" />}
      {photo.caption && <figcaption className="cap">{photo.caption}</figcaption>}
      <span className="meta">{mine ? 'You' : photo.memberName} · {clockTime(photo.createdAt)}</span>
    </figure>
  );
}

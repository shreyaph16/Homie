import { useCallback, useEffect, useMemo, useState } from 'react';
import { backend, EMPTY_ROOM, type RoomState, type Session } from './data';
import { RoomContext, type RoomCtx, type Screen } from './room';
import Join from './screens/Join';
import Room from './screens/Room';
import Corkboard from './screens/Corkboard';
import Kettle from './screens/Kettle';
import LanternWall from './screens/LanternWall';
import MemoryJar from './screens/MemoryJar';

const SESSION_KEY = 'homie-session-v1';
const SCREENS: Screen[] = ['room', 'corkboard', 'kettle', 'lanterns', 'jar'];

// sessionStorage keeps each tab its own person (handy for demoing two homies in two tabs);
// localStorage brings you back into your room when you reopen the app.
function readSession(): Session | null {
  try {
    // An invite link (?code=...) always shows the door, so a second person can join from it.
    const invited = new URLSearchParams(window.location.search).has('code');
    const raw = sessionStorage.getItem(SESSION_KEY) ?? (invited ? null : localStorage.getItem(SESSION_KEY));
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function readScreen(): Screen {
  const s = window.location.hash.replace('#/', '') as Screen;
  return SCREENS.includes(s) ? s : 'room';
}

export default function App() {
  const [session, setSession] = useState<Session | null>(readSession);
  const [room, setRoom] = useState<RoomState>(EMPTY_ROOM);
  const [screen, setScreen] = useState<Screen>(readScreen);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    const onHash = () => setScreen(readScreen());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (!session) return;
    setRoom(EMPTY_ROOM);
    return backend.watchRoom(session.partyId, setRoom);
  }, [session]);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 2600);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const enter = useCallback((s: Session) => {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
    localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    const url = new URL(window.location.href);
    url.searchParams.delete('code');
    url.hash = '#/room';
    window.history.replaceState(null, '', url);
    setScreen('room');
    setSession(s);
  }, []);

  const leave = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
    setSession(null);
    setRoom(EMPTY_ROOM);
  }, []);

  const me = session ? room.members.find((m) => m.id === session.memberId) : undefined;

  const ctx = useMemo<RoomCtx | null>(() => {
    if (!me) return null;
    return {
      room,
      me,
      go: (s) => {
        window.location.hash = `#/${s}`;
        window.scrollTo(0, 0);
      },
      toast: setToastMsg,
      run: async (action) => {
        try {
          await action();
          return true;
        } catch (e) {
          setToastMsg(e instanceof Error ? e.message : 'Something went wrong. Try again.');
          return false;
        }
      },
      leave,
    };
  }, [room, me, leave]);

  let body;
  if (!session) {
    body = <Join onEnter={enter} />;
  } else if (!ctx || !room.party) {
    body = <Opening onLeave={leave} />;
  } else {
    body = (
      <RoomContext.Provider value={ctx}>
        {screen === 'room' && <Room />}
        {screen === 'corkboard' && <Corkboard />}
        {screen === 'kettle' && <Kettle />}
        {screen === 'lanterns' && <LanternWall />}
        {screen === 'jar' && <MemoryJar />}
      </RoomContext.Provider>
    );
  }

  return (
    <div className="app">
      {backend.mode === 'local' && (
        <div className="demo-ribbon">Demo mode: rooms are saved in this browser only.</div>
      )}
      {body}
      {toastMsg && (
        <div className="toast" role="status">
          {toastMsg}
        </div>
      )}
    </div>
  );
}

function Opening({ onLeave }: { onLeave: () => void }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="screen" style={{ justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
      <p className="h-display" style={{ fontSize: 24 }}>Opening the door…</p>
      {slow && (
        <>
          <p className="empty">This room is taking a while. It may have been closed.</p>
          <button type="button" className="btn btn-outline" onClick={onLeave}>
            Back to the door
          </button>
        </>
      )}
    </div>
  );
}

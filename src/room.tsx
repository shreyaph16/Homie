import { createContext, useContext } from 'react';
import type { Member, RoomState } from './data';

export type Screen = 'room' | 'corkboard' | 'kettle' | 'lanterns' | 'jar';

export interface RoomCtx {
  room: RoomState;
  me: Member;
  go: (screen: Screen) => void;
  toast: (message: string) => void;
  /** Runs an action and shows its error as a toast instead of failing silently. */
  run: (action: () => Promise<unknown>) => Promise<boolean>;
  leave: () => void;
}

export const RoomContext = createContext<RoomCtx | null>(null);

export function useRoom(): RoomCtx {
  const ctx = useContext(RoomContext);
  if (!ctx) throw new Error('useRoom must be used inside a party room');
  return ctx;
}

export function Tag({ name, color, size }: { name: string; color: string; size?: number }) {
  return (
    <span className="tag" title={name} style={{ background: color, ...(size ? { width: size, height: size } : {}) }}>
      {name.trim()[0]?.toUpperCase() ?? '?'}
    </span>
  );
}

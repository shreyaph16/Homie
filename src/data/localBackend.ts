import type { HomieBackend, Member, RoomState } from './types';
import { MAX_POLLS } from './types';
import { blobToDataUrl, compressImage, makeRoomCode, newId, normalizeCode, nowIso } from './util';
import { summarizeLocally } from './activity';

/**
 * Demo mode: everything lives in this browser's localStorage, and changes are
 * shared live between tabs. Open two tabs to see two hostellers in one room.
 * Used until amplify_outputs.json exists (i.e. until AWS is connected).
 */

const KEY = 'homie-demo-db-v1';

type Db = Omit<RoomState, 'party'> & { parties: NonNullable<RoomState['party']>[] };

const emptyDb = (): Db => ({
  parties: [],
  members: [],
  notes: [],
  polls: [],
  votes: [],
  chores: [],
  dishes: [],
  photos: [],
});

function load(): Db {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...emptyDb(), ...(JSON.parse(raw) as Partial<Db>) } : emptyDb();
  } catch {
    return emptyDb();
  }
}

const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('homie-demo') : null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

channel?.addEventListener('message', notify);
window.addEventListener('storage', (e) => {
  if (e.key === KEY) notify();
});

function save(db: Db) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    throw new Error('Demo storage is full. Remove some photos or connect AWS.');
  }
  notify();
  channel?.postMessage('changed');
}

function update(fn: (db: Db) => void) {
  const db = load();
  fn(db);
  save(db);
}

function roomOf(db: Db, partyId: string): RoomState {
  const mine = <T extends { partyId: string }>(xs: T[]) => xs.filter((x) => x.partyId === partyId);
  return {
    party: db.parties.find((p) => p.id === partyId) ?? null,
    members: mine(db.members),
    notes: mine(db.notes),
    polls: mine(db.polls),
    votes: mine(db.votes),
    chores: mine(db.chores),
    dishes: mine(db.dishes),
    photos: mine(db.photos),
  };
}

function addMember(db: Db, partyId: string, name: string, color: string): Member {
  const member: Member = { id: newId(), partyId, name, color, lanternLit: false };
  db.members.push(member);
  return member;
}

export function createLocalBackend(): HomieBackend {
  return {
    mode: 'local',

    async createParty(partyName, me) {
      let session = { partyId: '', memberId: '' };
      update((db) => {
        let code = makeRoomCode();
        while (db.parties.some((p) => p.code === code)) code = makeRoomCode();
        const party = { id: newId(), code, name: partyName, hostName: me.name, place: null };
        db.parties.push(party);
        const member = addMember(db, party.id, me.name, me.color);
        session = { partyId: party.id, memberId: member.id };
      });
      return session;
    },

    async joinParty(code, me) {
      const db = load();
      const party = db.parties.find((p) => p.code === normalizeCode(code));
      if (!party) throw new Error('No party room with that code yet. Check the code with your host.');
      let memberId = '';
      update((d) => {
        memberId = addMember(d, party.id, me.name, me.color).id;
      });
      return { partyId: party.id, memberId };
    },

    watchRoom(partyId, onChange) {
      const emit = () => onChange(roomOf(load(), partyId));
      listeners.add(emit);
      emit();
      return () => listeners.delete(emit);
    },

    async renameParty(partyId, name) {
      update((db) => {
        const p = db.parties.find((x) => x.id === partyId);
        if (p) p.name = name;
      });
    },

    async addNote(partyId, author, text) {
      update((db) => {
        db.notes.push({
          id: newId(),
          partyId,
          authorName: author.name,
          authorColor: author.color,
          text,
          pinned: true,
          seenBy: [author.id],
          createdAt: nowIso(),
        });
      });
    },

    async markSeen(note, memberId) {
      update((db) => {
        const n = db.notes.find((x) => x.id === note.id);
        if (n && !n.seenBy.includes(memberId)) n.seenBy.push(memberId);
      });
    },

    async createPoll(partyId, question, options, createdBy) {
      update((db) => {
        if (db.polls.filter((p) => p.partyId === partyId).length >= MAX_POLLS) {
          throw new Error(`The board holds ${MAX_POLLS} vote jars at most.`);
        }
        db.polls.push({ id: newId(), partyId, question, options, createdBy, createdAt: nowIso() });
      });
    },

    async vote(partyId, pollId, memberId, optionIndex) {
      update((db) => {
        db.votes = db.votes.filter((v) => !(v.pollId === pollId && v.memberId === memberId));
        if (optionIndex !== null) {
          db.votes.push({ id: `${pollId}_${memberId}`, partyId, pollId, memberId, optionIndex });
        }
      });
    },

    async addChore(partyId, title) {
      update((db) => {
        db.chores.push({ id: newId(), partyId, title, assigneeId: null, createdAt: nowIso() });
      });
    },

    async assignChore(choreId, memberId) {
      update((db) => {
        const c = db.chores.find((x) => x.id === choreId);
        if (c) c.assigneeId = memberId;
      });
    },

    async saveDish(partyId, member, dish, category) {
      update((db) => {
        const existing = db.dishes.find((d) => d.partyId === partyId && d.memberId === member.id);
        if (existing) {
          existing.dish = dish;
          existing.category = category;
        } else {
          db.dishes.push({
            id: newId(),
            partyId,
            memberId: member.id,
            memberName: member.name,
            memberColor: member.color,
            dish,
            category,
            createdAt: nowIso(),
          });
        }
      });
    },

    async setLantern(memberId, lit) {
      update((db) => {
        const m = db.members.find((x) => x.id === memberId);
        if (m) m.lanternLit = lit;
      });
    },

    async uploadPhoto(partyId, member, file, caption) {
      // Smaller than on AWS, so a few photos fit in browser storage.
      const dataUrl = await blobToDataUrl(await compressImage(file, 720, 0.7));
      update((db) => {
        db.photos.push({
          id: newId(),
          partyId,
          memberId: member.id,
          memberName: member.name,
          memberColor: member.color,
          path: dataUrl,
          caption,
          createdAt: nowIso(),
        });
      });
    },

    async photoUrl(path) {
      return path;
    },

    async catchMeUp(_partyName, activity) {
      return summarizeLocally(activity);
    },
  };
}

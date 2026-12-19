export interface Party {
  id: string;
  code: string;
  name: string;
  hostName?: string | null;
  place?: string | null;
}

export interface Member {
  id: string;
  partyId: string;
  name: string;
  color: string;
  lanternLit: boolean;
}

export interface Note {
  id: string;
  partyId: string;
  authorName: string;
  authorColor: string;
  text: string;
  pinned: boolean;
  seenBy: string[];
  createdAt: string;
}

export interface Poll {
  id: string;
  partyId: string;
  question: string;
  options: string[];
  createdBy?: string | null;
  createdAt: string;
}

export interface Vote {
  id: string;
  partyId: string;
  pollId: string;
  memberId: string;
  optionIndex: number;
}

export interface Chore {
  id: string;
  partyId: string;
  title: string;
  assigneeId: string | null;
  createdAt: string;
}

export interface Dish {
  id: string;
  partyId: string;
  memberId: string;
  memberName: string;
  memberColor: string;
  dish: string;
  category: string;
  createdAt: string;
}

export interface Photo {
  id: string;
  partyId: string;
  memberId: string | null;
  memberName: string;
  memberColor: string;
  path: string;
  caption: string;
  createdAt: string;
}

export interface RoomState {
  party: Party | null;
  members: Member[];
  notes: Note[];
  polls: Poll[];
  votes: Vote[];
  chores: Chore[];
  dishes: Dish[];
  photos: Photo[];
}

export interface Session {
  partyId: string;
  memberId: string;
}

export interface NewMember {
  name: string;
  color: string;
}

/** Everything the screens need. Two implementations: local demo mode and AWS. */
export interface HomieBackend {
  mode: 'local' | 'aws';
  createParty(partyName: string, me: NewMember): Promise<Session>;
  joinParty(code: string, me: NewMember): Promise<Session>;
  /** Calls onChange with the whole room whenever anything in it changes. Returns an unsubscribe function. */
  watchRoom(partyId: string, onChange: (state: RoomState) => void): () => void;
  renameParty(partyId: string, name: string): Promise<void>;
  addNote(partyId: string, author: Member, text: string): Promise<void>;
  markSeen(note: Note, memberId: string): Promise<void>;
  createPoll(partyId: string, question: string, options: string[], createdBy: string): Promise<void>;
  /** optionIndex null removes the member's vote. */
  vote(partyId: string, pollId: string, memberId: string, optionIndex: number | null): Promise<void>;
  addChore(partyId: string, title: string): Promise<void>;
  assignChore(choreId: string, memberId: string | null): Promise<void>;
  saveDish(partyId: string, member: Member, dish: string, category: string): Promise<void>;
  setLantern(memberId: string, lit: boolean): Promise<void>;
  uploadPhoto(partyId: string, member: Member, file: File, caption: string): Promise<void>;
  photoUrl(path: string): Promise<string>;
  catchMeUp(partyName: string, activity: string): Promise<string>;
}

export const EMPTY_ROOM: RoomState = {
  party: null,
  members: [],
  notes: [],
  polls: [],
  votes: [],
  chores: [],
  dishes: [],
  photos: [],
};

export const MAX_POLLS = 5;

export const DOOR_TAG_COLORS = ['#F5B841', '#F0785A', '#8FCB9B', '#8EC5F0', '#C3A6F2'];

export const DISH_CATEGORIES = ['Snacks', 'Mains', 'Sweets', 'Drinks', 'Taste of home'] as const;

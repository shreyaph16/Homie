import { Amplify, type ResourcesConfig } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import { getUrl, uploadData } from 'aws-amplify/storage';
import type { Schema } from '../../amplify/data/resource';
import type { Chore, Dish, HomieBackend, Member, Note, Photo, Poll, RoomState, Vote } from './types';
import { EMPTY_ROOM, MAX_POLLS } from './types';
import { compressImage, makeRoomCode, newId, normalizeCode } from './util';

/**
 * AWS mode: AppSync + DynamoDB through Amplify Data (real-time across phones),
 * S3 for the memory jar, and a Lambda + Amazon Bedrock for "Catch me up".
 */
export function createAwsBackend(outputs: unknown): HomieBackend {
  Amplify.configure(outputs as ResourcesConfig);
  const client = generateClient<Schema>();
  const urlCache = new Map<string, Promise<string>>();

  const fail = (errors: { message: string }[] | undefined, what: string) => {
    if (errors?.length) throw new Error(`${what}: ${errors.map((e) => e.message).join('; ')}`);
  };

  async function addMember(partyId: string, name: string, color: string) {
    const { data, errors } = await client.models.Member.create({ partyId, name, color, lanternLit: false });
    fail(errors, 'Could not join the room');
    if (!data) throw new Error('Could not join the room');
    return data.id;
  }

  return {
    mode: 'aws',

    async createParty(partyName, me) {
      let code = makeRoomCode();
      for (let i = 0; i < 5; i++) {
        const { data } = await client.models.Party.listPartyByCode({ code });
        if (!data.length) break;
        code = makeRoomCode();
      }
      const { data: party, errors } = await client.models.Party.create({ code, name: partyName, hostName: me.name });
      fail(errors, 'Could not create the party');
      if (!party) throw new Error('Could not create the party');
      return { partyId: party.id, memberId: await addMember(party.id, me.name, me.color) };
    },

    async joinParty(code, me) {
      const { data, errors } = await client.models.Party.listPartyByCode({ code: normalizeCode(code) });
      fail(errors, 'Could not look up that code');
      const party = data[0];
      if (!party) throw new Error('No party room with that code yet. Check the code with your host.');
      return { partyId: party.id, memberId: await addMember(party.id, me.name, me.color) };
    },

    watchRoom(partyId, onChange) {
      const room: RoomState = { ...EMPTY_ROOM };
      const emit = () => onChange({ ...room });
      const byParty = { filter: { partyId: { eq: partyId } } };
      const iso = (s: string | null | undefined) => s ?? new Date(0).toISOString();

      const subs = [
        client.models.Party.observeQuery({ filter: { id: { eq: partyId } } }).subscribe({
          next: ({ items }) => {
            const p = items[0];
            room.party = p ? { id: p.id, code: p.code, name: p.name, hostName: p.hostName, place: p.place } : null;
            emit();
          },
        }),
        client.models.Member.observeQuery(byParty).subscribe({
          next: ({ items }) => {
            room.members = items.map(
              (m): Member => ({ id: m.id, partyId: m.partyId, name: m.name, color: m.color, lanternLit: !!m.lanternLit }),
            );
            emit();
          },
        }),
        client.models.Note.observeQuery(byParty).subscribe({
          next: ({ items }) => {
            room.notes = items.map(
              (n): Note => ({
                id: n.id,
                partyId: n.partyId,
                authorName: n.authorName,
                authorColor: n.authorColor ?? '#F5B841',
                text: n.text,
                pinned: !!n.pinned,
                seenBy: (n.seenBy ?? []).filter((x): x is string => !!x),
                createdAt: iso(n.createdAt),
              }),
            );
            emit();
          },
        }),
        client.models.Poll.observeQuery(byParty).subscribe({
          next: ({ items }) => {
            room.polls = items.map(
              (p): Poll => ({
                id: p.id,
                partyId: p.partyId,
                question: p.question,
                options: p.options.filter((x): x is string => x !== null),
                createdBy: p.createdBy,
                createdAt: iso(p.createdAt),
              }),
            );
            emit();
          },
        }),
        client.models.Vote.observeQuery(byParty).subscribe({
          next: ({ items }) => {
            room.votes = items.map(
              (v): Vote => ({
                id: v.id,
                partyId: v.partyId,
                pollId: v.pollId,
                memberId: v.memberId,
                optionIndex: v.optionIndex,
              }),
            );
            emit();
          },
        }),
        client.models.Chore.observeQuery(byParty).subscribe({
          next: ({ items }) => {
            room.chores = items.map(
              (c): Chore => ({
                id: c.id,
                partyId: c.partyId,
                title: c.title,
                assigneeId: c.assigneeId ?? null,
                createdAt: iso(c.createdAt),
              }),
            );
            emit();
          },
        }),
        client.models.Dish.observeQuery(byParty).subscribe({
          next: ({ items }) => {
            room.dishes = items.map(
              (d): Dish => ({
                id: d.id,
                partyId: d.partyId,
                memberId: d.memberId,
                memberName: d.memberName,
                memberColor: d.memberColor ?? '#F5B841',
                dish: d.dish,
                category: d.category,
                createdAt: iso(d.createdAt),
              }),
            );
            emit();
          },
        }),
        client.models.Photo.observeQuery(byParty).subscribe({
          next: ({ items }) => {
            room.photos = items.map(
              (p): Photo => ({
                id: p.id,
                partyId: p.partyId,
                memberId: p.memberId ?? null,
                memberName: p.memberName,
                memberColor: p.memberColor ?? '#F5B841',
                path: p.path,
                caption: p.caption ?? '',
                createdAt: iso(p.createdAt),
              }),
            );
            emit();
          },
        }),
      ];
      return () => subs.forEach((s) => s.unsubscribe());
    },

    async renameParty(partyId, name) {
      const { errors } = await client.models.Party.update({ id: partyId, name });
      fail(errors, 'Could not rename the party');
    },

    async addNote(partyId, author, text) {
      const { errors } = await client.models.Note.create({
        partyId,
        authorName: author.name,
        authorColor: author.color,
        text,
        pinned: true,
        seenBy: [author.id],
      });
      fail(errors, 'Could not pin the note');
    },

    async markSeen(note, memberId) {
      if (note.seenBy.includes(memberId)) return;
      const { errors } = await client.models.Note.update({ id: note.id, seenBy: [...note.seenBy, memberId] });
      fail(errors, 'Could not mark as seen');
    },

    async createPoll(partyId, question, options, createdBy) {
      const { data: existing } = await client.models.Poll.listPollByPartyId({ partyId });
      if (existing.length >= MAX_POLLS) throw new Error(`The board holds ${MAX_POLLS} vote jars at most.`);
      const { errors } = await client.models.Poll.create({ partyId, question, options, createdBy });
      fail(errors, 'Could not put the vote jar out');
    },

    async vote(partyId, pollId, memberId, optionIndex) {
      // One vote per person per poll: the id is fixed, so voting again updates it.
      const id = `${pollId}_${memberId}`;
      const { data: current } = await client.models.Vote.get({ id });
      if (optionIndex === null) {
        if (current) await client.models.Vote.delete({ id });
        return;
      }
      const { errors } = current
        ? await client.models.Vote.update({ id, optionIndex })
        : await client.models.Vote.create({ id, partyId, pollId, memberId, optionIndex });
      fail(errors, 'Could not drop your token');
    },

    async addChore(partyId, title) {
      const { errors } = await client.models.Chore.create({ partyId, title });
      fail(errors, 'Could not add the chore');
    },

    async assignChore(choreId, memberId) {
      const { errors } = await client.models.Chore.update({ id: choreId, assigneeId: memberId });
      fail(errors, 'Could not assign the chore');
    },

    async saveDish(partyId, member, dish, category) {
      const { data: mine } = await client.models.Dish.list({
        filter: { partyId: { eq: partyId }, memberId: { eq: member.id } },
      });
      const { errors } = mine[0]
        ? await client.models.Dish.update({ id: mine[0].id, dish, category })
        : await client.models.Dish.create({
            partyId,
            memberId: member.id,
            memberName: member.name,
            memberColor: member.color,
            dish,
            category,
          });
      fail(errors, 'Could not add your dish');
    },

    async setLantern(memberId, lit) {
      const { errors } = await client.models.Member.update({ id: memberId, lanternLit: lit });
      fail(errors, 'Could not light your lantern');
    },

    async uploadPhoto(partyId, member, file, caption) {
      const blob = await compressImage(file);
      const path = `party-photos/${partyId}/${Date.now()}-${newId()}.jpg`;
      await uploadData({ path, data: blob, options: { contentType: 'image/jpeg' } }).result;
      const { errors } = await client.models.Photo.create({
        partyId,
        memberId: member.id,
        memberName: member.name,
        memberColor: member.color,
        path,
        caption,
      });
      fail(errors, 'Could not add the photo');
    },

    photoUrl(path) {
      let url = urlCache.get(path);
      if (!url) {
        url = getUrl({ path, options: { expiresIn: 3600 } }).then((r) => r.url.toString());
        urlCache.set(path, url);
      }
      return url;
    },

    async catchMeUp(partyName, activity) {
      const { data, errors } = await client.queries.catchMeUp({ partyName, activity });
      fail(errors, 'Catch me up is not available right now');
      return data ?? 'Nothing new since you last looked.';
    },
  };
}

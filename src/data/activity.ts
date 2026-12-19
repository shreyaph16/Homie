import type { RoomState } from './types';

/** Plain-text log of the room, sent to "Catch me up". */
export function buildActivityLog(room: RoomState): string {
  const nameOf = (id: string | null) => room.members.find((m) => m.id === id)?.name ?? 'nobody';
  const lines: string[] = [];

  const lit = room.members.filter((m) => m.lanternLit);
  lines.push(`RSVPs: ${lit.length} of ${room.members.length} homies have lit their lantern (coming).`);
  if (lit.length) lines.push(`Coming: ${lit.map((m) => m.name).join(', ')}.`);

  for (const n of [...room.notes].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 15)) {
    lines.push(`Note from ${n.authorName} (${n.createdAt}): ${n.text} [seen by ${n.seenBy.length}]`);
  }

  for (const p of room.polls) {
    const tallies = p.options.map((opt, i) => {
      const count = room.votes.filter((v) => v.pollId === p.id && v.optionIndex === i).length;
      return `${opt}: ${count}`;
    });
    lines.push(`Vote "${p.question}": ${tallies.join(', ')}.`);
  }

  for (const c of room.chores) {
    lines.push(`Chore "${c.title}": ${c.assigneeId ? `assigned to ${nameOf(c.assigneeId)}` : 'unclaimed'}.`);
  }

  for (const d of room.dishes) lines.push(`Potluck: ${d.memberName} is bringing ${d.dish} (${d.category}).`);
  const noDish = room.members.filter((m) => !room.dishes.some((d) => d.memberId === m.id));
  if (noDish.length) lines.push(`Haven't said what they're bringing: ${noDish.map((m) => m.name).join(', ')}.`);

  if (room.photos.length) lines.push(`Memory jar: ${room.photos.length} photos so far.`);
  return lines.join('\n');
}

/** Demo-mode stand-in for the AI summary: picks the most useful lines from the log. */
export function summarizeLocally(activity: string): string {
  const lines = activity.split('\n');
  const picks = [
    ...lines.filter((l) => l.startsWith('RSVPs')),
    ...lines.filter((l) => l.startsWith('Note from')).slice(0, 2),
    ...lines.filter((l) => l.startsWith('Vote')).slice(0, 2),
    ...lines.filter((l) => l.includes('unclaimed')).slice(0, 2),
    ...lines.filter((l) => l.startsWith("Haven't said")),
  ];
  if (!picks.length) return '• Nothing new yet. Pin a note to get things going!';
  return picks
    .slice(0, 5)
    .map((l) => `• ${l.replace(/ \(\d{4}-[^)]*\)/, '').replace(/ \[seen by \d+\]/, '')}`)
    .join('\n');
}

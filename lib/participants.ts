// Counting people in a group order. People are identified by the name they typed;
// "alice" and "Alice " count as the same person.
/** "1 person", "3 people" */
export const peopleLabel = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;

export const personKey = (name: string) => name.trim().toLowerCase();

export function countPeople(lines: { participantName: string }[]): number {
  return new Set(lines.map((l) => personKey(l.participantName))).size;
}

/**
 * Can `name` add items to an order that already has these lines, given the restaurant's
 * cap on people? People already in the order can always add more.
 */
export function canJoin(lines: { participantName: string }[], name: string, maxParticipants: number | null): boolean {
  if (maxParticipants == null) return true;
  const key = personKey(name);
  if (lines.some((l) => personKey(l.participantName) === key)) return true;
  return countPeople(lines) < maxParticipants;
}

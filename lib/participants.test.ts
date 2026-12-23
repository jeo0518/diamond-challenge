import { describe, expect, it } from "vitest";
import { canJoin, countPeople } from "./participants";

const lines = (...names: string[]) => names.map((participantName) => ({ participantName }));

describe("people in a group order", () => {
  it("counts each name once, ignoring case and spaces", () => {
    expect(countPeople(lines("Alice", "alice ", "Bob"))).toBe(2);
  });

  it("lets new people join until the cap, and existing people keep adding", () => {
    const two = lines("Alice", "Bob");
    expect(canJoin(two, "Cara", 3)).toBe(true);
    expect(canJoin(lines("Alice", "Bob", "Cara"), "Dan", 3)).toBe(false);
    expect(canJoin(lines("Alice", "Bob", "Cara"), " BOB", 3)).toBe(true);
    expect(canJoin(two, "Zed", null)).toBe(true); // no cap
  });
});

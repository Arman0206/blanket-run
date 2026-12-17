export const points = { p1: "north", p2: "south" };
export const shelters = { s1: "north", s2: "south" };
export const stock = [
  { stockId: "st1", pointId: "p1", item: "blanket", available: 40 },
  { stockId: "st2", pointId: "p2", item: "blanket", available: 100 },
  { stockId: "st3", pointId: "p2", item: "jacket", available: 15 },
];
export const requests = [
  { requestId: "r1", shelterId: "s1", item: "blanket", qty: 30, neededBy: "2026-12-18", status: "open" },
];
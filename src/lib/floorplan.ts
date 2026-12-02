// Generates a simple, neutral floor plan from a property's room list.
// Used when a property has no uploaded floor plan, and to place seeded tasks.

export type RoomRect = { name: string; x: number; y: number; w: number; h: number };

export const WHOLE_PROPERTY = "Whole property";
export const OUTSIDE = "Outside / exterior";
export const NON_ROOM_OPTIONS = [WHOLE_PROPERTY, OUTSIDE];

const MARGIN = 7; // % of width/height left around the building for "outside"

function weight(name: string) {
  const n = name.toLowerCase();
  if (/(living|lounge|kitchen|dining|open plan|family)/.test(n)) return 1.7;
  if (/(bed|master)/.test(n)) return 1.25;
  if (/(laundry|wc|toilet|powder|storage|linen)/.test(n)) return 0.7;
  return 1;
}

export function layoutRooms(rooms: string[]): RoomRect[] {
  if (rooms.length === 0) return [];
  const cols = Math.max(1, Math.ceil(Math.sqrt(rooms.length * 1.4)));
  const rows: string[][] = [];
  for (let i = 0; i < rooms.length; i += cols) rows.push(rooms.slice(i, i + cols));
  const inner = 100 - MARGIN * 2;
  const rowH = inner / rows.length;
  const out: RoomRect[] = [];
  rows.forEach((row, r) => {
    const total = row.reduce((s, n) => s + weight(n), 0);
    let x = MARGIN;
    row.forEach((name) => {
      const w = (weight(name) / total) * inner;
      out.push({ name, x, y: MARGIN + r * rowH, w, h: rowH });
      x += w;
    });
  });
  return out;
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** A spot for a task in a room, jittered so several dots in one room don't overlap. */
export function spotForRoom(rooms: string[], room: string, seed = ""): { x: number; y: number } {
  const j = hash(room + seed);
  const jx = ((j % 100) / 100 - 0.5) * 0.5;
  const jy = (((j >> 7) % 100) / 100 - 0.5) * 0.5;
  if (room === OUTSIDE) {
    const side = j % 4;
    const t = 15 + (j % 70);
    return side === 0 ? { x: t, y: 3.5 } : side === 1 ? { x: 96.5, y: t } : side === 2 ? { x: t, y: 96.5 } : { x: 3.5, y: t };
  }
  const rect = layoutRooms(rooms).find((r) => r.name === room);
  if (!rect) return { x: 50 + jx * 20, y: 50 + jy * 20 };
  return { x: rect.x + rect.w * (0.5 + jx), y: rect.y + rect.h * (0.5 + jy) };
}

export const PLAN_W = 1000;
export const PLAN_H = 625;

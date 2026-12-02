// Sample data so every page has something to show. Dates are relative to today.
// Imported by the local embedded DB on first run and by `npm run db:seed`.
import { sql } from "drizzle-orm";
import { addDays, addMonths, todayISO } from "../lib/dates";
import { spotForRoom, OUTSIDE, WHOLE_PROPERTY } from "../lib/floorplan";
import type { DB } from "./index";
import { contractors, equipment, properties, taskNotes, tasks } from "./schema";

type SeedProperty = {
  key: string;
  name: string;
  address: string;
  suburb: string;
  type: string;
  bedrooms: number;
  rooms: string[];
  accessNotes: string;
};

const PROPERTIES: SeedProperty[] = [
  {
    key: "meriton",
    name: "Ocean 2304",
    address: "2304/3 Northcliffe Terrace",
    suburb: "Surfers Paradise",
    type: "Apartment",
    bedrooms: 2,
    rooms: ["Living", "Kitchen", "Bedroom 1", "Bedroom 2", "Bathroom", "Ensuite", "Laundry", "Balcony"],
    accessNotes: "Keys in lockbox at concierge, code 4217. Visitor parking level B1, bays 12–14.",
  },
  {
    key: "broadbeach",
    name: "Margaret Ave Beach House",
    address: "14 Margaret Avenue",
    suburb: "Broadbeach",
    type: "House",
    bedrooms: 4,
    rooms: ["Living", "Kitchen", "Dining", "Bedroom 1", "Bedroom 2", "Bedroom 3", "Bedroom 4", "Bathroom", "Ensuite", "Laundry", "Garage", "Pool deck"],
    accessNotes: "Smart lock on front door. Pool gate key on the hook in the laundry.",
  },
  {
    key: "burleigh",
    name: "Burleigh Townhouse 3",
    address: "3/18 Park Avenue",
    suburb: "Burleigh Heads",
    type: "Townhouse",
    bedrooms: 3,
    rooms: ["Living", "Kitchen", "Bedroom 1", "Bedroom 2", "Bedroom 3", "Bathroom", "Powder room", "Laundry", "Courtyard"],
    accessNotes: "Keysafe by the meter box. Strata manager: Coastal Strata, 07 5500 1234.",
  },
  {
    key: "mainbeach",
    name: "Main Beach 1102",
    address: "1102/20 Tedder Avenue",
    suburb: "Main Beach",
    type: "Apartment",
    bedrooms: 1,
    rooms: ["Living", "Kitchen", "Bedroom", "Bathroom", "Laundry", "Balcony"],
    accessNotes: "Fob and key with building manager (8am–5pm weekdays).",
  },
  {
    key: "mermaid",
    name: "Mermaid Waters Canal Home",
    address: "7 Sunbird Court",
    suburb: "Mermaid Waters",
    type: "House",
    bedrooms: 5,
    rooms: ["Living", "Kitchen", "Family room", "Bedroom 1", "Bedroom 2", "Bedroom 3", "Bedroom 4", "Bedroom 5", "Bathroom", "Ensuite", "Laundry", "Pool deck"],
    accessNotes: "Side gate code 1958#. Pontoon is off limits to guests.",
  },
];

const CONTRACTORS = [
  { key: "plumb", business: "Coastline Plumbing", contact: "Dean Walsh", phone: "0412 555 101", email: "jobs@coastlineplumbing.example", categories: ["Plumbing"], notes: "Fast on emergencies. Prefers SMS." },
  { key: "elec", business: "Brightside Electrical", contact: "Mia Chen", phone: "0412 555 202", email: "mia@brightside.example", categories: ["Electrical"], notes: "Licensed for smoke alarm compliance certificates." },
  { key: "air", business: "Cool Change Air", contact: "Raj Patel", phone: "0412 555 303", email: "service@coolchange.example", categories: ["Air-con"], notes: "Annual service $140 per split system." },
  { key: "handy", business: "GC Handy Co", contact: "Tom Rivers", phone: "0412 555 404", email: "tom@gchandy.example", categories: ["Handyman", "Painting"], notes: "Half-day minimum." },
  { key: "appl", business: "Appliance Doctor GC", contact: "Lena Novak", phone: "0412 555 505", email: "bookings@appliancedoctor.example", categories: ["Appliances"], notes: null },
  { key: "lock", business: "Surfside Locksmiths", contact: "Ben Ortiz", phone: "0412 555 606", email: "ben@surfsidelocks.example", categories: ["Locksmith"], notes: "Can program the smart locks." },
  { key: "pest", business: "PestFree Gold Coast", contact: "Ana Silva", phone: "0412 555 707", email: "ana@pestfree.example", categories: ["Pest control"], notes: null },
  { key: "pool", business: "Blue Lagoon Pools", contact: "Josh King", phone: "0412 555 808", email: "josh@bluelagoon.example", categories: ["Pool & spa"], notes: "Weekly service at Broadbeach and Mermaid Waters." },
  { key: "allround", business: "Hinterland Trades", contact: "Sam Ellis", phone: "0412 555 909", email: "sam@hinterlandtrades.example", categories: ["Plumbing", "Electrical", "Handyman"], notes: "Backup for after-hours callouts." },
];

type SeedEquipment = { prop: string; key: string; type: string; name: string; room: string; model: string; installedMonthsAgo: number; serviceMonths: number; nextServiceInDays: number };

const EQUIPMENT: SeedEquipment[] = [
  { prop: "meriton", key: "m-hws", type: "hot_water", name: "Hot water system", room: "Laundry", model: "Rheem Stellar 330L", installedMonthsAgo: 40, serviceMonths: 24, nextServiceInDays: 9 },
  { prop: "meriton", key: "m-ac1", type: "aircon", name: "Living air-con", room: "Living", model: "Daikin FTXM71", installedMonthsAgo: 30, serviceMonths: 12, nextServiceInDays: 75 },
  { prop: "meriton", key: "m-ac2", type: "aircon", name: "Bedroom 1 air-con", room: "Bedroom 1", model: "Daikin FTXM35", installedMonthsAgo: 30, serviceMonths: 12, nextServiceInDays: 75 },
  { prop: "meriton", key: "m-sa", type: "smoke_alarm", name: "Smoke alarms (3)", room: "Living", model: "Clipsal 755RSSL", installedMonthsAgo: 26, serviceMonths: 12, nextServiceInDays: -6 },
  { prop: "broadbeach", key: "b-hws", type: "hot_water", name: "Hot water system", room: "Garage", model: "Rinnai Infinity 26", installedMonthsAgo: 60, serviceMonths: 24, nextServiceInDays: 220 },
  { prop: "broadbeach", key: "b-ac1", type: "aircon", name: "Living air-con", room: "Living", model: "Mitsubishi MSZ-AP80", installedMonthsAgo: 20, serviceMonths: 12, nextServiceInDays: 12 },
  { prop: "broadbeach", key: "b-ac2", type: "aircon", name: "Main bedroom air-con", room: "Bedroom 1", model: "Mitsubishi MSZ-AP35", installedMonthsAgo: 20, serviceMonths: 12, nextServiceInDays: 12 },
  { prop: "broadbeach", key: "b-sa", type: "smoke_alarm", name: "Smoke alarms (6)", room: "Dining", model: "Red RF10-PRO", installedMonthsAgo: 18, serviceMonths: 12, nextServiceInDays: 150 },
  { prop: "burleigh", key: "u-hws", type: "hot_water", name: "Hot water system", room: "Laundry", model: "Dux Proflo 250L", installedMonthsAgo: 70, serviceMonths: 24, nextServiceInDays: -20 },
  { prop: "burleigh", key: "u-ac1", type: "aircon", name: "Living air-con", room: "Living", model: "Fujitsu ASTH24", installedMonthsAgo: 36, serviceMonths: 12, nextServiceInDays: 40 },
  { prop: "burleigh", key: "u-sa", type: "smoke_alarm", name: "Smoke alarms (4)", room: "Bedroom 2", model: "Clipsal 755RSSL", installedMonthsAgo: 30, serviceMonths: 12, nextServiceInDays: 100 },
  { prop: "mainbeach", key: "a-hws", type: "hot_water", name: "Hot water system", room: "Laundry", model: "Rheem 125L electric", installedMonthsAgo: 50, serviceMonths: 24, nextServiceInDays: 300 },
  { prop: "mainbeach", key: "a-ac1", type: "aircon", name: "Living air-con", room: "Living", model: "Panasonic CS-Z50", installedMonthsAgo: 14, serviceMonths: 12, nextServiceInDays: 25 },
  { prop: "mainbeach", key: "a-sa", type: "smoke_alarm", name: "Smoke alarms (2)", room: "Bedroom", model: "Brooks EIB3016", installedMonthsAgo: 14, serviceMonths: 12, nextServiceInDays: 200 },
  { prop: "mermaid", key: "w-hws", type: "hot_water", name: "Heat pump hot water", room: "Laundry", model: "Reclaim Energy 315L", installedMonthsAgo: 24, serviceMonths: 24, nextServiceInDays: 60 },
  { prop: "mermaid", key: "w-ac1", type: "aircon", name: "Family room air-con", room: "Family room", model: "Daikin FTXV85", installedMonthsAgo: 28, serviceMonths: 12, nextServiceInDays: 4 },
  { prop: "mermaid", key: "w-sa", type: "smoke_alarm", name: "Smoke alarms (8)", room: "Living", model: "Red RF10-PRO", installedMonthsAgo: 28, serviceMonths: 12, nextServiceInDays: 130 },
];

type SeedTask = {
  prop: string;
  room: string;
  title: string;
  details?: string;
  category: string;
  status: "open" | "scheduled" | "done";
  contractor?: string;
  equipment?: string;
  loggedDaysAgo: number;
  scheduledInDays?: number; // relative to today (negative = past)
  fixDays?: number; // for done tasks, days from logged to completed
  cost?: number;
  by?: string;
  notes?: string[];
};

const STAFF = ["Jakub", "Ella (ops)", "Marco (field)"];

const TASKS: SeedTask[] = [
  // Open
  { prop: "meriton", room: "Ensuite", title: "Shower drain slow", details: "Guest reported water pooling during showers. Hair catcher looks clear.", category: "Plumbing", status: "open", loggedDaysAgo: 1, by: "Ella (ops)" },
  { prop: "meriton", room: "Balcony", title: "Sliding door sticks", details: "Door to balcony is hard to open, track may be full of sand.", category: "Handyman", status: "open", loggedDaysAgo: 3 },
  { prop: "broadbeach", room: "Kitchen", title: "Dishwasher not draining", details: "Error E24 on the display. Left a bucket under the sink.", category: "Appliances", status: "open", contractor: "appl", loggedDaysAgo: 2, by: "Marco (field)", notes: ["Called Appliance Doctor, waiting on a time."] },
  { prop: "broadbeach", room: OUTSIDE, title: "Side gate latch broken", details: "Latch won't catch so the pool fence isn't compliant. Cable-tied for now.", category: "Handyman", status: "open", loggedDaysAgo: 0, by: "Marco (field)" },
  { prop: "burleigh", room: "Bedroom 2", title: "Downlight flickering", category: "Electrical", status: "open", loggedDaysAgo: 5 },
  { prop: "burleigh", room: "Laundry", title: "Hot water runs lukewarm", details: "Two guests in a row mentioned it. System is ~6 years old.", category: "Plumbing", status: "open", equipment: "u-hws", loggedDaysAgo: 4 },
  { prop: "mermaid", room: "Pool deck", title: "Pool pump making noise", category: "Pool & spa", status: "open", contractor: "pool", loggedDaysAgo: 6 },
  { prop: "mermaid", room: "Bedroom 3", title: "Blind cord snapped", category: "Handyman", status: "open", loggedDaysAgo: 8, by: "Ella (ops)" },
  { prop: "mainbeach", room: WHOLE_PROPERTY, title: "Ants in kitchen and bathroom", category: "Pest control", status: "open", loggedDaysAgo: 2 },
  // Scheduled
  { prop: "meriton", room: "Laundry", title: "Hot water service", details: "Two-yearly service: relief valve and anode check.", category: "Plumbing", status: "scheduled", contractor: "plumb", equipment: "m-hws", loggedDaysAgo: 5, scheduledInDays: 6, by: "System" },
  { prop: "broadbeach", room: "Bathroom", title: "Toilet cistern keeps running", category: "Plumbing", status: "scheduled", contractor: "plumb", loggedDaysAgo: 4, scheduledInDays: 2, notes: ["Dean can do Thursday morning, between guests."] },
  { prop: "broadbeach", room: "Living", title: "Air-con service", category: "Air-con", status: "scheduled", contractor: "air", equipment: "b-ac1", loggedDaysAgo: 3, scheduledInDays: 9, by: "System" },
  { prop: "mainbeach", room: "Living", title: "Air-con dripping inside", details: "Drips from the head unit onto the couch. Towel placed under.", category: "Air-con", status: "scheduled", contractor: "air", equipment: "a-ac1", loggedDaysAgo: 6, scheduledInDays: 1 },
  { prop: "mermaid", room: "Kitchen", title: "Oven door glass cracked", category: "Appliances", status: "scheduled", contractor: "appl", loggedDaysAgo: 10, scheduledInDays: 4 },
  { prop: "burleigh", room: OUTSIDE, title: "Gutter clean before storm season", category: "Handyman", status: "scheduled", contractor: "handy", loggedDaysAgo: 12, scheduledInDays: 13 },
  // Done (spread over the last year)
  { prop: "meriton", room: "Kitchen", title: "Tap washer replaced", category: "Plumbing", status: "done", contractor: "plumb", loggedDaysAgo: 3, fixDays: 2, cost: 165 },
  { prop: "meriton", room: "Bedroom 2", title: "Wardrobe door off track", category: "Handyman", status: "done", contractor: "handy", loggedDaysAgo: 40, fixDays: 4, cost: 120 },
  { prop: "meriton", room: "Living", title: "Smoke alarm chirping", category: "Electrical", status: "done", contractor: "elec", equipment: "m-sa", loggedDaysAgo: 380, fixDays: 1, cost: 95 },
  { prop: "meriton", room: "Living", title: "Air-con service", category: "Air-con", status: "done", contractor: "air", equipment: "m-ac1", loggedDaysAgo: 300, fixDays: 7, cost: 140 },
  { prop: "broadbeach", room: "Pool deck", title: "Pool light not working", category: "Pool & spa", status: "done", contractor: "pool", loggedDaysAgo: 22, fixDays: 5, cost: 310 },
  { prop: "broadbeach", room: "Bedroom 4", title: "Fly screen torn", category: "Handyman", status: "done", contractor: "handy", loggedDaysAgo: 60, fixDays: 6, cost: 85 },
  { prop: "broadbeach", room: "Garage", title: "Hot water pressure relief valve", category: "Plumbing", status: "done", contractor: "plumb", equipment: "b-hws", loggedDaysAgo: 150, fixDays: 3, cost: 220 },
  { prop: "broadbeach", room: WHOLE_PROPERTY, title: "Smoke alarm compliance check", category: "Electrical", status: "done", contractor: "elec", equipment: "b-sa", loggedDaysAgo: 215, fixDays: 5, cost: 180 },
  { prop: "broadbeach", room: "Kitchen", title: "Rangehood light blown", category: "Electrical", status: "done", contractor: "allround", loggedDaysAgo: 95, fixDays: 3, cost: 75 },
  { prop: "burleigh", room: "Bathroom", title: "Regrout shower", category: "Handyman", status: "done", contractor: "handy", loggedDaysAgo: 120, fixDays: 12, cost: 450 },
  { prop: "burleigh", room: "Living", title: "Air-con not cooling", category: "Air-con", status: "done", contractor: "air", equipment: "u-ac1", loggedDaysAgo: 325, fixDays: 2, cost: 260 },
  { prop: "burleigh", room: "Courtyard", title: "Outdoor tap leaking", category: "Plumbing", status: "done", contractor: "plumb", loggedDaysAgo: 250, fixDays: 4, cost: 140 },
  { prop: "burleigh", room: "Kitchen", title: "Fridge seal replaced", category: "Appliances", status: "done", contractor: "appl", loggedDaysAgo: 30, fixDays: 8, cost: 190 },
  { prop: "mainbeach", room: "Bathroom", title: "Exhaust fan noisy", category: "Electrical", status: "done", contractor: "elec", loggedDaysAgo: 75, fixDays: 5, cost: 160 },
  { prop: "mainbeach", room: "Bedroom", title: "Smart lock batteries flat", category: "Locksmith", status: "done", contractor: "lock", loggedDaysAgo: 18, fixDays: 0, cost: 60 },
  { prop: "mainbeach", room: WHOLE_PROPERTY, title: "Cockroach treatment", category: "Pest control", status: "done", contractor: "pest", loggedDaysAgo: 180, fixDays: 6, cost: 220 },
  { prop: "mermaid", room: "Family room", title: "Air-con service", category: "Air-con", status: "done", contractor: "air", equipment: "w-ac1", loggedDaysAgo: 365, fixDays: 4, cost: 140 },
  { prop: "mermaid", room: "Ensuite", title: "Toilet seat loose", category: "Handyman", status: "done", contractor: "handy", loggedDaysAgo: 2, fixDays: 1, cost: 45 },
  { prop: "mermaid", room: "Laundry", title: "Washing machine leaking", category: "Appliances", status: "done", contractor: "appl", loggedDaysAgo: 45, fixDays: 3, cost: 230 },
  { prop: "mermaid", room: OUTSIDE, title: "Driveway light sensor faulty", category: "Electrical", status: "done", contractor: "elec", loggedDaysAgo: 140, fixDays: 9, cost: 130 },
  { prop: "mermaid", room: "Pool deck", title: "Pool chlorinator cell replaced", category: "Pool & spa", status: "done", contractor: "pool", loggedDaysAgo: 270, fixDays: 5, cost: 680 },
  { prop: "mermaid", room: "Bedroom 1", title: "Paint touch-ups after group stay", category: "Painting", status: "done", contractor: "handy", loggedDaysAgo: 205, fixDays: 10, cost: 380 },
];

export async function seedIfEmpty(db: DB) {
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(properties);
  if (count > 0) return false;
  await seed(db);
  return true;
}

export async function seed(db: DB) {
  const today = todayISO();
  const propIds: Record<string, string> = {};
  const propRooms: Record<string, string[]> = {};
  for (const p of PROPERTIES) {
    const [row] = await db
      .insert(properties)
      .values({ name: p.name, address: p.address, suburb: p.suburb, type: p.type, bedrooms: p.bedrooms, rooms: p.rooms, accessNotes: p.accessNotes })
      .returning({ id: properties.id });
    propIds[p.key] = row.id;
    propRooms[p.key] = p.rooms;
  }

  const conIds: Record<string, string> = {};
  for (const c of CONTRACTORS) {
    const { key, ...values } = c;
    const [row] = await db.insert(contractors).values(values).returning({ id: contractors.id });
    conIds[key] = row.id;
  }

  const eqIds: Record<string, string> = {};
  for (const e of EQUIPMENT) {
    const spot = spotForRoom(propRooms[e.prop], e.room, "equipment-" + e.key);
    const [row] = await db
      .insert(equipment)
      .values({
        propertyId: propIds[e.prop],
        type: e.type,
        name: e.name,
        room: e.room,
        posX: spot.x,
        posY: spot.y,
        model: e.model,
        installedOn: addMonths(today, -e.installedMonthsAgo),
        serviceMonths: e.serviceMonths,
        nextServiceOn: addDays(today, e.nextServiceInDays),
      })
      .returning({ id: equipment.id });
    eqIds[e.key] = row.id;
  }

  for (const [i, t] of TASKS.entries()) {
    const loggedDate = addDays(today, -t.loggedDaysAgo);
    const loggedAt = new Date(`${loggedDate}T${String(8 + (i % 9)).padStart(2, "0")}:${String((i * 7) % 60).padStart(2, "0")}:00+10:00`);
    const completedAt = t.status === "done" ? addDays(loggedDate, t.fixDays ?? 1) : null;
    const scheduledFor =
      t.status === "scheduled" ? addDays(today, t.scheduledInDays ?? 3) : t.status === "done" ? completedAt : null;
    const spot = spotForRoom(propRooms[t.prop], t.room, t.title);
    const [row] = await db
      .insert(tasks)
      .values({
        propertyId: propIds[t.prop],
        room: t.room,
        title: t.title,
        details: t.details ?? null,
        category: t.category,
        status: t.status,
        contractorId: t.contractor ? conIds[t.contractor] : null,
        equipmentId: t.equipment ? eqIds[t.equipment] : null,
        loggedAt,
        loggedBy: t.by ?? STAFF[i % STAFF.length],
        scheduledFor,
        completedAt,
        cost: t.cost != null ? t.cost.toFixed(2) : null,
        posX: spot.x,
        posY: spot.y,
      })
      .returning({ id: tasks.id });
    for (const [n, text] of (t.notes ?? []).entries()) {
      await db.insert(taskNotes).values({
        taskId: row.id,
        author: t.by ?? "Jakub",
        text,
        createdAt: new Date(loggedAt.getTime() + (n + 1) * 3600_000),
      });
    }
  }
}

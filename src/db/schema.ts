import {
  pgTable,
  uuid,
  text,
  integer,
  real,
  date,
  timestamp,
  numeric,
  index,
} from "drizzle-orm/pg-core";

export const TASK_STATUSES = ["open", "scheduled", "done"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const properties = pgTable("properties", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  address: text("address").notNull(),
  suburb: text("suburb").notNull(),
  type: text("type").notNull(),
  bedrooms: integer("bedrooms").notNull().default(1),
  rooms: text("rooms").array().notNull().default([]),
  floorPlanUrl: text("floor_plan_url"),
  accessNotes: text("access_notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const contractors = pgTable("contractors", {
  id: uuid("id").primaryKey().defaultRandom(),
  business: text("business").notNull(),
  contact: text("contact"),
  phone: text("phone"),
  email: text("email"),
  categories: text("categories").array().notNull().default([]),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const equipment = pgTable(
  "equipment",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    // hot_water | aircon | smoke_alarm | other
    type: text("type").notNull(),
    name: text("name").notNull(),
    room: text("room"),
    posX: real("pos_x").notNull().default(50),
    posY: real("pos_y").notNull().default(50),
    model: text("model"),
    installedOn: date("installed_on"),
    serviceMonths: integer("service_months"),
    nextServiceOn: date("next_service_on"),
    notes: text("notes"),
  },
  (t) => [index("equipment_property_idx").on(t.propertyId)],
);

export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    room: text("room").notNull(),
    title: text("title").notNull(),
    details: text("details"),
    // Not in the brief: trade category, used to filter the contractor picker.
    category: text("category"),
    status: text("status", { enum: TASK_STATUSES }).notNull().default("open"),
    contractorId: uuid("contractor_id").references(() => contractors.id, {
      onDelete: "set null",
    }),
    equipmentId: uuid("equipment_id").references(() => equipment.id, {
      onDelete: "set null",
    }),
    loggedAt: timestamp("logged_at", { withTimezone: true }).notNull().defaultNow(),
    loggedBy: text("logged_by").notNull(),
    scheduledFor: date("scheduled_for"),
    completedAt: date("completed_at"),
    // Not in the brief: job cost (from the invoice), used for "Spend this year".
    cost: numeric("cost", { precision: 10, scale: 2 }),
    posX: real("pos_x").notNull().default(50),
    posY: real("pos_y").notNull().default(50),
  },
  (t) => [
    index("tasks_property_idx").on(t.propertyId),
    index("tasks_status_idx").on(t.status),
    index("tasks_equipment_idx").on(t.equipmentId),
  ],
);

export const taskFiles = pgTable("task_files", {
  id: uuid("id").primaryKey().defaultRandom(),
  taskId: uuid("task_id")
    .notNull()
    .references(() => tasks.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  name: text("name"),
  // photo | quote | invoice
  kind: text("kind", { enum: ["photo", "quote", "invoice"] }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const taskNotes = pgTable("task_notes", {
  id: uuid("id").primaryKey().defaultRandom(),
  taskId: uuid("task_id")
    .notNull()
    .references(() => tasks.id, { onDelete: "cascade" }),
  author: text("author").notNull(),
  text: text("text").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Property = typeof properties.$inferSelect;
export type Contractor = typeof contractors.$inferSelect;
export type Equipment = typeof equipment.$inferSelect;
export type Task = typeof tasks.$inferSelect;
export type TaskFile = typeof taskFiles.$inferSelect;
export type TaskNote = typeof taskNotes.$inferSelect;

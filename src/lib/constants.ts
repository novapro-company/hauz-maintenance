export const CATEGORIES = [
  "Plumbing",
  "Electrical",
  "Air-con",
  "Appliances",
  "Handyman",
  "Locksmith",
  "Pest control",
  "Pool & spa",
  "Painting",
  "Cleaning",
] as const;

export const PROPERTY_TYPES = ["Apartment", "House", "Townhouse", "Villa", "Studio"] as const;

export const EQUIPMENT_TYPES = [
  { value: "hot_water", label: "Hot water system", category: "Plumbing", serviceMonths: 24 },
  { value: "aircon", label: "Air-con", category: "Air-con", serviceMonths: 12 },
  { value: "smoke_alarm", label: "Smoke alarm", category: "Electrical", serviceMonths: 12 },
  { value: "other", label: "Other", category: null, serviceMonths: null },
] as const;

export function equipmentLabel(type: string) {
  return EQUIPMENT_TYPES.find((e) => e.value === type)?.label ?? "Equipment";
}

export function equipmentCategory(type: string): string | null {
  return EQUIPMENT_TYPES.find((e) => e.value === type)?.category ?? null;
}

const KEYWORDS: [RegExp, string][] = [
  [/(air.?con|a\/c|aircon|split system|cooling|heat pump)/i, "Air-con"],
  [/(leak|tap|toilet|drain|shower|hot water|blocked|pipe|sink|plumb|cistern|water pressure)/i, "Plumbing"],
  [/(light|power|switch|socket|outlet|smoke alarm|electr|fuse|circuit|downlight|fan)/i, "Electrical"],
  [/(dishwasher|oven|fridge|washing machine|dryer|cooktop|microwave|rangehood|appliance)/i, "Appliances"],
  [/(lock|key|door code|deadbolt|smart lock)/i, "Locksmith"],
  [/(ant|cockroach|pest|termite|rodent|mice|rat|spider)/i, "Pest control"],
  [/(pool|spa|chlorin)/i, "Pool & spa"],
  [/(paint|scuff|mark on wall)/i, "Painting"],
  [/(clean|stain|carpet)/i, "Cleaning"],
  [/(hinge|cupboard|drawer|blind|curtain|screen|fly screen|door|window|tile|grout|shelf|handle|broken)/i, "Handyman"],
];

/** Best guess at a task's trade from its title and details. */
export function guessCategory(text: string): string | null {
  for (const [re, cat] of KEYWORDS) if (re.test(text)) return cat;
  return null;
}

/** Cookie that remembers whether the folder column shows names ("expanded") or icons only ("collapsed"). */
export const NAV_COOKIE = "hauz_nav";

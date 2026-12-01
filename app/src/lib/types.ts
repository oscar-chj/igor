import type { Group, UnitType } from "./groups";

export interface Chemical {
  name: string;
  cas: string;
  cid: number;
  pubchemTitle: string;
  group: Group;
  aliases: string[];
  note?: string;
  /** Must not share a unit with any other chemical, even one in the same group. */
  solo?: boolean;
  /** Extra groups this chemical must not share a unit with, beyond its group's rules. */
  avoid?: Group[];
  hCodes: string[];
  source: string;
}

/** One physical bottle. Inventory rows with count > 1 expand into several bottles. */
export interface Bottle {
  id: string;
  name: string;
  group: Group | null;
  /** Shares a unit only with bottles of the same chemical. */
  solo?: boolean;
  avoid?: Group[];
  note?: string;
  /** Where the bottle sits today, as typed by the user. */
  current?: string;
}

export interface Unit {
  id: string;
  name: string;
  type: UnitType;
  capacity: number;
  metal?: boolean;
}

export type SpillReason = "never-store" | "unclassified" | "no-unit-type" | "conflict" | "full";

export interface Spill {
  bottleId: string;
  reason: SpillReason;
  detail: string;
  blockers: Group[];
}

export interface UnitPlan {
  unitId: string;
  bottleIds: string[];
}

export interface Plan {
  units: UnitPlan[];
  spills: Spill[];
  /** Placed bottles that end up somewhere other than their current location. */
  moves: number;
  trace: string[];
}

import type * as z from "zod";
import { type Part, type TableData, tableSchema } from "./schema";

export class TableError extends Error {
  readonly problems: string[];
  constructor(problems: string[]) {
    super(`The table file has ${problems.length} problem(s):\n- ${problems.join("\n- ")}`);
    this.problems = problems;
  }
}

/** All switch IDs a part can report. */
export function switchesOf(part: Part): string[] {
  switch (part.type) {
    case "targetBank":
      return part.switches;
    case "ramp":
      return part.switches.map((s) => s.switch);
    case "popBumper":
    case "slingshot":
    case "target":
    case "dropTarget":
    case "rollover":
    case "spinner":
    case "captiveBall":
    case "roamer":
    case "reel":
    case "kicker":
      return [part.switch];
    case "plunger":
      return part.switch ? [part.switch] : [];
    default:
      return [];
  }
}

function pointsOf(part: Part): readonly (readonly number[])[] {
  switch (part.type) {
    case "wall":
    case "ramp":
    case "roamer":
      return part.path;
    case "slingshot":
      return [part.a, part.b, part.c];
    case "target":
    case "dropTarget":
    case "targetBank":
    case "gate":
    case "spinner":
      return [part.a, part.b];
    case "deck":
      return part.outline;
    case "arc":
    case "drain":
      return [];
    default:
      return [part.pos];
  }
}

/** Parses a table file. Throws a TableError that names every faulty part. */
export function parseTable(raw: unknown): TableData {
  const result = tableSchema.safeParse(raw);
  if (!result.success) {
    const parts = (raw as { parts?: { id?: string; type?: string }[] } | null)?.parts;
    throw new TableError(
      result.error.issues.map((issue: z.core.$ZodIssue) => {
        const index = issue.path[0] === "parts" ? Number(issue.path[1]) : Number.NaN;
        const part = Array.isArray(parts) ? parts[index] : undefined;
        const name = part ? `part "${part.id ?? `#${index}`}" (${part.type}): ` : "";
        return `${name}${issue.path.join(".")}: ${issue.message}`;
      }),
    );
  }
  const table = result.data;
  const problems: string[] = [];
  const seen = new Set<string>();
  const unique = (kind: string, key: string) => {
    if (seen.has(`${kind}:${key}`)) problems.push(`${kind} "${key}" is used more than once`);
    seen.add(`${kind}:${key}`);
  };
  for (const lamp of table.lamps) unique("lamp", lamp.id);
  const byId = new Map<string, Part>();
  for (const [index, part] of table.parts.entries()) {
    if (part.id) {
      unique("part", part.id);
      byId.set(part.id, part);
    }
    const name = `part "${part.id ?? `#${index}`}" (${part.type})`;
    for (const point of pointsOf(part)) {
      const [x = 0, y = 0] = point;
      if (x < -5 || y < -5 || x > table.playfield.width + 5 || y > table.playfield.length + 5) {
        problems.push(`${name}: point [${x}, ${y}] is outside the playfield`);
      }
    }
  }
  for (const part of table.parts) {
    if (part.type === "kicker" && "ramp" in part.eject) {
      if (byId.get(part.eject.ramp)?.type !== "ramp") {
        problems.push(`part "${part.id}" (kicker): unknown ramp "${part.eject.ramp}"`);
      }
    }
    if ("deck" in part && part.deck && byId.get(part.deck)?.type !== "deck") {
      problems.push(`part "${part.id}" (${part.type}): unknown deck "${part.deck}"`);
    }
    for (const exit of part.type === "ramp" ? (part.exits?.to ?? []) : []) {
      if (!["ramp", "kicker"].includes(byId.get(exit.part)?.type ?? "")) {
        problems.push(`part "${part.id}" (ramp): unknown exit "${exit.part}"`);
      }
    }
    if (part.type === "ramp" && part.diverter) {
      if (byId.get(part.diverter.to)?.type !== "kicker") {
        problems.push(`part "${part.id}" (ramp): unknown kicker "${part.diverter.to}"`);
      }
    }
  }
  for (const type of ["plunger", "drain"] as const) {
    const count = table.parts.filter((p) => p.type === type).length;
    if (count !== 1) problems.push(`a table needs exactly one ${type}, found ${count}`);
  }
  if (problems.length > 0) throw new TableError(problems);
  return table;
}

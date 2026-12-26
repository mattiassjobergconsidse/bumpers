import { existsSync, readdirSync } from "node:fs";
import type { TableModule } from "@bumpers/game";

const root = new URL("../tables/", import.meta.url);
export const tableIds = (): string[] =>
  readdirSync(root).filter(
    (id) => !id.startsWith("_") && existsSync(new URL(`${id}/index.ts`, root)),
  );
export async function loadTable(id: string): Promise<TableModule> {
  return ((await import(new URL(`${id}/index.ts`, root).href)) as { default: TableModule }).default;
}

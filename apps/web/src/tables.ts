import type { TableModule } from "@bumpers/game";

/**
 * Finds every folder in tables/ that has an index.ts. Adding a table needs no change here.
 * Titles are read at once; the table itself loads when it is picked.
 */
const modules = import.meta.glob<{ default: TableModule }>("../../../tables/[!_]*/index.ts");
const data = import.meta.glob<{ id: string; title: string; description?: string }>(
  "../../../tables/[!_]*/table.json",
  { eager: true, import: "default" },
);

export interface TableEntry {
  id: string;
  title: string;
  description: string;
  load: () => Promise<TableModule>;
}
export const tables: TableEntry[] = Object.entries(data).flatMap(([path, info]) => {
  const load = modules[path.replace("table.json", "index.ts")];
  if (!load) return [];
  return {
    id: info.id,
    title: info.title,
    description: info.description ?? "",
    load: async () => (await load()).default,
  };
});

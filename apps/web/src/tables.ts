import type { TableModule } from "@bumpers/game";
import type { Language } from "./i18n";
import { moveKeys } from "./store";

/**
 * Finds every folder in tables/ that has an index.ts. Adding a table needs no change here.
 * Titles are read at once; the table itself loads when it is picked.
 */
const modules = import.meta.glob<{ default: TableModule }>("../../../tables/[!_]*/index.ts");
const data = import.meta.glob<{
  id: string;
  title: string;
  description?: string;
  descriptionSv?: string;
}>("../../../tables/[!_]*/table.json", { eager: true, import: "default" });

/** Addresses only; a picture is fetched when a menu shows it. */
const art = import.meta.glob<string>("../../../tables/[!_]*/art/{back,playfield}-*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});

/** Tables that got a new name. The old folder is not shown, even if it is still there. */
const RENAMED: Record<string, string> = {
  "turnip-trouble": "red-water",
  "harbour-havoc": "black-tide",
  "hotel-hullabaloo": "ravenmoor",
  "dino-daycare": "broken-fence",
  "bunker-bunnies": "ash-county",
  "skyscraper-sloth": "last-titan",
};
moveKeys(RENAMED);

export interface TableEntry {
  id: string;
  title: string;
  about: (language: Language) => string;
  load: () => Promise<TableModule>;
  /** Backglass and playfield of the look with this number. */
  cover: (look: number) => { back?: string | undefined; playfield?: string | undefined };
}
export const tables: TableEntry[] = Object.entries(data).flatMap(([path, info]) => {
  const load = modules[path.replace("table.json", "index.ts")];
  if (!load || RENAMED[info.id]) return [];
  return {
    id: info.id,
    title: info.title,
    about: (language) => (language === "sv" && info.descriptionSv) || (info.description ?? ""),
    load: async () => (await load()).default,
    cover: (look) => {
      const file = (name: string, letter: string) =>
        art[path.replace("table.json", `art/${name}-${letter}.webp`)];
      const letter = "abc"[look] ?? "a";
      return { back: file("back", letter), playfield: file("playfield", letter) };
    },
  };
});

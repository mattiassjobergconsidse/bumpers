import type { SimEvent } from "@bumpers/format";
import { RulesRuntime } from "@bumpers/rules";
import { expect, it } from "vitest";
import { FONT } from "../apps/web/src/dotDisplay";
import { loadTable, tableIds } from "../scripts/tables";

/** Closes switches at random for a long time and looks at everything the display says. */
it.each(tableIds())(
  "%s never writes outside the display",
  async (id) => {
    const { table, rules } = await loadTable(id);
    const switches = [...new Set(table.parts.flatMap((p) => ("id" in p && p.id ? [p.id] : [])))];
    const wrong = new Set<string>();
    for (let seed = 1; seed <= 6; seed++) {
      const r = new RulesRuntime(rules, seed);
      r.handle([], [{ key: "start", down: true }]);
      r.handle([{ t: "fire", part: "plunger", kind: "plunger" }], []);
      let random = seed * 7919;
      const dice = (n: number) => {
        random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
        return Math.floor((random / 4294967296) * n);
      };
      for (let ms = 0; ms < 240_000 && r.state.phase === "playing"; ms++) {
        const events: SimEvent[] = [];
        if (ms % 170 === 0) {
          events.push({ t: "switch", id: switches[dice(switches.length)] ?? "", closed: true });
        }
        const key = (["left", "right", "launch"] as const)[dice(3)] ?? "left";
        const inputs =
          ms % 610 === 0
            ? [
                { key, down: true },
                { key, down: false },
              ]
            : [];
        r.handle(events, inputs);
        if (ms % 90 !== 0) continue;
        const { title, sub, picture, launchLabel } = r.view();
        for (const text of [title, sub]) if (text.length > 21) wrong.add(text);
        const words = (picture ?? []).flatMap((d) => (d.t === "text" ? [d.text] : []));
        for (const text of [title, sub, ...words])
          for (const letter of text)
            if (letter !== " " && !FONT[letter]) wrong.add(`${letter} ${text}`);
        if (launchLabel.length > 12) wrong.add(launchLabel);
        for (const d of picture ?? []) {
          // Figures may walk in and out at the sides.
          if (d.t === "sprite") continue;
          const wide = d.t === "text" ? d.text.length * (d.big ? 12 : 6) - 1 : d.w;
          const fits = d.x >= -1 && d.x + wide <= 129 && !/undefined|NaN/.test(JSON.stringify(d));
          if (!fits) wrong.add(JSON.stringify(d));
        }
      }
    }
    expect([...wrong]).toEqual([]);
  },
  60_000,
);

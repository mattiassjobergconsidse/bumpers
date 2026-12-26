import type { Physics } from "@bumpers/format";
import { t } from "./i18n";
import { save } from "./store";

/** [value, lowest, highest, step, Swedish, English] */
const SLIDERS: [keyof Physics, number, number, number, string, string][] = [
  ["slopeDeg", 3, 10, 0.1, "Bordets lutning (°)", "Table slope (°)"],
  [
    "flipperStrokeMs",
    12,
    45,
    0.5,
    "Flippertid upp (ms, lägre = starkare)",
    "Flipper time up (ms, lower = stronger)",
  ],
  ["flipperReturnMs", 20, 140, 1, "Flippertid ned (ms)", "Flipper time down (ms)"],
  ["flipperInertia", 0.0003, 0.004, 0.0001, "Flipperns tröghet", "Flipper inertia"],
  ["flipperBounce", 0, 0.95, 0.01, "Flipperstuds", "Flipper bounce"],
  [
    "flipperBounceFalloff",
    0,
    1.2,
    0.01,
    "Flipperstuds, minskning vid fart",
    "Flipper bounce lost with speed",
  ],
  ["flipperFriction", 0, 1.2, 0.01, "Flipperfriktion", "Flipper friction"],
  ["bounceRubber", 0, 0.95, 0.01, "Gummistuds", "Rubber bounce"],
  ["bounceMetal", 0, 0.9, 0.01, "Metallstuds", "Metal bounce"],
  ["bouncePlastic", 0, 0.9, 0.01, "Plaststuds", "Plastic bounce"],
  ["bounceWood", 0, 0.9, 0.01, "Trästuds", "Wood bounce"],
  ["bounceFalloff", 0, 0.8, 0.01, "Studs, minskning vid fart", "Bounce lost with speed"],
  ["wallFriction", 0, 0.8, 0.01, "Väggfriktion", "Wall friction"],
  ["rollingDrag", 0, 0.5, 0.01, "Rullmotstånd", "Rolling drag"],
  ["rampDrag", 0, 0.8, 0.01, "Rampmotstånd", "Ramp drag"],
  ["nudgeStrength", 0, 0.8, 0.01, "Knuffstyrka", "Nudge strength"],
];

/** Sliders for every physics value of the running table. */
export function buildTuning(
  panel: HTMLElement,
  tableId: string,
  physics: Physics,
  standard: Physics,
  language: string,
  onSpeed: (speed: number) => void,
): void {
  const remember = () => {
    const changed = Object.fromEntries(
      Object.entries(physics).filter(([k, v]) => standard[k as keyof Physics] !== v),
    );
    save(`physics.${tableId}`, changed);
  };
  const heading = document.createElement("h2");
  heading.textContent = t("tune");
  const help = document.createElement("p");
  help.textContent = t("tuneHelp");
  const speed = document.createElement("label");
  const select = document.createElement("select");
  for (const v of [1, 0.5, 0.25, 0.1]) select.add(new Option(`${v * 100} %`, String(v)));
  select.addEventListener("change", () => {
    onSpeed(Number(select.value));
    select.blur();
  });
  speed.append(t("speed"), select);
  const rows = SLIDERS.map(([key, min, max, step, sv, en]) => {
    const label = document.createElement("label");
    const out = document.createElement("output");
    const input = document.createElement("input");
    Object.assign(input, { type: "range", min, max, step });
    const show = () => {
      input.value = String(physics[key]);
      out.textContent = String(physics[key]);
    };
    show();
    input.addEventListener("input", () => {
      physics[key] = Number(input.value);
      out.textContent = input.value;
      remember();
    });
    // Give the keys back to the flippers after a drag.
    input.addEventListener("pointerup", () => input.blur());
    label.append(language === "sv" ? sv : en, out, input);
    return { label, show };
  });
  const buttons = document.createElement("div");
  buttons.className = "row";
  const reset = document.createElement("button");
  reset.type = "button";
  reset.textContent = t("reset");
  reset.addEventListener("click", () => {
    Object.assign(physics, standard);
    for (const r of rows) r.show();
    remember();
  });
  const copy = document.createElement("button");
  copy.type = "button";
  copy.textContent = t("copy");
  copy.addEventListener("click", async () => {
    const json = JSON.stringify({ physics }, null, 2);
    try {
      await navigator.clipboard.writeText(json);
      copy.textContent = t("copied");
    } catch {
      prompt(t("copyFailed"), JSON.stringify(physics));
    }
  });
  buttons.append(reset, copy);
  panel.replaceChildren(heading, help, speed, ...rows.map((r) => r.label), buttons);
}

import { defineRules } from "@bumpers/rules";

/** Everything the rules must remember for one player. Plain values only: no classes or functions. */
interface State {
  hits: number;
}

export default defineRules<State>({
  initial: () => ({ hits: 0 }),
  on: {
    "switch:bumper1": (ctx) => {
      ctx.state.hits++;
      ctx.score(100);
      ctx.sound("bumper");
    },
  },
  bonus: (ctx) => ctx.state.hits * 10,
  lamps: (ctx) => ({ light: ctx.state.hits >= 10 ? "on" : "blink" }),
});

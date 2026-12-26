import { type Ctx, defineRules, short } from "@bumpers/rules";

interface State {
  bank: [boolean, boolean, boolean];
  multiplier: number;
  hits: number;
}
type C = Ctx<State>;

function bank(ctx: C, i: 0 | 1 | 2): void {
  ctx.score(500);
  ctx.sound("target");
  if (ctx.state.bank[i]) return;
  ctx.state.bank[i] = true;
  if (!ctx.state.bank.every(Boolean)) return;
  ctx.state.multiplier = Math.min(4, ctx.state.multiplier + 1);
  ctx.say(`BONUS ${ctx.state.multiplier}X`);
  ctx.sound("award");
  ctx.coil("bank", "lower");
  ctx.after("bankUp", 6000);
}
const points = (n: number, sound: string) => (ctx: C) => {
  ctx.state.hits++;
  ctx.score(n);
  ctx.sound(sound);
};

export default defineRules<State>({
  initial: () => ({ bank: [false, false, false], multiplier: 1, hits: 0 }),
  onBallStart: (ctx) => {
    ctx.state.bank = [false, false, false];
    ctx.coil("bank", "raise");
  },
  bonus: (ctx) => {
    const total = ctx.state.hits * 100 * ctx.state.multiplier;
    ctx.state.hits = 0;
    ctx.state.multiplier = 1;
    return total;
  },
  on: {
    "switch:bumper1": points(100, "bumper"),
    "switch:bumper2": points(100, "bumper"),
    "switch:bumper3": points(100, "bumper"),
    "switch:slingL": points(10, "sling"),
    "switch:slingR": points(10, "sling"),
    "switch:spinner": points(150, "spinner"),
    "switch:inL": points(500, "lane"),
    "switch:inR": points(500, "lane"),
    "switch:outL": points(1000, "lane"),
    "switch:outR": points(1000, "lane"),
    "switch:tA": points(1000, "target"),
    "switch:tB": points(1000, "target"),
    "switch:bank1": (ctx) => bank(ctx, 0),
    "switch:bank2": (ctx) => bank(ctx, 1),
    "switch:bank3": (ctx) => bank(ctx, 2),
    "switch:rampMade": (ctx) => {
      const value = 5000 * ctx.state.multiplier;
      ctx.score(value);
      ctx.state.hits += 5;
      ctx.say("RAMP", short(value));
      ctx.sound("award");
    },
    "switch:saucer": (ctx) => {
      ctx.score(2500);
      ctx.sound("award");
      ctx.after("saucerOut", 900);
      if (ctx.ballsInPlay === 1) {
        ctx.say("TWO-BALL MULTIBALL");
        ctx.addBalls(1);
        ctx.ballSave(6000);
      }
    },
    "timer:saucerOut": (ctx) => ctx.coil("saucer", "fire"),
    "timer:bankUp": (ctx) => {
      ctx.state.bank = [false, false, false];
      ctx.coil("bank", "raise");
    },
  },
  lamps: (ctx) => ({
    bank1: ctx.state.bank[0] ? "on" : "blink",
    bank2: ctx.state.bank[1] ? "on" : "blink",
    bank3: ctx.state.bank[2] ? "on" : "blink",
    x2: ctx.state.multiplier >= 2 ? "on" : "off",
    x3: ctx.state.multiplier >= 3 ? "on" : "off",
    x4: ctx.state.multiplier >= 4 ? "on" : "off",
    jackpot: "blink",
    saucerLit: ctx.ballsInPlay === 1 ? "blink" : "off",
  }),
});

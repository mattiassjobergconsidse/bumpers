import { defineTable } from "@bumpers/game";
import looks from "./looks";
import { audio } from "./music";
import rules from "./rules";
import data from "./table.json";

export default defineTable(data, rules, looks, audio);

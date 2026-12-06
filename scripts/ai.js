import { runBotCommand } from "../lib/ai.js";
const prefix = process.argv[2] || "!";
const message = process.argv.slice(3).join(" ") || prefix + "help";
process.stdout.write(runBotCommand(message, prefix).reply + "\n");

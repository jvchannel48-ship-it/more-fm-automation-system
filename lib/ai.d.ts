export const AVAILABLE_COMMANDS: { id: string; label: string }[];
export const AVAILABLE_EVENTS: { id: string; label: string }[];
export function runBotCommand(message: string, prefix?: string): { matched: boolean; reply: string };

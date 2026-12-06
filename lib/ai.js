export const AVAILABLE_COMMANDS = [{id:"help",label:"Help"},{id:"ping",label:"Ping"},{id:"about",label:"About"},{id:"time",label:"Time"}];
export const AVAILABLE_EVENTS = [{id:"message",label:"Incoming message"},{id:"mention",label:"Bot mention"},{id:"test",label:"Test chat"}];
export function runBotCommand(message,prefix="!") {
 const text=String(message||"").trim();
 if(!text.startsWith(prefix)) return {matched:false,reply:"Use the configured prefix to run a command."};
 const [command]=text.slice(prefix.length).trim().toLowerCase().split(/\s+/);
 switch(command) {
  case "help": return {matched:true,reply:"Available commands: "+prefix+"help, "+prefix+"ping, "+prefix+"about, "+prefix+"time."};
  case "ping": return {matched:true,reply:"Pong! The Create AI test endpoint is responding."};
  case "about": return {matched:true,reply:"YS FM Create AI — local command simulator. It is not connected to Facebook Messenger."};
  case "time": return {matched:true,reply:new Date().toLocaleString("en-PH",{timeZone:"Asia/Manila"})};
  default: return {matched:true,reply:"Unknown command. Send "+prefix+"help to see available commands."};
 }
}
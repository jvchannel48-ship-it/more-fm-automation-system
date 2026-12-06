import { NextResponse } from "next/server";
import { AVAILABLE_COMMANDS, AVAILABLE_EVENTS, runBotCommand } from "@/lib/ai.js";
export const runtime="nodejs";
export async function GET(){return NextResponse.json({ok:true,mode:"local-test-only",commands:AVAILABLE_COMMANDS,events:AVAILABLE_EVENTS,facebookConnected:false});}
export async function POST(request){
 try {
  const body=await request.json(); const prefix=String(body.prefix||"!").trim();
  if(prefix.length!==1||/\s/.test(prefix)) return NextResponse.json({ok:false,error:"Prefix must be exactly one non-space character."},{status:400});
  if(body.action==="test") return NextResponse.json({ok:true,...runBotCommand(String(body.message||""),prefix),mode:"local-test-only"});
  if(body.action==="validate"){
   const commands=Array.isArray(body.commands)?body.commands.filter(id=>AVAILABLE_COMMANDS.some(item=>item.id===id)):[];
   const events=Array.isArray(body.events)?body.events.filter(id=>AVAILABLE_EVENTS.some(item=>item.id===id)):[];
   return NextResponse.json({ok:true,saved:true,prefix,adminUid:String(body.adminUid||"").trim(),commands,events,mode:"local-test-only"});
  }
  return NextResponse.json({ok:false,error:"Unsupported action."},{status:400});
 } catch {return NextResponse.json({ok:false,error:"Invalid request."},{status:400});}
}
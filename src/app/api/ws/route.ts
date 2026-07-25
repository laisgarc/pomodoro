import { experimental_upgradeWebSocket } from "@vercel/functions";
import { registerPomodoroSocket } from "@/lib/pomodoro-websocket";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export function GET() {
  return experimental_upgradeWebSocket((socket) => {
    registerPomodoroSocket(socket);
  });
}

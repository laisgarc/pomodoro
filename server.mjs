import { createServer } from "node:http";
import next from "next";
import { WebSocket, WebSocketServer } from "ws";

const port = Number.parseInt(process.env.PORT ?? "3000", 10);
const websocketPort = Number.parseInt(
  process.env.WEBSOCKET_PORT ?? String(port + 1),
  10,
);
const dev =
  process.argv.includes("--dev") || process.env.NODE_ENV !== "production";

let handleRequest = null;

const httpServer = createServer((req, res) => {
  if (!handleRequest) {
    res.statusCode = 503;
    res.end("Starting Next.js server...");
    return;
  }
  handleRequest(req, res);
});

const app = next({
  dev,
  port,
  hostname: "localhost",
});
const handle = app.getRequestHandler();

const rooms = new Map();

function normalizeCode(rawCode) {
  const code = String(rawCode ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
  return code.length >= 4 ? code : null;
}

function getRoom(code) {
  if (!rooms.has(code)) {
    rooms.set(code, {
      clients: new Set(),
      state: null,
    });
  }
  return rooms.get(code);
}

function send(socket, payload) {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(payload));
  }
}

function broadcastMemberCount(room) {
  for (const client of room.clients) {
    send(client, { type: "MEMBER_COUNT", memberCount: room.clients.size });
  }
}

function broadcastState(room, state, sender) {
  for (const client of room.clients) {
    if (client !== sender) {
      send(client, { type: "STATE", ...state });
    }
  }
}

function removeFromCurrentRoom(socket) {
  const currentCode = socket.roomCode;
  if (!currentCode) {
    return;
  }

  const room = rooms.get(currentCode);
  if (!room) {
    socket.roomCode = null;
    return;
  }

  room.clients.delete(socket);
  socket.roomCode = null;

  if (room.clients.size === 0) {
    rooms.delete(currentCode);
    return;
  }

  broadcastMemberCount(room);
}

app.prepare().then(() => {
  handleRequest = handle;
  const handleUpgrade = app.getUpgradeHandler();

  const wss = new WebSocketServer({ port: websocketPort });

  wss.on("connection", (socket) => {
    socket.roomCode = null;

    socket.on("message", (raw) => {
      let msg;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        send(socket, { type: "ERROR", message: "Invalid JSON payload." });
        return;
      }

      if (msg.type === "JOIN") {
        const code = normalizeCode(msg.roomCode);
        if (!code) {
          send(socket, {
            type: "ERROR",
            message: "Room code must have 4 to 6 alphanumeric chars.",
          });
          return;
        }

        removeFromCurrentRoom(socket);

        const room = getRoom(code);
        room.clients.add(socket);
        socket.roomCode = code;

        send(socket, {
          type: "ROOM_JOINED",
          roomCode: code,
          memberCount: room.clients.size,
          state: room.state,
          serverTime: Date.now(),
        });

        broadcastMemberCount(room);
        return;
      }

      if (msg.type === "LEAVE") {
        removeFromCurrentRoom(socket);
        return;
      }

      if (msg.type === "STATE") {
        const code = socket.roomCode;
        if (!code) {
          send(socket, { type: "ERROR", message: "Join a room first." });
          return;
        }

        const room = rooms.get(code);
        if (!room) {
          send(socket, { type: "ERROR", message: "Room not found." });
          return;
        }

        const clientEndsAt = Number(msg.endsAt);
        const clientSentAt = Number(msg.sentAt);
        const nextState = {
          mode: msg.mode,
          secondsLeft: Number(msg.secondsLeft ?? 0),
          running: Boolean(msg.running),
          endsAt: msg.running
            ? Date.now() +
              Math.max(
                0,
                clientEndsAt -
                  (Number.isFinite(clientSentAt) ? clientSentAt : Date.now()),
              )
            : null,
          focusCount: Number(msg.focusCount ?? 0),
        };

        room.state = nextState;
        broadcastState(
          room,
          { ...nextState, serverTime: Date.now() },
          socket,
        );
      }
    });

    socket.on("close", () => {
      removeFromCurrentRoom(socket);
    });
  });

  httpServer.on("upgrade", (req, socket, head) => {
    handleUpgrade(req, socket, head).catch(() => {
      socket.destroy();
    });
  });

  httpServer.listen(port, () => {
    console.log(
      `> Server listening at http://localhost:${port} (${dev ? "development" : "production"})`,
    );
    console.log(
      `> Pomodoro WebSocket listening at ws://localhost:${websocketPort}`,
    );
  });
});

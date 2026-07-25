import type { WebSocket, WebSocketData } from "@vercel/functions";
import { redis } from "@/lib/redis";

type TimerMode = "pomodoro" | "short" | "long";

type TimerState = {
  mode: TimerMode;
  secondsLeft: number;
  running: boolean;
  endsAt: number | null;
  focusCount: number;
};

type Connection = {
  id: string;
  roomCode: string | null;
  socket: WebSocket;
};

type RelayEvent =
  | {
      origin: string;
      roomCode: string;
      type: "MEMBER_COUNT";
      memberCount: number;
    }
  | {
      origin: string;
      roomCode: string;
      type: "STATE";
      state: TimerState;
    };

type Hub = {
  connections: Map<WebSocket, Connection>;
  instanceId: string;
  localRooms: Map<string, Set<WebSocket>>;
  localStates: Map<string, TimerState>;
  redisSubscriber: ReturnType<NonNullable<typeof redis>["duplicate"]> | null;
  subscriberStarted: boolean;
  heartbeat: ReturnType<typeof setInterval> | null;
};

const PRESENCE_TTL_MS = 90_000;
const ROOM_TTL_SECONDS = 86_400;
const CHANNEL_PATTERN = "pomodoro:room:*";

const hub: Hub = {
  connections: new Map(),
  instanceId: crypto.randomUUID(),
  localRooms: new Map(),
  localStates: new Map(),
  redisSubscriber: null,
  subscriberStarted: false,
  heartbeat: null,
};

function roomChannel(roomCode: string) {
  return `pomodoro:room:${roomCode}`;
}

function presenceKey(roomCode: string) {
  return `pomodoro:presence:${roomCode}`;
}

function stateKey(roomCode: string) {
  return `pomodoro:state:${roomCode}`;
}

function normalizeRoomCode(value: unknown) {
  const code = String(value ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);

  return code.length >= 4 ? code : null;
}

function isTimerMode(value: unknown): value is TimerMode {
  return value === "pomodoro" || value === "short" || value === "long";
}

function parseTimerState(message: Record<string, unknown>): TimerState | null {
  const secondsLeft = Number(message.secondsLeft);
  const running = Boolean(message.running);
  const endsAt = message.endsAt === null ? null : Number(message.endsAt);
  const sentAt = Number(message.sentAt);
  const focusCount = Number(message.focusCount ?? 0);

  if (
    !isTimerMode(message.mode) ||
    !Number.isFinite(secondsLeft) ||
    secondsLeft < 0 ||
    secondsLeft > 3_600 ||
    (running && !Number.isFinite(endsAt)) ||
    !Number.isInteger(focusCount) ||
    focusCount < 0
  ) {
    return null;
  }

  return {
    mode: message.mode,
    secondsLeft: Math.floor(secondsLeft),
    running,
    endsAt:
      running && endsAt !== null
        ? Date.now() +
          Math.max(0, endsAt - (Number.isFinite(sentAt) ? sentAt : Date.now()))
        : null,
    focusCount,
  };
}

function send(socket: WebSocket, payload: object) {
  if (socket.readyState === 1) {
    socket.send(JSON.stringify(payload));
  }
}

function broadcastLocal(
  roomCode: string,
  payload: object,
  excludedSocket?: WebSocket,
) {
  for (const socket of hub.localRooms.get(roomCode) ?? []) {
    if (socket !== excludedSocket) {
      send(socket, payload);
    }
  }
}

async function publish(event: RelayEvent) {
  if (redis) {
    await redis.publish(roomChannel(event.roomCode), JSON.stringify(event));
  }
}

async function getMemberCount(roomCode: string) {
  if (!redis) {
    return hub.localRooms.get(roomCode)?.size ?? 0;
  }

  const key = presenceKey(roomCode);
  await redis.zremrangebyscore(key, 0, Date.now() - PRESENCE_TTL_MS);
  return redis.zcard(key);
}

async function broadcastMemberCount(roomCode: string) {
  const memberCount = await getMemberCount(roomCode);
  broadcastLocal(roomCode, { type: "MEMBER_COUNT", memberCount });
  await publish({
    origin: hub.instanceId,
    roomCode,
    type: "MEMBER_COUNT",
    memberCount,
  });
}

async function readRoomState(roomCode: string) {
  if (!redis) {
    return hub.localStates.get(roomCode) ?? null;
  }

  const rawState = await redis.get(stateKey(roomCode));
  if (!rawState) return null;

  try {
    return parseTimerState(
      JSON.parse(rawState) as Record<string, unknown>,
    );
  } catch {
    return null;
  }
}

async function writeRoomState(roomCode: string, state: TimerState) {
  if (!redis) {
    hub.localStates.set(roomCode, state);
    return;
  }

  await redis.set(
    stateKey(roomCode),
    JSON.stringify(state),
    "EX",
    ROOM_TTL_SECONDS,
  );
}

async function ensureRedisSubscriber() {
  if (!redis || hub.subscriberStarted) return;

  hub.subscriberStarted = true;
  hub.redisSubscriber = redis.duplicate();
  hub.redisSubscriber.on("error", (error) => {
    console.error("[pomodoro] Redis subscriber error:", error);
  });
  hub.redisSubscriber.on("pmessage", (_pattern, _channel, rawEvent) => {
    try {
      const event = JSON.parse(rawEvent) as RelayEvent;
      if (event.origin === hub.instanceId) return;

      if (event.type === "STATE") {
        broadcastLocal(event.roomCode, {
          type: "STATE",
          ...event.state,
          serverTime: Date.now(),
        });
      } else {
        broadcastLocal(event.roomCode, {
          type: "MEMBER_COUNT",
          memberCount: event.memberCount,
        });
      }
    } catch {
      // Eventos inválidos no canal são ignorados.
    }
  });

  await hub.redisSubscriber.psubscribe(CHANNEL_PATTERN);
}

function startHeartbeat() {
  if (!redis || hub.heartbeat) return;
  const redisClient = redis;

  hub.heartbeat = setInterval(() => {
    const activeConnections = [...hub.connections.values()].filter(
      (connection) => connection.roomCode,
    );
    const activeRooms = new Set(
      activeConnections.flatMap((connection) =>
        connection.roomCode ? [connection.roomCode] : [],
      ),
    );

    void Promise.all(
      activeConnections.map((connection) =>
        redisClient.zadd(
          presenceKey(connection.roomCode!),
          Date.now(),
          connection.id,
        ),
      ),
    ).then(() =>
      Promise.all([...activeRooms].map((roomCode) => broadcastMemberCount(roomCode))),
    );
  }, 30_000);
}

function stopHeartbeatWhenIdle() {
  if (hub.connections.size === 0 && hub.heartbeat) {
    clearInterval(hub.heartbeat);
    hub.heartbeat = null;
  }
}

async function leaveRoom(connection: Connection) {
  const roomCode = connection.roomCode;
  if (!roomCode) return;

  hub.localRooms.get(roomCode)?.delete(connection.socket);
  if (hub.localRooms.get(roomCode)?.size === 0) {
    hub.localRooms.delete(roomCode);
    if (!redis) hub.localStates.delete(roomCode);
  }

  connection.roomCode = null;
  if (redis) {
    await redis.zrem(presenceKey(roomCode), connection.id);
  }
  await broadcastMemberCount(roomCode);
}

async function joinRoom(connection: Connection, rawCode: unknown) {
  const roomCode = normalizeRoomCode(rawCode);
  if (!roomCode) {
    send(connection.socket, {
      type: "ERROR",
      message: "O código da sala deve ter entre 4 e 6 caracteres.",
    });
    return;
  }

  await leaveRoom(connection);
  await ensureRedisSubscriber();

  connection.roomCode = roomCode;
  const localRoom = hub.localRooms.get(roomCode) ?? new Set<WebSocket>();
  localRoom.add(connection.socket);
  hub.localRooms.set(roomCode, localRoom);

  if (redis) {
    const key = presenceKey(roomCode);
    await redis.zadd(key, Date.now(), connection.id);
    await redis.expire(key, ROOM_TTL_SECONDS);
  }

  const [memberCount, state] = await Promise.all([
    getMemberCount(roomCode),
    readRoomState(roomCode),
  ]);

  send(connection.socket, {
    type: "ROOM_JOINED",
    roomCode,
    memberCount,
    state,
    serverTime: Date.now(),
  });
  await broadcastMemberCount(roomCode);
}

async function handleMessage(connection: Connection, data: WebSocketData) {
  let message: Record<string, unknown>;

  try {
    message = JSON.parse(String(data)) as Record<string, unknown>;
  } catch {
    send(connection.socket, {
      type: "ERROR",
      message: "Payload JSON inválido.",
    });
    return;
  }

  if (message.type === "JOIN") {
    await joinRoom(connection, message.roomCode);
    return;
  }

  if (message.type === "LEAVE") {
    await leaveRoom(connection);
    return;
  }

  if (message.type !== "STATE" || !connection.roomCode) {
    send(connection.socket, {
      type: "ERROR",
      message: "Entre em uma sala antes de sincronizar o timer.",
    });
    return;
  }

  const state = parseTimerState(message);
  if (!state) {
    send(connection.socket, {
      type: "ERROR",
      message: "Estado do timer inválido.",
    });
    return;
  }

  await writeRoomState(connection.roomCode, state);
  broadcastLocal(
    connection.roomCode,
    { type: "STATE", ...state, serverTime: Date.now() },
    connection.socket,
  );
  await publish({
    origin: hub.instanceId,
    roomCode: connection.roomCode,
    type: "STATE",
    state,
  });
}

export function registerPomodoroSocket(socket: WebSocket) {
  const connection: Connection = {
    id: crypto.randomUUID(),
    roomCode: null,
    socket,
  };

  hub.connections.set(socket, connection);
  startHeartbeat();

  socket.on("message", (data) => {
    void handleMessage(connection, data).catch((error) => {
      console.error("[pomodoro] WebSocket message error:", error);
      send(socket, { type: "ERROR", message: "Erro interno do servidor." });
    });
  });

  socket.on("close", () => {
    void leaveRoom(connection).finally(() => {
      hub.connections.delete(socket);
      stopHeartbeatWhenIdle();
    });
  });
}

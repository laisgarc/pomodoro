import Redis from "ioredis";

function createRedisClient() {
  const redisUrl = process.env.REDIS_URL;

  if (!redisUrl) {
    if (process.env.NODE_ENV === "production") {
      console.warn(
        "[pomodoro] REDIS_URL não configurada; salas funcionarão apenas dentro de uma instância.",
      );
    }
    return null;
  }

  const client = new Redis(redisUrl, {
    maxRetriesPerRequest: null,
    retryStrategy: (attempt) => Math.min(attempt * 200, 5_000),
  });

  client.on("error", (error) => {
    console.error("[pomodoro] Redis connection error:", error);
  });

  return client;
}

export const redis = createRedisClient();

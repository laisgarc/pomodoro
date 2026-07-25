"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  DURATIONS,
  MODE_TAB_METADATA,
  type TimerMode,
  type TimerState,
} from "../pomodoro-config";

const ROOM_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateRoomCode() {
  return Array.from(
    { length: 6 },
    () => ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)],
  ).join("");
}

export function usePomodoroApp() {
  const [mode, setMode] = useState<TimerMode>("pomodoro");
  const [secondsLeft, setSecondsLeft] = useState(DURATIONS.pomodoro);
  const [running, setRunning] = useState(false);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [joinInput, setJoinInput] = useState("");
  const [memberCount, setMemberCount] = useState(1);
  const [showJoin, setShowJoin] = useState(false);
  const [tomatoes, setTomatoes] = useState(0);
  const [copied, setCopied] = useState(false);
  const [shake, setShake] = useState(false);
  const [socketReady, setSocketReady] = useState(false);

  const socketRef = useRef<WebSocket | null>(null);
  const pendingRoomRef = useRef<string | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const reconnectAttemptsRef = useRef(0);
  const isReceivingRef = useRef(false);
  const startAudioRef = useRef<HTMLAudioElement | null>(null);
  const timerStateRef = useRef<TimerState>({
    mode: "pomodoro",
    secondsLeft: DURATIONS.pomodoro,
    running: false,
    endsAt: null,
    focusCount: 0,
  });

  useEffect(() => {
    timerStateRef.current = {
      mode,
      secondsLeft,
      running,
      endsAt,
      focusCount: tomatoes,
    };
  }, [endsAt, mode, running, secondsLeft, tomatoes]);

  const playBellSound = useCallback(() => {
    startAudioRef.current ??= new Audio(
      "/floraphonic-hotel-bell-ding-2-202586.mp3",
    );
    startAudioRef.current.currentTime = 0;
    startAudioRef.current.volume = 0.7;
    void startAudioRef.current.play().catch(() => {
      // O timer continua funcionando caso o navegador bloqueie o áudio.
    });
  }, []);

  const unlockBellSound = useCallback(() => {
    startAudioRef.current ??= new Audio(
      "/floraphonic-hotel-bell-ding-2-202586.mp3",
    );

    const audio = startAudioRef.current;
    audio.volume = 0;
    void audio.play().then(() => {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = 0.7;
    }).catch(() => {
      audio.volume = 0.7;
    });
  }, []);

  useEffect(() => {
    const minutes = Math.floor(secondsLeft / 60)
      .toString()
      .padStart(2, "0");
    const seconds = (secondsLeft % 60).toString().padStart(2, "0");
    const { emoji, label } = MODE_TAB_METADATA[mode];

    document.title = `${emoji} ${minutes}:${seconds} — ${label}`;
  }, [mode, secondsLeft]);

  const broadcast = useCallback(
    (state: TimerState) => {
      if (
        roomCode &&
        socketRef.current?.readyState === WebSocket.OPEN &&
        !isReceivingRef.current
      ) {
        socketRef.current.send(
          JSON.stringify({ type: "STATE", ...state, sentAt: Date.now() }),
        );
      }
    },
    [roomCode],
  );

  useEffect(() => {
    if (!running) return;

    const updateTimer = () => {
      const remainingSeconds = Math.max(
        0,
        Math.ceil(((endsAt ?? Date.now()) - Date.now()) / 1000),
      );

      if (remainingSeconds > 0) {
        setSecondsLeft(remainingSeconds);
        return;
      }

      const completedFocusCount = mode === "pomodoro" ? tomatoes + 1 : tomatoes;
      const nextMode: TimerMode =
        mode === "pomodoro"
          ? completedFocusCount % 4 === 0
            ? "long"
            : "short"
          : "pomodoro";
      const nextEndsAt =
        (endsAt ?? Date.now()) + DURATIONS[nextMode] * 1000;
      const nextState: TimerState = {
        mode: nextMode,
        secondsLeft: DURATIONS[nextMode],
        running: true,
        endsAt: nextEndsAt,
        focusCount: completedFocusCount,
      };

      if (mode === "pomodoro") {
        setTomatoes(completedFocusCount);
      }
      playBellSound();
      setMode(nextMode);
      setSecondsLeft(nextState.secondsLeft);
      setRunning(true);
      setEndsAt(nextEndsAt);
      setShake(true);
      setTimeout(() => setShake(false), 600);
      broadcast(nextState);
    };

    updateTimer();
    const interval = window.setInterval(updateTimer, 250);

    return () => window.clearInterval(interval);
  }, [broadcast, endsAt, mode, playBellSound, running, tomatoes]);

  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const socketUrl =
      process.env.NODE_ENV === "development"
        ? `ws://${window.location.hostname}:3001`
        : `${protocol}//${window.location.host}/api/ws`;
    let disposed = false;

    function receiveTimerState(
      state: TimerState,
      serverTime?: number,
      playRemoteSound = false,
    ) {
      const currentState = timerStateRef.current;
      const shouldPlaySound =
        playRemoteSound &&
        state.running &&
        (!currentState.running || currentState.mode !== state.mode);
      const receivedEndsAt =
        state.running && Number.isFinite(state.endsAt)
          ? Number.isFinite(serverTime)
            ? Date.now() + (state.endsAt! - serverTime!)
            : state.endsAt
          : state.running
            ? Date.now() + state.secondsLeft * 1000
            : null;

      isReceivingRef.current = true;
      setMode(state.mode);
      setSecondsLeft(state.secondsLeft);
      setRunning(state.running);
      setEndsAt(receivedEndsAt);
      setTomatoes(Number.isInteger(state.focusCount) ? state.focusCount : 0);
      if (shouldPlaySound) {
        playBellSound();
      }
      setTimeout(() => {
        isReceivingRef.current = false;
      }, 0);
    }

    const connect = () => {
      if (disposed) return;

      const socket = new WebSocket(socketUrl);
      socketRef.current = socket;

      socket.addEventListener("open", () => {
        if (disposed || socketRef.current !== socket) {
          socket.close();
          return;
        }

        setSocketReady(true);
        reconnectAttemptsRef.current = 0;

        if (pendingRoomRef.current) {
          socket.send(
            JSON.stringify({
              type: "JOIN",
              roomCode: pendingRoomRef.current,
            }),
          );
        }
      });

      socket.addEventListener("close", () => {
        if (socketRef.current !== socket) {
          return;
        }

        setSocketReady(false);
        setMemberCount(1);
        socketRef.current = null;
        if (disposed) return;

        const attempt = reconnectAttemptsRef.current;
        reconnectAttemptsRef.current = attempt + 1;
        reconnectTimeoutRef.current = setTimeout(
          connect,
          Math.min(1000 * 2 ** attempt, 10000),
        );
      });

      socket.addEventListener("error", () => socket.close());
      socket.addEventListener("message", (event) => {
        try {
          const message = JSON.parse(String(event.data));

          if (message.type === "ROOM_JOINED") {
            pendingRoomRef.current = message.roomCode;
            setRoomCode(message.roomCode);
            setMemberCount(message.memberCount ?? 1);
            if (message.state) {
              receiveTimerState(message.state, message.serverTime);
            } else {
              socket.send(
                JSON.stringify({
                  type: "STATE",
                  ...timerStateRef.current,
                  sentAt: Date.now(),
                }),
              );
            }
          } else if (message.type === "MEMBER_COUNT") {
            setMemberCount(message.memberCount ?? 1);
          } else if (message.type === "STATE") {
            receiveTimerState(message, message.serverTime, true);
          }
        } catch {
          // Payloads inválidos não devem interromper o timer.
        }
      });
    };

    connect();
    const socketStatusInterval = window.setInterval(() => {
      const socket = socketRef.current;
      setSocketReady(socket?.readyState === WebSocket.OPEN);
    }, 250);

    return () => {
      disposed = true;
      window.clearInterval(socketStatusInterval);
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      const activeSocket = socketRef.current;
      socketRef.current = null;
      activeSocket?.close();
    };
  }, [playBellSound]);

  function setupRoom(code: string) {
    const normalizedCode = code.trim().toUpperCase();
    if (!normalizedCode) return;

    unlockBellSound();
    pendingRoomRef.current = normalizedCode;
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({ type: "JOIN", roomCode: normalizedCode }),
      );
    }
    setShowJoin(false);
    setJoinInput("");
  }

  function leaveRoom() {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type: "LEAVE" }));
    }
    pendingRoomRef.current = null;
    setRoomCode(null);
    setMemberCount(1);
  }

  function changeMode(nextMode: TimerMode) {
    const nextState = {
      mode: nextMode,
      secondsLeft: DURATIONS[nextMode],
      running: false,
      endsAt: null,
      focusCount: tomatoes,
    };
    setMode(nextMode);
    setSecondsLeft(nextState.secondsLeft);
    setRunning(false);
    setEndsAt(null);
    broadcast(nextState);
  }

  function toggleTimer() {
    const nextSeconds = secondsLeft === 0 ? DURATIONS[mode] : secondsLeft;
    const nextRunning = secondsLeft === 0 || !running;
    const nextEndsAt = nextRunning
      ? Date.now() + nextSeconds * 1000
      : null;
    if (nextRunning) {
      playBellSound();
    }
    setSecondsLeft(nextSeconds);
    setRunning(nextRunning);
    setEndsAt(nextEndsAt);
    broadcast({
      mode,
      secondsLeft: nextSeconds,
      running: nextRunning,
      endsAt: nextEndsAt,
      focusCount: tomatoes,
    });
  }

  function resetTimer() {
    setSecondsLeft(DURATIONS[mode]);
    setRunning(false);
    setEndsAt(null);
    broadcast({
      mode,
      secondsLeft: DURATIONS[mode],
      running: false,
      endsAt: null,
      focusCount: tomatoes,
    });
  }

  async function copyRoomCode() {
    if (!roomCode) return;
    await navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return {
    mode,
    secondsLeft,
    running,
    roomCode,
    joinInput,
    memberCount,
    showJoin,
    tomatoes,
    copied,
    shake,
    socketReady,
    changeMode,
    toggleTimer,
    resetTimer,
    createRoom: () => setupRoom(generateRoomCode()),
    leaveRoom,
    copyRoomCode,
    showJoinForm: () => setShowJoin(true),
    setJoinInput,
    joinRoom: () => setupRoom(joinInput),
  };
}

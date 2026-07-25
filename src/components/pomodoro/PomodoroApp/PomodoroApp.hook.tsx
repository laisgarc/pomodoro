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

function playTimerChime(audioContext: AudioContext) {
  const now = audioContext.currentTime;
  const masterGain = audioContext.createGain();

  masterGain.gain.setValueAtTime(0.0001, now);
  masterGain.gain.exponentialRampToValueAtTime(1, now + 0.015);
  masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
  masterGain.connect(audioContext.destination);

  [
    { frequency: 880, start: 0, duration: 0.22 },
    { frequency: 1174.66, start: 0.24, duration: 0.5 },
  ].forEach(({ frequency, start, duration }) => {
    const oscillator = audioContext.createOscillator();
    const noteGain = audioContext.createGain();
    const startsAt = now + start;
    const endsAt = startsAt + duration;

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, startsAt);
    oscillator.frequency.exponentialRampToValueAtTime(
      frequency * 0.995,
      endsAt,
    );
    noteGain.gain.setValueAtTime(0.0001, startsAt);
    noteGain.gain.exponentialRampToValueAtTime(1, startsAt + 0.015);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, endsAt);

    oscillator.connect(noteGain);
    noteGain.connect(masterGain);
    oscillator.start(startsAt);
    oscillator.stop(endsAt);
  });
}

function playStartSound(audioContext: AudioContext) {
  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(523.25, now);
  oscillator.frequency.exponentialRampToValueAtTime(659.25, now + 0.12);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(1, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.22);
}

export function usePomodoroApp() {
  const [mode, setMode] = useState<TimerMode>("pomodoro");
  const [secondsLeft, setSecondsLeft] = useState(DURATIONS.pomodoro);
  const [running, setRunning] = useState(false);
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
  const audioContextRef = useRef<AudioContext | null>(null);

  async function prepareAudio() {
    audioContextRef.current ??= new AudioContext();

    if (audioContextRef.current.state === "suspended") {
      await audioContextRef.current.resume();
    }

    return audioContextRef.current;
  }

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
        socketRef.current.send(JSON.stringify({ type: "STATE", ...state }));
      }
    },
    [roomCode],
  );

  useEffect(() => {
    if (!running) return;

    const timeout = setTimeout(() => {
      if (secondsLeft > 1) {
        setSecondsLeft(secondsLeft - 1);
        return;
      }

      const completedFocusCount = mode === "pomodoro" ? tomatoes + 1 : tomatoes;
      const nextMode: TimerMode =
        mode === "pomodoro"
          ? completedFocusCount % 4 === 0
            ? "long"
            : "short"
          : "pomodoro";
      const nextState: TimerState = {
        mode: nextMode,
        secondsLeft: DURATIONS[nextMode],
        running: true,
      };

      if (mode === "pomodoro") {
        setTomatoes(completedFocusCount);
      }
      if (audioContextRef.current?.state === "running") {
        playTimerChime(audioContextRef.current);
      }
      setMode(nextMode);
      setSecondsLeft(nextState.secondsLeft);
      setRunning(true);
      setShake(true);
      setTimeout(() => setShake(false), 600);
      broadcast(nextState);
    }, 1000);

    return () => clearTimeout(timeout);
  }, [broadcast, mode, running, secondsLeft, tomatoes]);

  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const socketUrl =
      process.env.NODE_ENV === "development"
        ? `ws://${window.location.hostname}:3001`
        : `${protocol}//${window.location.host}/api/ws`;
    let disposed = false;

    function receiveTimerState(state: TimerState) {
      isReceivingRef.current = true;
      setMode(state.mode);
      setSecondsLeft(state.secondsLeft);
      setRunning(state.running);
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
            if (message.state) receiveTimerState(message.state);
          } else if (message.type === "MEMBER_COUNT") {
            setMemberCount(message.memberCount ?? 1);
          } else if (message.type === "STATE") {
            receiveTimerState(message);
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
  }, []);

  function setupRoom(code: string) {
    const normalizedCode = code.trim().toUpperCase();
    if (!normalizedCode) return;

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
    };
    setMode(nextMode);
    setSecondsLeft(nextState.secondsLeft);
    setRunning(false);
    broadcast(nextState);
  }

  function toggleTimer() {
    const nextSeconds = secondsLeft === 0 ? DURATIONS[mode] : secondsLeft;
    const nextRunning = secondsLeft === 0 || !running;
    if (nextRunning) {
      void prepareAudio().then(playStartSound);
    }
    setSecondsLeft(nextSeconds);
    setRunning(nextRunning);
    broadcast({ mode, secondsLeft: nextSeconds, running: nextRunning });
  }

  function resetTimer() {
    setSecondsLeft(DURATIONS[mode]);
    setRunning(false);
    broadcast({ mode, secondsLeft: DURATIONS[mode], running: false });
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

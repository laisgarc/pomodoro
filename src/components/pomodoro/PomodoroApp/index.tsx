"use client";

import { DoodleBackground } from "../DoodleBackground";
import { ModeSelector } from "../ModeSelector";
import { MODE_TEXT_CLASSES } from "../pomodoro-config";
import { SharedRoomCard } from "../SharedRoomCard";
import { TimerCard } from "../TimerCard";
import { usePomodoroApp } from "./PomodoroApp.hook";

export function PomodoroApp() {
  const {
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
    createRoom,
    leaveRoom,
    copyRoomCode,
    showJoinForm,
    setJoinInput,
    joinRoom,
  } = usePomodoroApp();

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-paper px-4 pt-5 pb-9 font-handwriting">
      <DoodleBackground />
      <div className="relative z-1 w-full max-w-[440px]">
        <header className="mb-5 text-center">
          <h1 className="m-0 text-5xl leading-[1.05] font-bold text-ink">
            🍅 Pomo
            <span className={MODE_TEXT_CLASSES[mode]}>doro!</span>
          </h1>
          <p className="mt-1 mb-0 text-lg text-muted italic">
            foco + rabiscos + café ☕
          </p>
        </header>

        <ModeSelector activeMode={mode} onChange={changeMode} />
        <TimerCard
          mode={mode}
          secondsLeft={secondsLeft}
          running={running}
          tomatoes={tomatoes}
          shake={shake}
          onToggle={toggleTimer}
          onReset={resetTimer}
        />
        <SharedRoomCard
          socketReady={socketReady}
          roomCode={roomCode}
          memberCount={memberCount}
          copied={copied}
          showJoin={showJoin}
          joinInput={joinInput}
          onCreateRoom={createRoom}
          onLeaveRoom={leaveRoom}
          onCopyCode={copyRoomCode}
          onShowJoin={showJoinForm}
          onJoinInputChange={setJoinInput}
          onJoinRoom={joinRoom}
        />
        <p className="mt-3.5 text-center text-sm text-muted opacity-70">
          💡 abra em outra aba e use o mesmo código para sincronizar!
        </p>
      </div>
    </main>
  );
}

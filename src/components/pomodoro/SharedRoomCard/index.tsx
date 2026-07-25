import { DoodleButton } from "@/components/ui/DoodleButton";
import { DoodleCard } from "@/components/ui/DoodleCard";

type SharedRoomCardProps = {
  socketReady: boolean;
  roomCode: string | null;
  memberCount: number;
  copied: boolean;
  showJoin: boolean;
  joinInput: string;
  onCreateRoom: () => void;
  onLeaveRoom: () => void;
  onCopyCode: () => void;
  onShowJoin: () => void;
  onJoinInputChange: (value: string) => void;
  onJoinRoom: () => void;
};

export function SharedRoomCard({
  socketReady,
  roomCode,
  memberCount,
  copied,
  showJoin,
  joinInput,
  onCreateRoom,
  onLeaveRoom,
  onCopyCode,
  onShowJoin,
  onJoinInputChange,
  onJoinRoom,
}: SharedRoomCardProps) {
  const hasMultipleMembers = memberCount > 1;

  return (
    <DoodleCard>
      <h2 className="mb-3.5 flex items-center gap-2 text-2xl font-bold text-ink">
        👥 Sala Compartilhada
      </h2>

      {!socketReady && (
        <p className="mb-3 text-[15px] text-muted">
          conectando ao servidor websocket...
        </p>
      )}

      {roomCode ? (
        <div>
          <div className="mb-3 flex items-center gap-[9px]">
            <span
              aria-hidden="true"
              className={[
                "inline-block size-[11px] shrink-0 rounded-full",
                hasMultipleMembers
                  ? "bg-break shadow-[0_0_8px_#4caf7d]"
                  : "bg-sun shadow-[0_0_8px_#f5c842]",
              ].join(" ")}
            />
            <span className="text-lg text-copy">
              {hasMultipleMembers
                ? `${memberCount} pessoas conectadas! 🎉`
                : "aguardando amigo..."}
            </span>
          </div>

          <div className="mb-2.5 flex items-center gap-2.5 rounded-xl border-2 border-dashed border-ink bg-paper px-3.5 py-3">
            <span className="shrink-0 text-[13px] text-muted">código:</span>
            <span className="flex-1 text-center text-3xl font-bold tracking-[5px] text-ink">
              {roomCode}
            </span>
            <button
              type="button"
              onClick={onCopyCode}
              className={[
                "shrink-0 cursor-pointer whitespace-nowrap rounded-lg border-2 border-ink",
                "px-3 py-1.5 font-handwriting text-[15px] font-semibold",
                "shadow-[2px_2px_0_#2d1b08] transition-colors duration-200",
                copied ? "bg-break text-white" : "bg-sun text-ink",
              ].join(" ")}
            >
              {copied ? "✓ copiado!" : "📋 copiar"}
            </button>
          </div>

          <button
            type="button"
            onClick={onLeaveRoom}
            className="cursor-pointer bg-transparent p-0 font-handwriting text-[15px] text-muted underline"
          >
            sair da sala
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          <DoodleButton
            variant="yellow"
            disabled={!socketReady}
            onClick={onCreateRoom}
            className="w-full text-xl"
          >
            ✨ Gerar código de sala
          </DoodleButton>

          {showJoin ? (
            <div className="flex gap-2">
              <input
                aria-label="Código da sala"
                value={joinInput}
                onChange={(event) =>
                  onJoinInputChange(event.target.value.toUpperCase())
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter" && joinInput.length >= 4) {
                    onJoinRoom();
                  }
                }}
                placeholder="ABC123"
                maxLength={6}
                autoFocus
                className="min-w-0 flex-1 rounded-[10px] border-[2.5px] border-ink bg-paper px-3.5 py-[11px] font-handwriting text-2xl font-bold tracking-[4px] text-ink outline-none"
              />
              <DoodleButton
                variant="green"
                disabled={!socketReady || joinInput.length < 4}
                onClick={onJoinRoom}
                aria-label="Entrar na sala"
              >
                ✓
              </DoodleButton>
            </div>
          ) : (
            <DoodleButton
              disabled={!socketReady}
              onClick={onShowJoin}
              className="w-full text-xl"
            >
              🔑 Entrar na sala de um amigo
            </DoodleButton>
          )}
        </div>
      )}
    </DoodleCard>
  );
}

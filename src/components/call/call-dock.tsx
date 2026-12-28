"use client";

import {
  Microphone,
  MicrophoneSlash,
  PhoneCall,
  PhoneDisconnect,
  SpeakerHigh,
  SpeakerSlash,
} from "@phosphor-icons/react/dist/ssr";
import { useCall } from "@/components/call/call-provider";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { presenceTextColor } from "@/domain/colors";
import { initialsForName } from "@/domain/presence";

/** Floating call panel shown while joining, connected or reconnecting. */
export function CallDock() {
  const {
    status,
    participants,
    localMuted,
    localDeafened,
    audioBlocked,
    inputDevices,
    activeInputDeviceId,
    announcement,
    canEndCall,
    endedMessage,
    endedCanRejoin,
    requestJoin,
    leave,
    toggleMute,
    toggleDeafen,
    enableAudio,
    selectInputDevice,
    dismissEnded,
  } = useCall();

  if (status === "idle") return null;

  if (status === "ended") {
    const message = endedMessage ?? "The call ended";
    return (
      <section
        aria-label="Voice call"
        className="fixed inset-x-3 bottom-3 z-40 rounded-2xl border border-border bg-background p-3 shadow-lg sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-80"
      >
        <div className="flex items-start gap-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <PhoneDisconnect className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm font-medium">Call ended</h2>
            <p className="text-xs text-muted-foreground">{message}</p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1.5">
          {endedCanRejoin && (
            <Button
              size="sm"
              onClick={() => requestJoin(0)}
              className="h-8 min-w-0 flex-1 px-2"
            >
              <PhoneCall className="size-4" />
              <span className="truncate">Start call</span>
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={dismissEnded}
            className="h-8 min-w-0 flex-1 px-2"
          >
            Close
          </Button>
        </div>
        <span role="status" aria-live="polite" className="sr-only">
          {message}
        </span>
      </section>
    );
  }

  const joining = status === "joining";
  const countLabel = `${participants.length} ${
    participants.length === 1 ? "person" : "people"
  } in call`;

  return (
    <section
      aria-label="Voice call"
      className="fixed inset-x-3 bottom-3 z-40 rounded-2xl border border-border bg-background p-3 shadow-lg sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-80"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <PhoneCall className="size-4" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-medium">Voice call</h2>
            {joining ? (
              <Skeleton className="mt-1 h-3 w-24 rounded-md" />
            ) : (
              <p className="truncate text-xs text-muted-foreground">
                {status === "reconnecting" ? "Reconnecting" : countLabel}
              </p>
            )}
          </div>
        </div>
        {status === "reconnecting" && (
          <span
            aria-hidden="true"
            className="size-2 shrink-0 rounded-full bg-warning"
          />
        )}
      </div>

      <div className="mt-3">
        {joining ? (
          <div className="flex flex-col gap-1.5" aria-hidden="true">
            {[0, 1].map((index) => (
              <div key={index} className="flex items-center gap-2 px-1.5 py-1">
                <Skeleton className="size-7 rounded-full" />
                <Skeleton className="h-4 flex-1 rounded-lg" />
              </div>
            ))}
          </div>
        ) : (
          <ul className="flex max-h-48 flex-col gap-1 overflow-y-auto px-0.5 py-0.5">
            {participants.map((participant) => (
              <li
                key={participant.userId}
                className="flex items-center gap-2.5 rounded-xl px-1.5 py-1 transition-colors"
                style={{
                  backgroundColor: participant.isSpeaking
                    ? `color-mix(in oklch, ${participant.color} 10%, transparent)`
                    : undefined,
                }}
              >
                <span className="relative inline-flex shrink-0 items-center justify-center rounded-full">
                  {participant.isSpeaking && (
                    <span
                      aria-hidden="true"
                      className="call-speaking-ring pointer-events-none absolute inset-0 rounded-full border-2"
                      style={{ borderColor: participant.color }}
                    />
                  )}
                  <span
                    className="relative inline-flex rounded-full transition-shadow duration-150"
                    style={{
                      boxShadow: participant.isSpeaking
                        ? `0 0 0 2px ${participant.color}`
                        : undefined,
                    }}
                  >
                    <Avatar size="sm" className="size-7" aria-hidden="true">
                      <AvatarFallback
                        className="text-[10px]"
                        style={{
                          backgroundColor: participant.color,
                          color: presenceTextColor(participant.color),
                        }}
                      >
                        {initialsForName(participant.name)}
                      </AvatarFallback>
                    </Avatar>
                  </span>
                </span>
                <span className="min-w-0 flex-1 truncate text-sm">
                  {participant.name}
                  {participant.isLocal && (
                    <span className="text-muted-foreground"> (you)</span>
                  )}
                </span>
                {participant.isSpeaking && !participant.isMuted && (
                  <span
                    aria-hidden="true"
                    className="flex h-3.5 shrink-0 items-center gap-0.5 pr-0.5"
                  >
                    {[0, 150, 300].map((delayMs) => (
                      <span
                        key={delayMs}
                        className="call-eq-bar h-3 w-[2.5px] rounded-full"
                        style={{
                          backgroundColor: participant.color,
                          animationDelay: `${delayMs}ms`,
                        }}
                      />
                    ))}
                  </span>
                )}
                {participant.isMuted && (
                  <>
                    <MicrophoneSlash
                      aria-hidden="true"
                      className="size-3.5 shrink-0 text-muted-foreground"
                    />
                    <span className="sr-only">Muted</span>
                  </>
                )}
                {participant.isSpeaking && (
                  <span className="sr-only">Speaking</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {audioBlocked && !joining && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => void enableAudio()}
          className="mt-3 h-8 w-full"
        >
          <SpeakerHigh className="size-4" />
          Enable audio
        </Button>
      )}

      <div className="mt-3 flex items-center gap-1.5">
        <Button
          variant={localMuted ? "secondary" : "outline"}
          size="sm"
          aria-pressed={localMuted}
          disabled={joining}
          onClick={() => void toggleMute()}
          className="h-8 min-w-0 flex-1 px-2"
        >
          {localMuted ? (
            <MicrophoneSlash className="size-4" />
          ) : (
            <Microphone className="size-4" />
          )}
          <span className="truncate">{localMuted ? "Unmute" : "Mute"}</span>
        </Button>
        <Button
          variant={localDeafened ? "secondary" : "outline"}
          size="sm"
          aria-pressed={localDeafened}
          disabled={joining}
          onClick={toggleDeafen}
          className="h-8 min-w-0 flex-1 px-2"
        >
          {localDeafened ? (
            <SpeakerSlash className="size-4" />
          ) : (
            <SpeakerHigh className="size-4" />
          )}
          <span className="truncate">
            {localDeafened ? "Undeafen" : "Deafen"}
          </span>
        </Button>
        <Button
          variant="destructive"
          size="sm"
          aria-label={canEndCall ? "End call for everyone" : "Leave call"}
          onClick={() => void leave()}
          className="h-8 min-w-0 flex-1 px-2"
        >
          <PhoneDisconnect className="size-4" />
          <span className="truncate">{canEndCall ? "End call" : "Leave"}</span>
        </Button>
      </div>

      {status === "connected" && inputDevices.length > 1 && (
        <div className="mt-3 flex items-center gap-2">
          <label
            htmlFor="call-mic-device"
            className="shrink-0 text-xs text-muted-foreground"
          >
            Microphone
          </label>
          <Select
            value={activeInputDeviceId}
            onValueChange={(value) => {
              if (typeof value === "string") void selectInputDevice(value);
            }}
          >
            <SelectTrigger
              id="call-mic-device"
              size="sm"
              aria-label="Microphone"
              className="h-8 min-w-0 flex-1 rounded-xl text-xs"
            >
              <SelectValue placeholder="Default microphone" />
            </SelectTrigger>
            <SelectContent>
              {inputDevices.map((device, index) => (
                <SelectItem key={device.deviceId} value={device.deviceId}>
                  {device.label || `Microphone ${index + 1}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </section>
  );
}

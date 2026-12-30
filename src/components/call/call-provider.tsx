"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ConnectionState,
  DisconnectReason,
  getLogger,
  LogLevel,
  RemoteAudioTrack,
  Room,
  RoomEvent,
  Track,
  type Participant,
} from "livekit-client";
import { toast } from "sonner";
import { playCallEndTone, playCallStartTone } from "@/client/call-tones";
import { useTRPC, useTRPCClient } from "@/client/trpc";
import { ConfirmCallDialog } from "@/components/call/confirm-call-dialog";
import { useWorkspacePresence } from "@/components/presence/workspace-presence";
import { pickUserColor, type PresenceColor } from "@/domain/colors";
import { can } from "@/domain/permissions";

export type CallStatus =
  "idle" | "joining" | "connected" | "reconnecting" | "ended";

export interface CallParticipant {
  userId: string;
  name: string;
  color: PresenceColor;
  isLocal: boolean;
  isSpeaking: boolean;
  isMuted: boolean;
}

export interface CallContextValue {
  status: CallStatus;
  participants: CallParticipant[];
  localMuted: boolean;
  localDeafened: boolean;
  audioBlocked: boolean;
  inputDevices: MediaDeviceInfo[];
  activeInputDeviceId: string | null;
  announcement: string;
  canEndCall: boolean;
  endedMessage: string | null;
  endedCanRejoin: boolean;
  requestJoin: (otherCount?: number) => void;
  join: () => Promise<void>;
  leave: () => Promise<void>;
  toggleMute: () => Promise<void>;
  toggleDeafen: () => void;
  enableAudio: () => Promise<void>;
  selectInputDevice: (deviceId: string) => Promise<void>;
  dismissEnded: () => void;
}

const CallContext = createContext<CallContextValue | null>(null);

export function useCall(): CallContextValue {
  const value = useContext(CallContext);
  if (!value) {
    throw new Error("useCall must be used inside CallProvider");
  }
  return value;
}

function micErrorMessage(error: unknown): string {
  if (error instanceof Error && error.name === "NotAllowedError") {
    return "Microphone access was denied. Allow it in your browser and try again";
  }
  return "Couldn't access your microphone. Check your device and try again";
}

function describeDisconnect(reason: DisconnectReason | undefined): {
  message: string;
  canRejoin: boolean;
} {
  if (reason === DisconnectReason.PARTICIPANT_REMOVED) {
    return { message: "You were removed from the call", canRejoin: false };
  }
  if (reason === DisconnectReason.DUPLICATE_IDENTITY) {
    return {
      message: "You joined this call from another tab",
      canRejoin: true,
    };
  }
  if (reason === DisconnectReason.ROOM_DELETED) {
    return { message: "The call ended", canRejoin: true };
  }
  return { message: "Call disconnected", canRejoin: true };
}

// LiveKit's engine logs noisy data-channel teardown errors as console.error
// when a room closes. Route this room's SDK logs to a silent logger.
const LIVEKIT_LOGGER_NAME = "loomu-call";
getLogger(LIVEKIT_LOGGER_NAME).setLevel(LogLevel.silent);

function compareParticipants(a: CallParticipant, b: CallParticipant): number {
  if (a.isLocal !== b.isLocal) return a.isLocal ? -1 : 1;
  const aName = a.name.toLowerCase();
  const bName = b.name.toLowerCase();
  if (aName !== bName) return aName < bName ? -1 : 1;
  if (a.userId === b.userId) return 0;
  return a.userId < b.userId ? -1 : 1;
}

function localMicPublication(room: Room) {
  return room.localParticipant.audioTrackPublications.values().next().value;
}

function isLocalMicMuted(room: Room): boolean {
  const publication = localMicPublication(room);
  return publication ? publication.isMuted : true;
}

function isParticipantMuted(participant: Participant): boolean {
  const publication = participant.audioTrackPublications.values().next().value;
  return publication ? publication.isMuted : true;
}

function buildParticipants(room: Room): CallParticipant[] {
  const local = room.localParticipant;
  return [local, ...room.remoteParticipants.values()]
    .map((participant) => ({
      userId: participant.identity,
      name: participant.name || participant.identity,
      color: pickUserColor(participant.identity),
      isLocal: participant.identity === local.identity,
      isSpeaking: participant.isSpeaking,
      isMuted: isParticipantMuted(participant),
    }))
    .sort(compareParticipants);
}

/**
 * Owns the LiveKit room for the workspace's open voice call. Only editors and
 * owners reach `join`; the server mints the token and enforces the role.
 */
export function CallProvider({
  workspaceId,
  children,
}: {
  workspaceId: string;
  children: ReactNode;
}) {
  const trpc = useTRPC();
  const trpcClient = useTRPCClient();
  const workspaceQuery = useQuery(
    trpc.workspaces.get.queryOptions({ workspaceId })
  );
  const canEndCall = workspaceQuery.data
    ? can(workspaceQuery.data.role, "calls:end")
    : false;
  const { setInCall, accessLost } = useWorkspacePresence();
  const [status, setStatus] = useState<CallStatus>("idle");
  const [participants, setParticipants] = useState<CallParticipant[]>([]);
  const [localMuted, setLocalMuted] = useState(false);
  const [localDeafened, setLocalDeafened] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [inputDevices, setInputDevices] = useState<MediaDeviceInfo[]>([]);
  const [activeInputDeviceId, setActiveInputDeviceId] = useState<string | null>(
    null
  );
  const [announcement, setAnnouncement] = useState("");
  const [endedMessage, setEndedMessage] = useState<string | null>(null);
  const [endedCanRejoin, setEndedCanRejoin] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmOtherCount, setConfirmOtherCount] = useState(0);

  const roomRef = useRef<Room | null>(null);
  const joiningRef = useRef(false);
  const leavingRef = useRef(false);
  const deafenedRef = useRef(false);
  const audioContainerRef = useRef<HTMLDivElement>(null);
  const attachedAudioRef = useRef(
    new Map<string, { track: RemoteAudioTrack; element: HTMLMediaElement }>()
  );

  const refreshParticipants = useCallback((room: Room) => {
    setParticipants(buildParticipants(room));
    setLocalMuted(isLocalMicMuted(room));
  }, []);

  const refreshDevices = useCallback(async (room: Room) => {
    try {
      const devices = await Room.getLocalDevices("audioinput");
      if (roomRef.current !== room) return;
      setInputDevices(devices);
      setActiveInputDeviceId(room.getActiveDevice("audioinput") ?? null);
    } catch (error) {
      console.error("[calls] failed to list audio devices", error);
    }
  }, []);

  const clearAudioElements = useCallback(() => {
    for (const { element } of attachedAudioRef.current.values()) {
      element.remove();
    }
    attachedAudioRef.current.clear();
  }, []);

  const clearCallResources = useCallback(() => {
    clearAudioElements();
    setParticipants([]);
    setLocalMuted(false);
    setLocalDeafened(false);
    deafenedRef.current = false;
    setAudioBlocked(false);
    setInputDevices([]);
    setActiveInputDeviceId(null);
    setAnnouncement("");
    setInCall(false);
  }, [clearAudioElements, setInCall]);

  const resetCallState = useCallback(() => {
    clearCallResources();
    setEndedMessage(null);
    setEndedCanRejoin(false);
    setStatus("idle");
  }, [clearCallResources]);

  const finishCall = useCallback(
    (message: string, canRejoin: boolean) => {
      clearCallResources();
      setEndedMessage(message);
      setEndedCanRejoin(canRejoin);
      setStatus("ended");
    },
    [clearCallResources]
  );

  const teardownRoom = useCallback(
    (room: Room) => {
      room.removeAllListeners();
      if (roomRef.current === room) roomRef.current = null;
      resetCallState();
    },
    [resetCallState]
  );

  const wireRoom = useCallback(
    (room: Room) => {
      room.on(RoomEvent.TrackSubscribed, (track, publication) => {
        if (
          track.kind !== Track.Kind.Audio ||
          !(track instanceof RemoteAudioTrack)
        ) {
          return;
        }
        const element = track.attach();
        element.autoplay = true;
        // LiveKit may route remote audio through Web Audio, where muting the
        // media element has no effect; set the track volume instead.
        track.setVolume(deafenedRef.current ? 0 : 1);
        audioContainerRef.current?.appendChild(element);
        attachedAudioRef.current.set(publication.trackSid, { track, element });
        refreshParticipants(room);
      });

      room.on(RoomEvent.TrackUnsubscribed, (track, publication) => {
        const entry = attachedAudioRef.current.get(publication.trackSid);
        if (!entry) return;
        entry.track.detach(entry.element);
        entry.element.remove();
        attachedAudioRef.current.delete(publication.trackSid);
        refreshParticipants(room);
      });

      room.on(RoomEvent.ParticipantConnected, (participant) => {
        setAnnouncement(
          `${participant.name || participant.identity} joined the call`
        );
        refreshParticipants(room);
      });
      room.on(RoomEvent.ParticipantDisconnected, (participant) => {
        setAnnouncement(
          `${participant.name || participant.identity} left the call`
        );
        refreshParticipants(room);
      });
      room.on(RoomEvent.TrackMuted, () => refreshParticipants(room));
      room.on(RoomEvent.TrackUnmuted, () => refreshParticipants(room));
      room.on(RoomEvent.LocalTrackPublished, () => refreshParticipants(room));
      room.on(RoomEvent.LocalTrackUnpublished, () => refreshParticipants(room));
      room.on(RoomEvent.ActiveSpeakersChanged, () => refreshParticipants(room));
      room.on(RoomEvent.MediaDevicesChanged, () => {
        void refreshDevices(room);
      });

      room.on(RoomEvent.AudioPlaybackStatusChanged, () => {
        setAudioBlocked(!room.canPlaybackAudio);
      });

      room.on(RoomEvent.ConnectionStateChanged, (state) => {
        if (roomRef.current !== room) return;
        if (state === ConnectionState.Connected) {
          setStatus("connected");
          refreshParticipants(room);
        } else if (
          state === ConnectionState.Reconnecting ||
          state === ConnectionState.SignalReconnecting
        ) {
          setStatus("reconnecting");
        }
      });

      room.on(RoomEvent.Disconnected, (reason) => {
        if (roomRef.current !== room) return;
        if (leavingRef.current) return;
        roomRef.current = null;
        const { message, canRejoin } = describeDisconnect(reason);
        finishCall(message, canRejoin);
        if (
          reason === DisconnectReason.ROOM_DELETED ||
          reason === DisconnectReason.PARTICIPANT_REMOVED
        ) {
          playCallEndTone();
        }
      });
    },
    [finishCall, refreshDevices, refreshParticipants]
  );

  const join = useCallback(async () => {
    if (roomRef.current || joiningRef.current) return;
    joiningRef.current = true;
    setEndedMessage(null);
    setEndedCanRejoin(false);
    setStatus("joining");
    let room: Room | null = null;
    try {
      const { token, url } = await trpcClient.calls.token.mutate({
        workspaceId,
      });
      room = new Room({
        adaptiveStream: false,
        dynacast: false,
        loggerName: LIVEKIT_LOGGER_NAME,
      });
      roomRef.current = room;
      wireRoom(room);
      await room.connect(url, token);
      try {
        await room.localParticipant.setMicrophoneEnabled(true);
      } catch (error) {
        console.error("[calls] failed to enable microphone", error);
        teardownRoom(room);
        try {
          await room.disconnect();
        } catch (disconnectError) {
          console.error("[calls] failed to disconnect after mic error", {
            disconnectError,
          });
        }
        toast.error(micErrorMessage(error));
        return;
      }
      await room.startAudio().catch(() => undefined);
      setStatus("connected");
      setAudioBlocked(!room.canPlaybackAudio);
      setAnnouncement("You joined the call");
      setInCall(true);
      playCallStartTone();
      refreshParticipants(room);
      void refreshDevices(room);
    } catch (error) {
      console.error("[calls] failed to join call", { workspaceId, error });
      if (room) {
        teardownRoom(room);
        try {
          await room.disconnect();
        } catch (disconnectError) {
          console.error("[calls] failed to disconnect after join error", {
            disconnectError,
          });
        }
      } else {
        setStatus("idle");
      }
      toast.error("Couldn't join the call. Try again");
    } finally {
      joiningRef.current = false;
    }
  }, [
    trpcClient,
    workspaceId,
    wireRoom,
    teardownRoom,
    refreshParticipants,
    refreshDevices,
    setInCall,
  ]);

  const leave = useCallback(async () => {
    const room = roomRef.current;
    if (!room) {
      setStatus("idle");
      setEndedMessage(null);
      setEndedCanRejoin(false);
      setInCall(false);
      return;
    }
    // Play before awaiting so the click still counts as a user gesture.
    playCallEndTone();
    roomRef.current = null;
    leavingRef.current = true;
    let endedForEveryone = false;
    if (canEndCall) {
      try {
        await trpcClient.calls.end.mutate({ workspaceId });
        endedForEveryone = true;
      } catch (error) {
        console.error("[calls] failed to end call for everyone", {
          workspaceId,
          error,
        });
        toast.error("Couldn't end the call for everyone. You left the call");
      }
    }
    try {
      await room.disconnect();
    } catch (error) {
      console.error("[calls] failed to disconnect from call", error);
    } finally {
      leavingRef.current = false;
    }
    room.removeAllListeners();
    if (endedForEveryone) {
      finishCall("You ended the call for everyone", true);
    } else {
      resetCallState();
    }
  }, [
    canEndCall,
    finishCall,
    resetCallState,
    setInCall,
    trpcClient,
    workspaceId,
  ]);

  const toggleMute = useCallback(async () => {
    const room = roomRef.current;
    if (!room) return;
    try {
      const publication = localMicPublication(room);
      if (!publication) {
        await room.localParticipant.setMicrophoneEnabled(true);
      } else if (publication.isMuted) {
        await publication.unmute();
      } else {
        await publication.mute();
      }
    } catch (error) {
      console.error("[calls] failed to toggle microphone", error);
      toast.error("Couldn't change your microphone. Try again");
    }
    refreshParticipants(room);
  }, [refreshParticipants]);

  const toggleDeafen = useCallback(() => {
    setLocalDeafened((previous) => {
      const next = !previous;
      deafenedRef.current = next;
      return next;
    });
  }, []);

  const enableAudio = useCallback(async () => {
    const room = roomRef.current;
    if (!room) return;
    try {
      await room.startAudio();
      setAudioBlocked(!room.canPlaybackAudio);
    } catch (error) {
      console.error("[calls] failed to start audio playback", error);
      toast.error("Couldn't start audio playback. Try again");
    }
  }, []);

  const selectInputDevice = useCallback(async (deviceId: string) => {
    const room = roomRef.current;
    if (!room) return;
    try {
      const switched = await room.switchActiveDevice("audioinput", deviceId);
      if (switched) {
        setActiveInputDeviceId(deviceId);
      } else {
        toast.error("Couldn't switch microphone. Try again");
      }
    } catch (error) {
      console.error("[calls] failed to switch microphone", error);
      toast.error("Couldn't switch microphone. Try again");
    }
  }, []);

  const dismissEnded = useCallback(() => {
    setStatus("idle");
    setEndedMessage(null);
    setEndedCanRejoin(false);
  }, []);

  useEffect(() => {
    deafenedRef.current = localDeafened;
    for (const { track } of attachedAudioRef.current.values()) {
      track.setVolume(localDeafened ? 0 : 1);
    }
  }, [localDeafened]);

  const requestJoin = useCallback(
    (otherCount = 0) => {
      if (accessLost || roomRef.current || joiningRef.current) return;
      setConfirmOtherCount(otherCount);
      setConfirmOpen(true);
    },
    [accessLost]
  );

  const handleConfirmJoin = useCallback(() => {
    setConfirmOpen(false);
    void join();
  }, [join]);

  useEffect(() => {
    if (accessLost) {
      void leave();
    }
  }, [accessLost, leave]);

  useEffect(() => {
    const attachedAudio = attachedAudioRef.current;
    return () => {
      const room = roomRef.current;
      if (!room) return;
      roomRef.current = null;
      room.removeAllListeners();
      void room.disconnect();
      for (const { element } of attachedAudio.values()) {
        element.remove();
      }
      attachedAudio.clear();
    };
  }, []);

  const value = useMemo<CallContextValue>(
    () => ({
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
      join,
      leave,
      toggleMute,
      toggleDeafen,
      enableAudio,
      selectInputDevice,
      dismissEnded,
    }),
    [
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
      join,
      leave,
      toggleMute,
      toggleDeafen,
      enableAudio,
      selectInputDevice,
      dismissEnded,
    ]
  );

  return (
    <CallContext.Provider value={value}>
      {children}
      <ConfirmCallDialog
        open={confirmOpen && !accessLost}
        onOpenChange={setConfirmOpen}
        otherCount={confirmOtherCount}
        onConfirm={handleConfirmJoin}
      />
      <div ref={audioContainerRef} className="hidden" aria-hidden="true" />
    </CallContext.Provider>
  );
}

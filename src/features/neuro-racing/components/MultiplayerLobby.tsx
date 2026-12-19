"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Globe, Lock, Plus, RefreshCw, Users, Play } from "lucide-react";
import type { TrackId } from "../types";
import { TRACK_CATALOG } from "../data/tracks";

interface RoomSummary {
  code: string;
  name: string;
  trackId: string;
  hostName: string;
  playerCount: number;
  laps: number;
}

interface RoomDetail {
  code: string;
  name: string;
  trackId: string;
  hostName: string;
  laps: number;
  isPrivate: boolean;
  players: { id: string; name: string; bestLapMs: number | null }[];
}

interface MultiplayerLobbyProps {
  onBack: () => void;
  onStartRoomRun: (trackId: TrackId, laps: number, roomCode: string, playerName: string) => void;
}

export function MultiplayerLobby({ onBack, onStartRoomRun }: MultiplayerLobbyProps) {
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [wsConfigured, setWsConfigured] = useState(false);
  const [activeRoom, setActiveRoom] = useState<RoomDetail | null>(null);
  const [playerName, setPlayerName] = useState("Driver");
  const [roomName, setRoomName] = useState("HS Velocity Room");
  const [trackId, setTrackId] = useState<TrackId>("neon-city");
  const [isPrivate, setIsPrivate] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchRooms = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/neuro-racing/rooms");
      const data = await res.json();
      setRooms(Array.isArray(data.rooms) ? data.rooms : []);
      setWsConfigured(Boolean(data.wsConfigured));
    } catch {
      setError("Could not reach room directory.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/neuro-racing/rooms")
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setRooms(Array.isArray(data.rooms) ? data.rooms : []);
        setWsConfigured(Boolean(data.wsConfigured));
      })
      .catch(() => {
        if (!cancelled) setError("Could not reach room directory.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCreate = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/neuro-racing/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          playerName,
          roomName,
          trackId,
          isPrivate,
          laps: 3,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create room.");
      setActiveRoom(data.room);
      void fetchRooms();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create room.");
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (code: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/neuro-racing/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "join",
          code: code.trim().toUpperCase(),
          playerName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Room not found.");
      setActiveRoom(data.room);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not join room.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#05070e]/80">
      <div className="w-full max-w-2xl rounded-2xl border border-white/14 bg-[#0a0e18] p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 rounded-lg border border-white/12 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-white/8"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
            <div>
              <h2 className="text-lg font-bold tracking-wider uppercase text-white">
                Multiplayer Rooms
              </h2>
              <p className="text-[11px] text-slate-400">
                Server-validated lobbies & real lap leaderboards (no fake human bots).
              </p>
            </div>
          </div>
          <span className="rounded border border-white/12 bg-white/5 px-2.5 py-1 text-[10px] font-mono uppercase text-cyan-300">
            {wsConfigured ? "Live WS Sync" : "Async Room API"}
          </span>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-400/35 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}

        {activeRoom ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-400/35 bg-cyan-950/20 p-4">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-300">
                  Room Code: {activeRoom.code}
                </div>
                <div className="text-lg font-bold text-white">{activeRoom.name}</div>
                <div className="text-xs text-slate-300">
                  Track: {activeRoom.trackId} · {activeRoom.laps} Laps ·{" "}
                  {activeRoom.isPrivate ? "Private" : "Public"}
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onStartRoomRun(
                    activeRoom.trackId as TrackId,
                    activeRoom.laps,
                    activeRoom.code,
                    playerName
                  )
                }
                className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2 text-xs font-bold uppercase text-[#060910] hover:bg-cyan-300"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Launch Verified Run
              </button>
            </div>

            <div>
              <h3 className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
                Connected Drivers ({activeRoom.players.length}/8)
              </h3>
              <div className="space-y-1.5">
                {activeRoom.players.map((pl, idx) => (
                  <div
                    key={pl.id}
                    className="flex items-center justify-between rounded-lg border border-white/10 bg-white/4 px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-white">
                      {idx + 1}. {pl.name}
                    </span>
                    <span className="font-mono text-amber-300">
                      {pl.bestLapMs ? `${(pl.bestLapMs / 1000).toFixed(2)}s` : "No lap yet"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveRoom(null)}
              className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/8"
            >
              Leave Room
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* Create Room */}
            <div className="rounded-xl border border-white/10 bg-white/3 p-4 space-y-3">
              <div className="flex items-center gap-2 font-semibold text-white">
                <Plus className="h-4 w-4 text-cyan-400" />
                Create Lobby
              </div>
              <input
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Your driver tag"
                className="w-full rounded-lg border border-white/12 bg-[#0f1420] px-3 py-2 text-white"
              />
              <input
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="Room name"
                className="w-full rounded-lg border border-white/12 bg-[#0f1420] px-3 py-2 text-white"
              />
              <select
                value={trackId}
                onChange={(e) => setTrackId(e.target.value as TrackId)}
                className="w-full rounded-lg border border-white/12 bg-[#0f1420] px-3 py-2 text-white"
              >
                {TRACK_CATALOG.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.lengthLabel})
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                  className="accent-cyan-400"
                />
                {isPrivate ? <Lock className="h-3.5 w-3.5" /> : <Globe className="h-3.5 w-3.5" />}
                Private room (invite code only)
              </label>
              <button
                type="button"
                disabled={loading}
                onClick={handleCreate}
                className="w-full rounded-lg bg-cyan-400 py-2 font-bold uppercase text-[#060910] hover:bg-cyan-300 disabled:opacity-50"
              >
                Create Room
              </button>
            </div>

            {/* Join Public or By Code */}
            <div className="rounded-xl border border-white/10 bg-white/3 p-4 space-y-3 flex flex-col">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-semibold text-white">
                  <Users className="h-4 w-4 text-amber-400" />
                  Join Lobby
                </span>
                <button
                  type="button"
                  onClick={() => void fetchRooms()}
                  className="text-slate-400 hover:text-white"
                  title="Refresh rooms"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="6-char code"
                  maxLength={8}
                  className="flex-1 rounded-lg border border-white/12 bg-[#0f1420] px-3 py-2 font-mono uppercase text-white"
                />
                <button
                  type="button"
                  disabled={!joinCode.trim() || loading}
                  onClick={() => void handleJoin(joinCode)}
                  className="rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-2 font-semibold text-amber-200 hover:bg-amber-500/25 disabled:opacity-40"
                >
                  Join
                </button>
              </div>
              <div className="flex-1 space-y-1.5 overflow-y-auto min-h-[120px]">
                {rooms.length === 0 ? (
                  <p className="py-6 text-center text-slate-500">
                    No active public lobbies yet. Create one to begin!
                  </p>
                ) : (
                  rooms.map((r) => (
                    <button
                      key={r.code}
                      type="button"
                      onClick={() => void handleJoin(r.code)}
                      className="w-full flex items-center justify-between rounded-lg border border-white/10 bg-[#0d121d] px-3 py-2 text-left hover:border-cyan-400/50 transition-colors"
                    >
                      <div>
                        <div className="font-semibold text-white">{r.name}</div>
                        <div className="text-[10px] text-slate-400">
                          {r.trackId} · Host: {r.hostName}
                        </div>
                      </div>
                      <span className="font-mono text-[10px] text-cyan-300">
                        {r.playerCount}/8
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

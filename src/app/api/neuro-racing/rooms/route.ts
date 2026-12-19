import { NextRequest, NextResponse } from "next/server";

interface RacingRoom {
  code: string;
  name: string;
  trackId: string;
  isPrivate: boolean;
  hostName: string;
  players: { id: string; name: string; bestLapMs: number | null; finishedAt?: number }[];
  createdAt: number;
  laps: number;
}

// Server-side authoritative room store (in-memory for Next.js runtime)
const rooms = new Map<string, RacingRoom>();

function sanitizeText(val: unknown, fallback: string, maxLen = 28): string {
  if (typeof val !== "string") return fallback;
  const cleaned = val.trim().slice(0, maxLen).replace(/[<>]/g, "");
  return cleaned || fallback;
}

function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code")?.toUpperCase();
  const now = Date.now();
  // Prune stale rooms older than 2 hours
  for (const [k, r] of rooms.entries()) {
    if (now - r.createdAt > 1000 * 60 * 60 * 2) rooms.delete(k);
  }

  if (code) {
    const found = rooms.get(code);
    if (!found) {
      return NextResponse.json({ error: "Room not found." }, { status: 404 });
    }
    return NextResponse.json({ room: found, wsConfigured: Boolean(process.env.NEXT_PUBLIC_RACING_WS_URL) });
  }

  const publicRooms = Array.from(rooms.values())
    .filter((r) => !r.isPrivate)
    .map((r) => ({
      code: r.code,
      name: r.name,
      trackId: r.trackId,
      hostName: r.hostName,
      playerCount: r.players.length,
      laps: r.laps,
      createdAt: r.createdAt,
    }));

  return NextResponse.json({
    rooms: publicRooms,
    wsConfigured: Boolean(process.env.NEXT_PUBLIC_RACING_WS_URL),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const action = body.action;

    if (action === "create") {
      const code = generateCode();
      const hostName = sanitizeText(body.playerName, "Driver");
      const room: RacingRoom = {
        code,
        name: sanitizeText(body.roomName, `${hostName}'s Lobby`, 36),
        trackId: sanitizeText(body.trackId, "neon-city", 24),
        isPrivate: Boolean(body.isPrivate),
        hostName,
        laps: Math.max(1, Math.min(10, Number(body.laps) || 3)),
        players: [{ id: `p_${Date.now()}`, name: hostName, bestLapMs: null }],
        createdAt: Date.now(),
      };
      rooms.set(code, room);
      return NextResponse.json({ room }, { status: 201 });
    }

    if (action === "join") {
      const code = sanitizeText(body.code, "", 10).toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        return NextResponse.json({ error: "Room code not found." }, { status: 404 });
      }
      const playerName = sanitizeText(body.playerName, "Challenger");
      if (room.players.length >= 8) {
        return NextResponse.json({ error: "Room is full." }, { status: 409 });
      }
      const existing = room.players.find((p) => p.name.toLowerCase() === playerName.toLowerCase());
      if (!existing) {
        room.players.push({ id: `p_${Date.now()}`, name: playerName, bestLapMs: null });
      }
      return NextResponse.json({ room });
    }

    if (action === "submit_result") {
      const code = sanitizeText(body.code, "", 10).toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        return NextResponse.json({ error: "Room not found." }, { status: 404 });
      }
      const playerName = sanitizeText(body.playerName, "Driver");
      const lapMs = Number(body.bestLapMs);
      // Server-side sanity validation against impossible lap times (< 15s)
      if (!Number.isFinite(lapMs) || lapMs < 15000 || lapMs > 600000) {
        return NextResponse.json({ error: "Invalid lap telemetry rejected by server." }, { status: 400 });
      }
      const entry = room.players.find((p) => p.name === playerName);
      if (entry) {
        if (entry.bestLapMs === null || lapMs < entry.bestLapMs) {
          entry.bestLapMs = Math.round(lapMs);
        }
        entry.finishedAt = Date.now();
      } else {
        room.players.push({
          id: `p_${Date.now()}`,
          name: playerName,
          bestLapMs: Math.round(lapMs),
          finishedAt: Date.now(),
        });
      }
      room.players.sort((a, b) => (a.bestLapMs ?? Infinity) - (b.bestLapMs ?? Infinity));
      return NextResponse.json({ room, validated: true });
    }

    return NextResponse.json({ error: "Unsupported room action." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }
}

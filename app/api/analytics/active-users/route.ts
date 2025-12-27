import { NextRequest, NextResponse } from "next/server"
import fs from "fs"
import path from "path"

// Path to store active user sessions/locations
const ACTIVE_USERS_FILE = path.join(process.cwd(), "public", "data", "active-users.jsonl")

// Helper: Load all active user records
function loadActiveUsers() {
  if (!fs.existsSync(ACTIVE_USERS_FILE)) return []
  const lines = fs.readFileSync(ACTIVE_USERS_FILE, "utf8").split("\n").filter(Boolean)
  return lines.map(line => {
    try { return JSON.parse(line) } catch { return null }
  }).filter(Boolean)
}

// Helper: Save all active user records
function saveActiveUsers(users: any[]) {
  const lines = users.map(u => JSON.stringify(u))
  fs.writeFileSync(ACTIVE_USERS_FILE, lines.join("\n"), "utf8")
}

// Active users data structure
interface ActiveUser {
  userId: string
  sessionId: string
  lastSeen: number
  platform: string
  userAgent: string
  ipAddress: string
  lat?: number
  lng?: number
}

// POST: Update or add an active user (from mobile app)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { userId, sessionId, device, platform, lat, lng, timestamp } = body
    if (!userId || !sessionId || typeof lat !== "number" || typeof lng !== "number") {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }
    // Optionally validate device/platform
    const now = timestamp ? new Date(timestamp) : new Date()
    const users = loadActiveUsers()
    // Remove expired sessions (inactive > 10 min)
    const tenMinAgo = Date.now() - 10 * 60 * 1000
    const filtered = users.filter((u: any) => new Date(u.timestamp).getTime() > tenMinAgo && u.userId !== userId)
    // Upsert this user
    filtered.push({ userId, sessionId, device, platform, lat, lng, timestamp: now.toISOString() })
    saveActiveUsers(filtered)
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: "Failed to update active user" }, { status: 500 })
  }
}

// GET: Return summary and full list of active users (for admin map/analytics)
export async function GET() {
  try {
    const users = loadActiveUsers()
    const tenMinAgo = Date.now() - 10 * 60 * 1000
    const active = users.filter(u => new Date(u.timestamp).getTime() > tenMinAgo)

    // Summary stats
    const totalActiveUsers = new Set(active.map(u => u.userId)).size
    const totalActiveSessions = active.length
    const platformBreakdown = active.reduce((acc, u) => {
      acc[u.platform || 'unknown'] = (acc[u.platform || 'unknown'] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    // List for map (include lat/lng)
    const activeUsersList = active.map(u => ({
      userId: u.userId,
      sessionId: u.sessionId,
      platform: u.platform,
      device: u.device,
      lat: u.lat,
      lng: u.lng,
      lastSeen: new Date(u.timestamp).getTime(),
      lastSeenFormatted: u.timestamp,
    }))

    return NextResponse.json({
      success: true,
      data: {
        totalActiveUsers,
        totalActiveSessions,
        platformBreakdown,
        lastUpdated: new Date().toISOString(),
        activeUsersList,
      }
    })
  } catch (error) {
    return NextResponse.json({ error: "Failed to load active users" }, { status: 500 })
  }
}

// This API is designed for both mobile app (POST) and admin panel (GET).
// It can be extended to use a real DB or add more analytics fields as needed.
import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

// ---------- Types ----------

type StoreRow = {
  id: number
  created_at: string | null
  brand: string | null
  logo: string | null
  active: boolean
}

type ActiveFilter = "true" | "false" | "all"

// ---------- Config ----------

const PAGE_SIZE = 1000
const CACHE_TTL_MS = 5 * 60_000
const CDN_CACHE = "public, s-maxage=300, stale-while-revalidate=600"
const COLUMNS = "id, created_at, brand, logo, active"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY")
}

const supabase = createClient(supabaseUrl, supabaseKey)

const responseCache = new Map<string, { at: number; body: any }>()

// ---------- Helpers ----------

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&")
}

function parseActive(value: string | null): ActiveFilter {
  const v = (value || "").trim().toLowerCase()
  if (v === "false" || v === "0") return "false"
  if (v === "all") return "all"
  return "true" // default: only active stores
}

function formatStore(row: StoreRow) {
  return {
    id: row.id,
    brand: row.brand || "",
    slug: (row.brand || "").trim().toLowerCase(), // matches shop_name usage in other APIs
    logo: row.logo,
    active: row.active,
    created_at: row.created_at,
  }
}

// ---------- Data loading ----------

async function loadStores(opts: {
  id: number | null
  brand: string
  q: string
  active: ActiveFilter
}): Promise<StoreRow[]> {
  const rows: StoreRow[] = []
  let offset = 0

  while (true) {
    let query = supabase
      .from("stores")
      .select(COLUMNS)
      .order("brand", { ascending: true, nullsFirst: false })
      .order("id", { ascending: true }) // stable pagination
      .range(offset, offset + PAGE_SIZE - 1)

    if (opts.id !== null) query = query.eq("id", opts.id)
    if (opts.active !== "all") query = query.eq("active", opts.active === "true")

    // Exact brand (case-insensitive) takes priority over contains-search
    if (opts.brand) query = query.ilike("brand", escapeLike(opts.brand))
    else if (opts.q) query = query.ilike("brand", `%${escapeLike(opts.q)}%`)

    const { data, error } = await query
    if (error) throw error
    if (!data || data.length === 0) break

    rows.push(...(data as StoreRow[]))
    if (data.length < PAGE_SIZE) break
    offset += PAGE_SIZE
  }

  return rows
}

// ---------- Route ----------

export async function GET(request: NextRequest) {
  const t0 = Date.now()
  const { searchParams } = new URL(request.url)

  const idParam = (searchParams.get("id") || "").trim()
  const brandParam = (searchParams.get("brand") || "").trim()
  const qParam = (searchParams.get("q") || "").trim()
  const active = parseActive(searchParams.get("active"))
  const forceRefresh = searchParams.get("refresh") === "1"

  let id: number | null = null
  if (idParam) {
    const n = Number(idParam)
    if (!Number.isInteger(n) || n <= 0) {
      return NextResponse.json(
        { success: false, error: "The 'id' parameter must be a positive integer" },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      )
    }
    id = n
  }

  const cacheKey = [id ?? "", brandParam.toLowerCase(), qParam.toLowerCase(), active].join("|")
  const cached = responseCache.get(cacheKey)

  if (!forceRefresh && cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return NextResponse.json(
      { ...cached.body, cacheHit: true },
      { headers: { "Cache-Control": CDN_CACHE } }
    )
  }

  try {
    const rows = await loadStores({ id, brand: brandParam, q: qParam, active })
    const stores = rows.map(formatStore)

    const body: Record<string, any> = {
      success: true,
      count: stores.length,
      filters: {
        id,
        brand: brandParam || null,
        q: qParam || null,
        active,
      },
      stores,
      cacheHit: false,
    }

    console.log(
      `[STORES_API] active=${active} id=${id ?? "*"} brand=${brandParam || "*"} q=${qParam || "*"} ` +
        `-> ${stores.length} stores in ${Date.now() - t0}ms`
    )

    // Lookup by id that finds nothing -> 404, never cached
    if (id !== null && stores.length === 0) {
      return NextResponse.json(
        { ...body, success: false, error: "Store not found" },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      )
    }

    // Never cache empty results (memory or CDN)
    if (stores.length === 0) {
      return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } })
    }

    responseCache.set(cacheKey, { at: Date.now(), body })
    return NextResponse.json(body, { headers: { "Cache-Control": CDN_CACHE } })
  } catch (error: any) {
    console.error("[STORES_API] failed:", error?.message || error)
    return NextResponse.json(
      { success: false, error: "Failed to load stores" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    )
  }
}
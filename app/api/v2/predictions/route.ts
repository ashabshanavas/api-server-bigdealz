import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

// ---------- Types ----------

type RawBBox = { xmin: number; xmax: number; ymin: number; ymax: number }

type RawPredictionObject = {
  bbox?: Partial<RawBBox> | null
  class_id?: number | string
  class_name?: string
  confidence?: number
  item_path?: string
  image_path?: string
}

type PredictionPageRow = {
  id: string
  shop_name: string | null
  offer_name: string | null
  flyer_image_file: string | null
  flyer_storage_path: string | null
  flyer_public_url: string | null
  created_at: string | null
  objects: unknown // may be array, JSON string, or double-encoded string
}

type Stats = {
  rawObjects: number
  droppedNoBBox: number
  droppedNoPath: number
  withProduct: number
  withoutProduct: number
}

// ---------- Config ----------

const PAGE_SIZE = 1000
const CACHE_TTL_MS = 5 * 60_000
const CDN_CACHE = "public, s-maxage=300, stale-while-revalidate=600"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY")
}

const supabase = createClient(supabaseUrl, supabaseKey)

const responseCache = new Map<string, { at: number; body: any }>()

// ---------- Generic helpers ----------

function normalize(value: string | null | undefined): string {
  return (value || "")
    .replace(/\\/g, "/")
    .replace(/^\/+|\/+$/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&")
}

function pageNumber(file: string): number {
  const m = file.match(/_page_(\d+)\./i)
  return m ? Number(m[1]) : 0
}

function toNum(v: unknown): number | null {
  const n = typeof v === "string" ? Number(v) : (v as number)
  return typeof n === "number" && Number.isFinite(n) ? n : null
}

// ---------- Objects parsing (handles array / string / double-encoded) ----------

function parseObjects(value: unknown, depth = 0): RawPredictionObject[] {
  if (depth > 3 || value == null) return []
  if (Array.isArray(value)) return value as RawPredictionObject[]

  if (typeof value === "string") {
    const s = value.trim()
    if (!s) return []
    try {
      return parseObjects(JSON.parse(s), depth + 1)
    } catch {
      return []
    }
  }

  // Sometimes wrapped: { objects: [...] }
  if (typeof value === "object") {
    const inner = (value as any).objects
    if (inner !== undefined) return parseObjects(inner, depth + 1)
  }

  return []
}

function cleanBBox(b: RawPredictionObject["bbox"]): RawBBox | null {
  if (!b || typeof b !== "object") return null
  const xmin = toNum((b as any).xmin)
  const xmax = toNum((b as any).xmax)
  const ymin = toNum((b as any).ymin)
  const ymax = toNum((b as any).ymax)
  if (xmin === null || xmax === null || ymin === null || ymax === null) return null
  if (xmax <= xmin || ymax <= ymin) return null
  return { xmin, xmax, ymin, ymax }
}

// ---------- Path handling ----------

function normalizeImagePath(rawPath: string | null | undefined): string {
  if (!rawPath) return ""

  let p = String(rawPath)
    .normalize("NFC")
    .replace(/\\/g, "/")
    .replace(/[\uFEFF\u200B\u200C\u200D\u00A0]/g, "")
    .replace(/[\r\n\t\v\f]/g, "")
    .replace(/^https?:\/\/[^/]+/i, "")
    .replace(/^\/?storage\/v1\/object\/public\/[^/]+\//i, "")
    .replace(/\/+/g, "/")
    .replace(/^\/+|\/+$/g, "")
    .trim()

  p = p
    .split("/")
    .map((s) => s.trim())
    .join("/")

  return p.toLowerCase()
}

// Turns "C:\Users\...\public\images\shop\offer\cropped_items\x.webp"
// (or a URL, or a relative path) into "shop/offer/cropped_items/x.webp"
function resolveItemPath(
  raw: string | null | undefined,
  shopNorm: string
): string | null {
  if (!raw) return null

  let p = String(raw).replace(/\\/g, "/")
  const lower = p.toLowerCase()

  const markers = ["/public/images/", "/images/"]
  let cut = -1
  for (const m of markers) {
    const i = lower.indexOf(m)
    if (i !== -1) {
      cut = i + m.length
      break
    }
  }

  if (cut !== -1) {
    p = p.substring(cut)
  } else if (shopNorm) {
    // Fallback: start from the shop folder wherever it appears
    const i = lower.indexOf(`/${shopNorm}/`)
    if (i !== -1) p = p.substring(i + 1)
  }

  return normalizeImagePath(p) || null
}

// Matching keys: forgiving on extension, "cropped_items/", "images/" prefix
function fullKey(path: string): string {
  return path
    .replace(/^images\//, "")
    .replace(/\/cropped_items\//g, "/")
    .replace(/\.[a-z0-9]{2,5}$/i, "")
}

function baseKey(path: string): string {
  const last = path.split("/").pop() || ""
  return last.replace(/\.[a-z0-9]{2,5}$/i, "")
}

type ProductIndex = { full: Set<string>; base: Set<string>; size: number }

// ---------- Data loading ----------

async function loadPredictionRows(
  shop: string,
  offer: string,
  file: string,
  caseInsensitive: boolean
): Promise<PredictionPageRow[]> {
  const rows: PredictionPageRow[] = []
  let offset = 0

  while (true) {
    let query = supabase
      .from("flyer_page_predictions")
      .select(
        "id, shop_name, offer_name, flyer_image_file, flyer_storage_path, flyer_public_url, created_at, objects"
      )
      .order("id", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1)

    query = caseInsensitive
      ? query.ilike("shop_name", escapeLike(shop))
      : query.eq("shop_name", shop)

    if (offer) {
      query = caseInsensitive
        ? query.ilike("offer_name", `${escapeLike(offer)}%`)
        : query.like("offer_name", `${escapeLike(offer)}%`)
    }
    if (file) {
      query = caseInsensitive
        ? query.ilike("flyer_image_file", escapeLike(file))
        : query.eq("flyer_image_file", file)
    }

    const { data, error } = await query
    if (error) throw error
    if (!data || data.length === 0) break

    rows.push(...(data as PredictionPageRow[]))
    if (data.length < PAGE_SIZE) break
    offset += PAGE_SIZE
  }

  return rows
}

// Named products for this shop/offer. Uses a CONTAINS match (not prefix) so
// stored prefixes like "images/", "/" or a full path don't break matching.
async function loadProductIndex(shop: string, offer: string): Promise<ProductIndex> {
  const full = new Set<string>()
  const base = new Set<string>()
  const scope = offer ? `${shop}/${offer}` : `${shop}/`
  const pattern = `%${escapeLike(scope)}%`
  let offset = 0

  while (true) {
    const { data, error } = await supabase
      .from("products")
      .select("image_path")
      .not("product_name", "is", null)
      .neq("product_name", "")
      .ilike("image_path", pattern)
      .order("image_path", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1)

    if (error) throw error
    if (!data || data.length === 0) break

    for (const r of data) {
      const p = resolveItemPath(r.image_path, normalize(shop))
      if (!p) continue
      full.add(fullKey(p))
      base.add(baseKey(p))
    }

    if (data.length < PAGE_SIZE) break
    offset += PAGE_SIZE
  }

  return { full, base, size: full.size }
}

// ---------- Formatting ----------

function formatRow(
  row: PredictionPageRow,
  products: ProductIndex,
  shopNorm: string,
  hasOffer: boolean,
  onlyMatched: boolean,
  stats: Stats
) {
  const rawObjects = parseObjects(row.objects)
  const objects: any[] = []

  for (const obj of rawObjects) {
    stats.rawObjects++

    const bbox = cleanBBox(obj?.bbox)
    if (!bbox) {
      stats.droppedNoBBox++
      continue
    }

    const path = resolveItemPath(obj?.item_path || obj?.image_path, shopNorm)
    if (!path) {
      stats.droppedNoPath++
      continue
    }

    const hasProduct =
      products.full.has(fullKey(path)) || (hasOffer && products.base.has(baseKey(path)))

    if (hasProduct) stats.withProduct++
    else stats.withoutProduct++

    if (!hasProduct && onlyMatched) continue

    objects.push({
      ...obj,
      bbox,
      item_path: path,
      image_path: path,
      has_product: hasProduct,
    })
  }

  return {
    id: row.id,
    file: row.flyer_image_file || "",
    path: row.flyer_storage_path,
    public_url: row.flyer_public_url,
    shop_name: (row.shop_name || "").toLowerCase(),
    offer_name: row.offer_name || "",
    objects,
  }
}

// One row per page: most PARSED objects wins, then the newest
function dedupeByFile(rows: PredictionPageRow[]): PredictionPageRow[] {
  const best = new Map<string, { row: PredictionPageRow; count: number }>()

  for (const row of rows) {
    const key = `${normalize(row.offer_name)}|${normalize(row.flyer_image_file)}`
    const count = parseObjects(row.objects).length
    const cur = best.get(key)

    if (
      !cur ||
      count > cur.count ||
      (count === cur.count && (row.created_at || "") > (cur.row.created_at || ""))
    ) {
      best.set(key, { row, count })
    }
  }

  return [...best.values()].map((v) => v.row)
}

// ---------- Route ----------

export async function GET(request: NextRequest) {
  const t0 = Date.now()
  const { searchParams } = new URL(request.url)

  const shopParam = (searchParams.get("shop") || "").trim()
  const offerParam = (searchParams.get("offer") || "").trim()
  const fileParam = (searchParams.get("file") || "").trim()
  const forceRefresh = searchParams.get("refresh") === "1"
  const onlyMatched = searchParams.get("only_matched") === "1" // opt-in filtering
  const debug = searchParams.get("debug") === "1"

  if (!shopParam) {
    return NextResponse.json(
      { success: false, error: "The 'shop' parameter is required" },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    )
  }

  const cacheKey = [shopParam, offerParam, fileParam, onlyMatched, debug].join("|")
  const cached = responseCache.get(cacheKey)

  if (!forceRefresh && cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return NextResponse.json(
      { ...cached.body, cacheHit: true },
      { headers: { "Cache-Control": CDN_CACHE } }
    )
  }

  try {
    const shopNorm = normalize(shopParam)

    // Fast path (indexed, case-sensitive); fallback to ilike if nothing found
    let caseInsensitive = false
    let rawRows = await loadPredictionRows(shopParam, offerParam, fileParam, false)
    if (rawRows.length === 0) {
      caseInsensitive = true
      rawRows = await loadPredictionRows(shopParam, offerParam, fileParam, true)
    }

    // Products are only needed to flag has_product; a failure must never
    // hide the predictions themselves.
    let products: ProductIndex = { full: new Set(), base: new Set(), size: 0 }
    let productsError: string | null = null
    try {
      products = await loadProductIndex(shopParam, offerParam)
    } catch (e: any) {
      productsError = e?.message || String(e)
      console.error("[PRED_API] products load failed:", productsError)
    }

    const stats: Stats = {
      rawObjects: 0,
      droppedNoBBox: 0,
      droppedNoPath: 0,
      withProduct: 0,
      withoutProduct: 0,
    }

    const predictions = dedupeByFile(rawRows)
      .map((r) => formatRow(r, products, shopNorm, !!offerParam, onlyMatched, stats))
      .sort((a, b) => pageNumber(a.file) - pageNumber(b.file))

    const totalObjects = predictions.reduce((n, p) => n + p.objects.length, 0)

    const body: Record<string, any> = {
      success: true,
      shop: shopParam,
      offer: offerParam || null,
      file: fileParam || null,
      count: predictions.length,
      totalObjects,
      rawRowCount: rawRows.length,
      validProductPaths: products.size,
      predictions,
      cacheHit: false,
      source: caseInsensitive ? "supabase-ilike" : "supabase-indexed",
    }

    if (debug) {
      body.debug = {
        ...stats,
        productsError,
        sampleProductKeys: [...products.full].slice(0, 5),
        sampleObjectKeys: predictions
          .flatMap((p) => p.objects)
          .slice(0, 5)
          .map((o) => fullKey(o.item_path)),
      }
    }

    console.log(
      `[PRED_API] ${shopParam}/${offerParam || "*"} -> ${predictions.length} pages, ` +
        `${totalObjects} objects (raw ${stats.rawObjects}, noBBox ${stats.droppedNoBBox}, ` +
        `noPath ${stats.droppedNoPath}, matched ${stats.withProduct}, products ${products.size}) ` +
        `${body.source} in ${Date.now() - t0}ms`
    )

    // Never cache empty / object-less results (memory or CDN)
    if (predictions.length === 0 || totalObjects === 0) {
      return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } })
    }

    responseCache.set(cacheKey, { at: Date.now(), body })
    return NextResponse.json(body, { headers: { "Cache-Control": CDN_CACHE } })
  } catch (error: any) {
    console.error("[PRED_API] failed:", error?.message || error)
    return NextResponse.json(
      { success: false, error: "Failed to load predictions" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    )
  }
}
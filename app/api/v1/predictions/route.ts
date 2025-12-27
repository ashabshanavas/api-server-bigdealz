import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

// Global cache with TTL (10 minutes)
let predictionsCache: any[] | null = null
let cacheReady = false
let cacheTimestamp = 0
let isLoading = false
const CACHE_TTL_MS = 600_000 // 10 minutes

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://api.bigdealz.org"
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "ZXlKaGJHY2lPaUpJVXpJMU5pSXNJblI1Y0NJNklrcFhWQ0o5LmV5QWdDaUFnSUNBaWNtOXNaU0k2SUNKelpYSjJhV05sWDNKdmJHVWlMQW9nSUNBZ0ltbHpjeUk2SUNKemRYQmhZbUZ6WlMxa1pXMXZJaXdLSUNBZ0lDSnBZWFFpT2lBeE5qUXhOelk1TWpBd0xBb2dJQ0FnSW1WNGNDSTZJREUzT1RrMU16VTJNREFLZlEuRGFZbE5Fb1VyckVuMklnN3RxaWJTLVBISzV2Z3VzYmNibzdYMzZYVnQ0UQ==" // service_role or service key
const supabase = createClient(supabaseUrl, supabaseKey)

function normalize(str: string) {
  return (str || "")
    .replace(/\\/g, "/")
    .replace(/^\/+|\/+$/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()
}

function extractOfferName(p: string): string {
  const parts = p.split(/[\\\/]/)
  if (parts.length < 2) return ""
  for (let i = 0; i < parts.length; i++) {
    if (parts[i].includes("_202")) {
      return parts[i]
    }
  }
  return ""
}

function matchesOffer(pathOffer: string, searchOffer: string): boolean {
  pathOffer = normalize(pathOffer)
  searchOffer = normalize(searchOffer)

  if (pathOffer === searchOffer) return true
  if (pathOffer.startsWith(searchOffer)) return true

  const offerWithoutDate = pathOffer.split("_202")[0]
  return offerWithoutDate === searchOffer
}

// Load ALL predictions from Supabase (with pagination, clears previous cache)
async function loadPredictionsFromSupabase() {
  // If already loading, wait for it to complete
  if (isLoading) {
    while (isLoading) {
      await new Promise(resolve => setTimeout(resolve, 50))
    }
    return
  }

  isLoading = true
  
  // Clear previous cache
  predictionsCache = null
  cacheReady = false
  
  const allRows: any[] = []
  const pageSize = 1000
  let offset = 0
  let totalLoaded = 0

  try {
    while (true) {
      const { data, error } = await supabase
        .from("flyer_page_predictions")
        .select(
          "id, shop_name, offer_name, flyer_image_file, flyer_storage_path, flyer_public_url, objects"
        )
        .range(offset, offset + pageSize - 1)
        .order("id", { ascending: true })

      if (error) {
        throw error
      }

      if (!data || data.length === 0) {
        break // No more data
      }

      allRows.push(...data)
      totalLoaded += data.length
      offset += pageSize

      // If we got fewer than pageSize, we've reached the end
      if (data.length < pageSize) {
        break
      }
    }

    // Process all rows and overwrite cache
    predictionsCache = allRows.map((row) => {
      const shop_name = (row.shop_name || "").toLowerCase()
      const offer_name = row.offer_name || ""
      const file = row.flyer_image_file || ""

      return {
        file,
        path: row.flyer_storage_path,
        public_url: row.flyer_public_url,
        objects: row.objects || [],
        shop_name,
        offer_name,
        id: row.id,
        _shop_norm: normalize(shop_name),
        _offer_norm: normalize(offer_name),
        _file_norm: normalize(file),
      }
    })

    cacheReady = true
    cacheTimestamp = Date.now()
    console.log(`✅ Loaded ${predictionsCache.length} predictions from Supabase (cache refreshed)`)
  } catch (error: any) {
    console.error("Failed to load predictions from Supabase:", error.message)
    predictionsCache = []
    cacheReady = false
    cacheTimestamp = 0
  } finally {
    isLoading = false
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const shopParam = searchParams.get("shop")
  const offerParam = searchParams.get("offer")
  const fileParam = searchParams.get("file")
  const shopParamNorm = shopParam ? shopParam.toLowerCase() : null
  const offerParamNorm = offerParam ? offerParam.toLowerCase() : null

  // Only reload cache if it's stale or doesn't exist
  const now = Date.now()
  const isCacheStale = !cacheReady || !predictionsCache || (now - cacheTimestamp) > CACHE_TTL_MS
  
  if (isCacheStale) {
    await loadPredictionsFromSupabase()
  }

  if (!cacheReady || !predictionsCache) {
    return NextResponse.json(
      { success: false, error: "Predictions not ready" },
      { status: 500 }
    )
  }

  // No filters → return everything (like old API)
  if (!shopParam && !offerParam && !fileParam) {
    return NextResponse.json({
      success: true,
      warning: "No filters provided. Returning all predictions.",
      predictions: predictionsCache,
      cacheHit: true,
      source: "supabase",
    })
  }

  // 1) Try matching from in-memory cache for speed
  const filtered = predictionsCache.filter((pred: any) => {
    // If file is provided, match on file AND (optionally) shop/offer
    if (fileParam) {
      const fileOk = pred._file_norm === normalize(fileParam)
      const shopOk = shopParam
        ? pred._shop_norm === normalize(shopParamNorm || "")
        : true
      const offerOk = offerParam
        ? pred._offer_norm === normalize(offerParamNorm || "")
        : true
      return fileOk && shopOk && offerOk
    }

    let match = true

    if (shopParam) {
      match =
        match &&
        pred._shop_norm === normalize(shopParamNorm || "") // exact shop name match, case/space-insensitive
    }

    if (offerParam) {
      // allow exact match or match ignoring the _202... date suffix
      const searchOffer = normalize(offerParamNorm || "")
      const offerNorm = pred._offer_norm
      const offerNoDate = offerNorm.split("_202")[0]
      match =
        match &&
        (offerNorm === searchOffer ||
          offerNorm.startsWith(searchOffer) ||
          offerNoDate === searchOffer)
    }

    return match
  })

  // If we found matches in cache, return them
  if (filtered.length > 0) {
    return NextResponse.json({
      success: true,
      shop: shopParam,
      offer: offerParam,
      file: fileParam,
      count: filtered.length,
      predictions: filtered,
      cacheHit: true,
      source: "supabase-cache",
    })
  }

  // 2) Fallback: direct Supabase query if cache had no matches
  let query = supabase
    .from("flyer_page_predictions")
    .select(
      "id, shop_name, offer_name, flyer_image_file, flyer_storage_path, flyer_public_url, objects"
    )

  // If file is provided, match on file AND (optionally) shop/offer columns
  if (fileParam) {
    query = query.eq("flyer_image_file", fileParam)
    if (shopParam) {
      query = query.ilike("shop_name", shopParamNorm || "")
    }
    if (offerParam) {
      query = query.ilike("offer_name", offerParamNorm || "")
    }
  } else {
    if (shopParam) {
      query = query.ilike("shop_name", shopParamNorm || "")
    }
    if (offerParam) {
      query = query.ilike("offer_name", offerParamNorm || "")
    }
  }

  const { data, error } = await query

  if (error) {
    console.error("Supabase fallback query error:", error.message)
    return NextResponse.json(
      { success: false, error: "Supabase fallback query failed" },
      { status: 500 }
    )
  }

  const directResults =
    data?.map((row: any) => ({
      file: row.flyer_image_file,
      path: row.flyer_storage_path,
      public_url: row.flyer_public_url,
      objects: row.objects || [],
      shop_name: (row.shop_name || "").toLowerCase(),
      offer_name: row.offer_name,
      id: row.id,
    })) ?? []

  return NextResponse.json({
    success: true,
    shop: shopParam,
    offer: offerParam,
    file: fileParam,
    count: directResults.length,
    predictions: directResults,
    cacheHit: false,
    source: "supabase-direct",
  })
}

import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

// Global cache with TTL (10 minutes)
let predictionsCache: any[] | null = null
let cacheReady = false
let cacheTimestamp = 0
let isLoading = false
const CACHE_TTL_MS = 600_000 // 10 minutes

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://api.bigdealz.org"
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz" // service_role or service key
const supabase = createClient(supabaseUrl, supabaseKey)

function normalize(str: string) {
  return (str || "")
    .replace(/\\/g, "/")
    .replace(/^\/+|\/+$/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()
}
function normalizeImagePath(path: string) {
  if (!path) return ""

  let p = String(path)

  // Unicode-normalize (handles accented/composed characters typed differently)
  p = p.normalize("NFC")

  // Backslash -> forward slash (Windows paths)
  p = p.replace(/\\/g, "/")

  // Strip BOM and zero-width/invisible characters that sometimes sneak
  // into copy-pasted strings or DB text fields
  p = p.replace(/[\uFEFF\u200B\u200C\u200D\u00A0]/g, "")

  // Strip control characters (stray \r \n \t etc. anywhere in the string)
  p = p.replace(/[\r\n\t\v\f]/g, "")

  // Collapse repeated slashes (e.g. "a//b" -> "a/b")
  p = p.replace(/\/+/g, "/")

  // Trim leading/trailing slashes and whitespace around the whole path
  p = p.replace(/^\/+|\/+$/g, "").trim()

  // Trim whitespace within each path segment (protects against
  // "shop / offer /file.webp" style stray spaces around separators)
  p = p
    .split("/")
    .map((segment) => segment.trim())
    .join("/")

  return p.toLowerCase()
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

// Given a raw item_path from the DB, normalize it into the same shape used
// by image_products.image_path, or return null if it can't be resolved.
function resolveItemPath(rawItemPath: string): string | null {
  if (!rawItemPath) return null

  let normalizedPath = rawItemPath.replace(/\\/g, "/")

  const publicIndex = normalizedPath.indexOf("/public/images/")
  if (publicIndex !== -1) {
    normalizedPath = normalizedPath.substring(
      publicIndex + "/public/images/".length
    )
  }

  normalizedPath = normalizeImagePath(normalizedPath)

  return normalizedPath || null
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

    // ==========================================
    // Load valid image paths from products table
    // ==========================================

    const allProductRows: any[] = []
    const productPageSize = 1000
    let productOffset = 0

    while (true) {
      const { data: productsPage, error: productsError } = await supabase
        .from("image_products")
        .select("image_path")
        .not("product_name", "is", null)
        .neq("product_name", "")
        .range(productOffset, productOffset + productPageSize - 1)

      if (productsError) {
        throw productsError
      }

      if (!productsPage || productsPage.length === 0) {
        break
      }

      allProductRows.push(...productsPage)
      productOffset += productPageSize

      if (productsPage.length < productPageSize) {
        break
      }
    }

    const validImagePaths = new Set(
      allProductRows
        .map((p: any) => normalizeImagePath(p.image_path))
        .filter(Boolean)
    )
    console.log(
      `✅ Loaded ${validImagePaths.size} product image paths`
    )
    console.log(
      "Example DB paths (raw, first 5):",
      allProductRows.slice(0, 5).map((p: any) => p.image_path)
    )
    console.log(
      "Example DB paths (normalized, first 5):",
      Array.from(validImagePaths).slice(0, 5)
    )

    // ==========================================
    // Load all flyer predictions
    // ==========================================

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
        break
      }


      allRows.push(...data)

      totalLoaded += data.length

      offset += pageSize


      if (data.length < pageSize) {
        break
      }

    }



    // ==========================================
    // Process rows and filter objects
    // ==========================================

    predictionsCache = allRows.map((row) => {


      const shop_name = (row.shop_name || "").toLowerCase()

      const offer_name = row.offer_name || ""

      const file = row.flyer_image_file || ""



      const validObjects = (row.objects || [])
        .map((obj: any) => {

          if (!obj.item_path) {
            return null
          }

          // Convert Windows path:
          // C:\...\public\images\shop\offer\cropped_items\image.webp
          //
          // into:
          // shop/offer/cropped_items/image.webp
          const normalizedPath = resolveItemPath(obj.item_path)

          if (!normalizedPath) {
            console.log("❌ Could not resolve item_path:", obj.item_path)
            return null
          }

          // Check against products.image_path
          const exists = validImagePaths.has(normalizedPath)
          console.log(
            "Checking object:",
            normalizedPath,
            "exists:",
            exists
          )

          if (!exists) {
            console.log(
              "❌ Object not found in products:",
              normalizedPath
            )

            // Diagnostic: show any product paths that share the same
            // shop/offer prefix, so we can see how the stored path
            // actually differs (folder name, filename pattern, etc.)
            const prefix = normalizedPath.split("/").slice(0, 2).join("/")
            const nearMatches = Array.from(validImagePaths).filter((vp) =>
              vp.startsWith(prefix)
            )
            console.log(
              `   ↳ existing product paths under "${prefix}" (up to 5):`,
              nearMatches.slice(0, 5)
            )
            if (nearMatches.length === 0) {
              console.log(
                `   ↳ no product paths at all start with "${prefix}"`
              )
            }

            return null
          }

          return {
            ...obj,
            item_path: obj.item_path,
            // image_path: normalizedPath
          }

        })
        .filter(Boolean)



      return {

        file,

        path: row.flyer_storage_path,

        public_url: row.flyer_public_url,


        // ONLY VALID OBJECTS
        objects: validObjects,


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



    const totalObjects = predictionsCache.reduce(
      (sum, row) => sum + row.objects.length,
      0
    )


    console.log(
      `✅ Loaded ${predictionsCache.length} predictions`
    )

    console.log(
      `✅ Valid objects after image_path check: ${totalObjects}`
    )


  } catch (error: any) {


    console.error(
      "Failed to load predictions from Supabase:",
      error.message
    )


    predictionsCache = []

    cacheReady = false

    cacheTimestamp = 0


  } finally {


    isLoading = false


  }
}

// Load valid image paths on demand (used by the fallback query path too,
// so both cache-hit and direct-query results apply the same validation).
async function loadValidImagePaths(): Promise<Set<string>> {
  const allProductRows: any[] = []
  const productPageSize = 1000
  let productOffset = 0

  while (true) {
    const { data: productsPage, error } = await supabase
      .from("image_products")
      .select("image_path")
      .range(productOffset, productOffset + productPageSize - 1)

    if (error) {
      console.error("Failed to load image_products for fallback validation:", error.message)
      return new Set()
    }

    if (!productsPage || productsPage.length === 0) {
      break
    }

    allProductRows.push(...productsPage)
    productOffset += productPageSize

    if (productsPage.length < productPageSize) {
      break
    }
  }

  return new Set(
    allProductRows
      .map((p: any) => normalizeImagePath(p.image_path))
      .filter(Boolean)
  )
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)

  const shopParam = searchParams.get("shop")
  const offerParam = searchParams.get("offer")
  const fileParam = searchParams.get("file")

  const shopParamNorm = shopParam ? shopParam.toLowerCase() : null
  const offerParamNorm = offerParam ? offerParam.toLowerCase() : null


  // ==========================================
  // Load cache if missing or expired
  // ==========================================

  const now = Date.now()

  const isCacheStale =
    !cacheReady ||
    !predictionsCache ||
    (now - cacheTimestamp) > CACHE_TTL_MS


  if (isCacheStale) {
    await loadPredictionsFromSupabase()
  }


  if (!cacheReady || !predictionsCache) {
    return NextResponse.json(
      {
        success: false,
        error: "Predictions not ready"
      },
      {
        status: 500
      }
    )
  }



  // ==========================================
  // No filters
  // ==========================================

  if (!shopParam && !offerParam && !fileParam) {

    return NextResponse.json({
      success: true,

      warning:
        "No filters provided. Returning all predictions.",

      predictions: predictionsCache,

      count: predictionsCache.length,

      cacheHit: true,

      source: "supabase-cache",
    })

  }




  // ==========================================
  // Search from cache
  // ==========================================

  const filtered = predictionsCache.filter((pred: any) => {


    // File matching

    if (fileParam) {

      const fileOk =
        pred._file_norm === normalize(fileParam)


      const shopOk =
        shopParam
          ? pred._shop_norm === normalize(shopParam)
          : true


      const offerOk =
        offerParam
          ? pred._offer_norm === normalize(offerParam)
          : true


      return fileOk && shopOk && offerOk
    }



    let match = true



    if (shopParam) {

      match =
        match &&
        pred._shop_norm === normalize(shopParam)

    }



    if (offerParam) {

      const searchOffer =
        normalize(offerParam)


      const offerNorm =
        pred._offer_norm


      const offerNoDate =
        offerNorm.split("_202")[0]


      match =
        match &&
        (
          offerNorm === searchOffer ||
          offerNorm.startsWith(searchOffer) ||
          offerNoDate === searchOffer
        )

    }



    return match

  })




  if (filtered.length > 0) {

    return NextResponse.json({

      success: true,

      shop: shopParam,

      offer: offerParam,

      file: fileParam,

      count: filtered.length,

      predictions: filtered,

      cacheHit: true,

      source:
        "supabase-cache",

    })

  }





  // ==========================================
  // Fallback direct Supabase query
  // ==========================================


  let query = supabase
    .from("flyer_page_predictions")
    .select(
      "id, shop_name, offer_name, flyer_image_file, flyer_storage_path, flyer_public_url, objects"
    )



  if (fileParam) {

    query =
      query.eq(
        "flyer_image_file",
        fileParam
      )


    if (shopParam) {

      query =
        query.ilike(
          "shop_name",
          shopParam
        )

    }


    if (offerParam) {

      query =
        query.ilike(
          "offer_name",
          offerParam
        )

    }


  } else {


    if (shopParam) {

      query =
        query.ilike(
          "shop_name",
          shopParam
        )

    }


    if (offerParam) {

      query =
        query.ilike(
          "offer_name",
          offerParam
        )

    }

  }




  const {
    data,
    error
  } = await query




  if (error) {

    console.error(
      "Supabase fallback query error:",
      error.message
    )


    return NextResponse.json(
      {
        success: false,
        error:
          "Supabase fallback query failed"
      },
      {
        status: 500
      }
    )

  }





  // ==========================================
  // Process fallback results (same image_products
  // validation applied here as in the cache path)
  // ==========================================

  const validImagePaths = await loadValidImagePaths()

  const directResults =
    data?.map((row: any) => {


      const validObjects =
        (row.objects || [])
          .filter(
            (obj: any) =>
              obj.item_path
          )
          .map((obj: any) => {

            const normalizedPath = resolveItemPath(obj.item_path)

            if (!normalizedPath) {
              return null
            }

            if (!validImagePaths.has(normalizedPath)) {
              console.log(
                "❌ (fallback) Object not found in products:",
                normalizedPath
              )
              return null
            }

            return {

              ...obj,

              item_path:
                normalizedPath,

              image_path:
                normalizedPath

            }


          })
          .filter(Boolean)



      return {

        file:
          row.flyer_image_file,


        path:
          row.flyer_storage_path,


        public_url:
          row.flyer_public_url,


        objects:
          validObjects,


        shop_name:
          (row.shop_name || "")
            .toLowerCase(),


        offer_name:
          row.offer_name,


        id:
          row.id,

      }


    }) ?? []





  return NextResponse.json({

    success: true,

    shop: shopParam,

    offer: offerParam,

    file: fileParam,

    count:
      directResults.length,


    predictions:
      directResults,


    cacheHit:
      false,


    source:
      "supabase-direct",

  })

}
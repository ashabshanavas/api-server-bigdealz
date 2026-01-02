import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://api.bigdealz.org"
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz"

const supabase = createClient(supabaseUrl, supabaseKey)

interface FlyerWithEmptyPredictions {
  id: string
  shop_name: string
  offer_name: string
  expiry_date: string | null
  is_active: boolean
  thumbnail_url: string | null
  total_pages: number
  birthtime: string | null
  pages_without_predictions: number
  pages_with_empty_objects: number
  total_missing: number
  empty_page_urls: string[]
}

// 🔥 FIXED: Get ALL records with cursor-based pagination
async function getAllPredictions() {
  let allPredictions: any[] = []
  const pageSize = 1000
  let lastId = 0

  while (true) {
    console.log(`Fetching records after ID ${lastId}...`)
    
    const { data, error } = await supabase
      .from("flyer_page_predictions")
      .select("id, shop_name, offer_name, flyer_image_file, flyer_public_url, objects")
      .gt('id', lastId)
      .order('id', { ascending: true })
      .limit(pageSize)

    if (error) {
      console.error("Pagination error:", error)
      break
    }

    if (!data || data.length === 0) {
      console.log("No more data to fetch")
      break
    }

    allPredictions = allPredictions.concat(data)
    lastId = data[data.length - 1].id
    
    console.log(`Fetched ${data.length} records (Total: ${allPredictions.length}, Last ID: ${lastId})`)
    
    // If we got fewer records than pageSize, we've reached the end
    if (data.length < pageSize) {
      console.log("Reached end of data (partial page)")
      break
    }
  }

  console.log(`✅ Finished fetching all predictions: ${allPredictions.length}`)
  return allPredictions
}

// 🔥 ALTERNATIVE: Fetch only empty predictions (more efficient)
async function getEmptyPredictionsOnly() {
  let allEmptyPredictions: any[] = []
  const pageSize = 1000
  let page = 0

  while (true) {
    console.log(`Fetching empty predictions page ${page + 1}...`)
    const from = page * pageSize
    const to = from + pageSize - 1
    
    const { data, error } = await supabase
      .from("flyer_page_predictions")
      .select("shop_name, offer_name, flyer_image_file, flyer_public_url, objects")
      .or('objects.is.null,objects.eq.[]')
      .range(from, to)

    if (error) {
      console.error("Pagination error:", error)
      break
    }

    if (!data || data.length === 0) {
      console.log("No more empty predictions to fetch")
      break
    }

    allEmptyPredictions = allEmptyPredictions.concat(data)
    console.log(`Page ${page + 1}: ${data.length} records (Total: ${allEmptyPredictions.length})`)
    
    if (data.length < pageSize) {
      console.log("Reached end of data")
      break
    }
    
    page++
  }

  console.log(`✅ Finished fetching empty predictions: ${allEmptyPredictions.length}`)
  return allEmptyPredictions
}

export async function GET(request: NextRequest) {
  try {
    // 🔥 METHOD 1: Fetch ALL records then filter (slower but shows total)
    // const allPredictions = await getAllPredictions()
    // console.log(`📊 Total predictions fetched: ${allPredictions.length}`)
    
    // const emptyPredictions = allPredictions.filter((pred) => {
    //   const objects = pred.objects
    //   return !objects || !Array.isArray(objects) || objects.length === 0
    // })

    // 🔥 METHOD 2: Fetch only empty predictions directly (faster, recommended)
    const emptyPredictions = await getEmptyPredictionsOnly()
    
    console.log(`📊 Empty predictions: ${emptyPredictions.length}`)

    if (!emptyPredictions || emptyPredictions.length === 0) {
      return NextResponse.json({
        success: true,
        data: { flyers: [], total: 0 },
      })
    }

    // Group by shop_name + offer_name to count pages per flyer and collect URLs
    const flyerCounts = new Map<
      string,
      { shop_name: string; offer_name: string; count: number; urls: string[] }
    >()

    for (const pred of emptyPredictions) {
      const key = `${(pred.shop_name || "").toLowerCase()}|${pred.offer_name || ""}`
      if (!flyerCounts.has(key)) {
        flyerCounts.set(key, {
          shop_name: pred.shop_name || "",
          offer_name: pred.offer_name || "",
          count: 0,
          urls: [],
        })
      }
      const entry = flyerCounts.get(key)!
      entry.count++
      if (pred.flyer_public_url && !pred.flyer_public_url.includes("_item_")) {
        entry.urls.push(pred.flyer_public_url)
      }
    }

    console.log(`📊 Unique flyers with empty predictions: ${flyerCounts.size}`)

    // Get flyer metadata from flyers table
    const { data: flyersData, error: flyersError } = await supabase
      .from("flyers")
      .select("id, shop_name, offer_name, expiry_date, is_active, thumbnail_url, total_pages, birthtime")

    if (flyersError) {
      console.error("Error fetching flyers metadata:", flyersError)
    }

    const flyersMap = new Map<string, any>()
    if (flyersData) {
      for (const flyer of flyersData) {
        const key = `${(flyer.shop_name || "").toLowerCase()}|${flyer.offer_name || ""}`
        flyersMap.set(key, flyer)
      }
    }

    // Helper function to extract expiry date from URL
    function extractExpiryFromUrl(url: string): string | null {
      // URL format: .../flyers/shop-name/offer-name/YYYY-MM-DD_page_N.jpg
      const match = url.match(/\/(\d{4}-\d{2}-\d{2})_page_\d+\.jpg/)
      return match ? match[1] : null
    }

    const flyersWithEmptyPredictions: FlyerWithEmptyPredictions[] = []
    const now = new Date()
    const shopOfferPairs = Array.from(flyerCounts.values())

    for (const pair of shopOfferPairs) {
      const key = `${(pair.shop_name || "").toLowerCase()}|${pair.offer_name || ""}`
      const flyerData = flyersMap.get(key)

      // Extract expiry date from URL if available
      let expiryDate: string | null = null
      let isActive = false

      if (pair.urls.length > 0) {
        expiryDate = extractExpiryFromUrl(pair.urls[0])
        if (expiryDate) {
          isActive = new Date(expiryDate) > now
        }
      }

      // Fallback to flyer data if URL extraction failed
      if (!expiryDate && flyerData?.expiry_date) {
        expiryDate = flyerData.expiry_date
        isActive = new Date(expiryDate) > now
      }

      if (!flyerData) {
        flyersWithEmptyPredictions.push({
          id: "",
          shop_name: pair.shop_name,
          offer_name: pair.offer_name,
          expiry_date: expiryDate,
          is_active: isActive,
          thumbnail_url: null,
          total_pages: 0,
          birthtime: null,
          pages_without_predictions: 0,
          pages_with_empty_objects: pair.count,
          total_missing: pair.count,
          empty_page_urls: pair.urls,
        })
      } else {
        flyersWithEmptyPredictions.push({
          id: flyerData.id,
          shop_name: flyerData.shop_name,
          offer_name: flyerData.offer_name,
          expiry_date: expiryDate,
          is_active: isActive,
          thumbnail_url: flyerData.thumbnail_url,
          total_pages: flyerData.total_pages,
          birthtime: flyerData.birthtime,
          pages_without_predictions: 0,
          pages_with_empty_objects: pair.count,
          total_missing: pair.count,
          empty_page_urls: pair.urls,
        })
      }
    }

    // 🔥 Filter out expired flyers
    const activeFlyersOnly = flyersWithEmptyPredictions.filter(flyer => flyer.is_active)

    // Sort by total missing (descending)
    activeFlyersOnly.sort((a, b) => b.total_missing - a.total_missing)

    console.log(`✅ Total flyers with empty predictions: ${flyersWithEmptyPredictions.length}`)
    console.log(`✅ Active flyers only: ${activeFlyersOnly.length}`)
    console.log(`✅ Filtered out ${flyersWithEmptyPredictions.length - activeFlyersOnly.length} expired flyers`)

    return NextResponse.json({
      success: true,
      data: {
        flyers: activeFlyersOnly,
        total: activeFlyersOnly.length,
        empty_predictions_count: emptyPredictions.length,
        expired_filtered: flyersWithEmptyPredictions.length - activeFlyersOnly.length,
      },
    })
  } catch (error: any) {
    console.error("Unexpected error:", error)
    return NextResponse.json(
      { success: false, error: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}

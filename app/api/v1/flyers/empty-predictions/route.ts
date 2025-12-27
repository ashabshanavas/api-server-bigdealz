import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://api.bigdealz.org"
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  "ZXlKaGJHY2lPaUpJVXpJMU5pSXNJblI1Y0NJNklrcFhWQ0o5LmV5QWdDaUFnSUNBaWNtOXNaU0k2SUNKelpYSjJhV05sWDNKdmJHVWlMQW9nSUNBZ0ltbHpjeUk2SUNKemRYQmhZbUZ6WlMxa1pXMXZJaXdLSUNBZ0lDSnBZWFFpT2lBeE5qUXhOelk1TWpBd0xBb2dJQ0FnSW1WNGNDSTZJREUzT1RrMU16VTJNREFLZlEuRGFZbE5Fb1VyckVuMklnN3RxaWJTLVBISzV2Z3VzYmNibzdYMzZYVnQ0UQ=="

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

export async function GET(request: NextRequest) {
  try {
    // Query flyer_page_predictions directly for rows with empty objects
    // objects is JSONB, so we check for null or empty array
    // Fetch all and filter in code since JSONB empty array check is tricky
    const { data: allPredictions, error: predictionsError } = await supabase
      .from("flyer_page_predictions")
      .select("shop_name, offer_name, flyer_image_file, flyer_public_url, objects")

    if (predictionsError) {
      console.error("Error fetching predictions:", predictionsError)
      return NextResponse.json(
        { success: false, error: "Failed to fetch predictions" },
        { status: 500 }
      )
    }

    // Filter for empty predictions (null or empty array)
    const emptyPredictions = (allPredictions || []).filter((pred) => {
      const objects = pred.objects
      return !objects || !Array.isArray(objects) || objects.length === 0
    })

    if (!emptyPredictions || emptyPredictions.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          flyers: [],
          total: 0,
        },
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
      // Filter out URLs containing "_item_"
      if (pred.flyer_public_url && !pred.flyer_public_url.includes("_item_")) {
        entry.urls.push(pred.flyer_public_url)
      }
    }

    // Get flyer metadata from flyers table
    // Query all flyers and filter in code (since we need to match shop+offer pairs)
    const { data: flyersData, error: flyersError } = await supabase
      .from("flyers")
      .select("id, shop_name, offer_name, expiry_date, is_active, thumbnail_url, total_pages, birthtime")

    // Build a map of flyers by shop+offer
    const flyersMap = new Map<string, any>()
    if (flyersData) {
      for (const flyer of flyersData) {
        const key = `${(flyer.shop_name || "").toLowerCase()}|${flyer.offer_name || ""}`
        flyersMap.set(key, flyer)
      }
    }

    const flyersWithEmptyPredictions: FlyerWithEmptyPredictions[] = []
    const now = new Date()
    const shopOfferPairs = Array.from(flyerCounts.values())

    for (const pair of shopOfferPairs) {
      const key = `${(pair.shop_name || "").toLowerCase()}|${pair.offer_name || ""}`
      const flyerData = flyersMap.get(key)

      if (!flyerData) {
        // Flyer might not exist in flyers table, but we still include it
        flyersWithEmptyPredictions.push({
          id: "",
          shop_name: pair.shop_name,
          offer_name: pair.offer_name,
          expiry_date: null,
          is_active: false,
          thumbnail_url: null,
          total_pages: 0,
          birthtime: null,
          pages_without_predictions: 0,
          pages_with_empty_objects: pair.count,
          total_missing: pair.count,
          empty_page_urls: pair.urls,
        })
      } else {
        const isActive = flyerData.expiry_date
          ? new Date(flyerData.expiry_date) > now
          : true

        flyersWithEmptyPredictions.push({
          id: flyerData.id,
          shop_name: flyerData.shop_name,
          offer_name: flyerData.offer_name,
          expiry_date: flyerData.expiry_date,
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

    // Sort by total_missing descending (most missing first)
    flyersWithEmptyPredictions.sort((a, b) => b.total_missing - a.total_missing)

    return NextResponse.json({
      success: true,
      data: {
        flyers: flyersWithEmptyPredictions,
        total: flyersWithEmptyPredictions.length,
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
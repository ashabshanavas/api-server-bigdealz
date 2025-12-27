import { type NextRequest, NextResponse } from "next/server"
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://api.bigdealz.org'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU'
const supabase = createClient(supabaseUrl, supabaseKey)

interface Flyer {
  id: string
  shopName: string
  offerName: string
  pages: string[]
}

async function fetchFlyersFromSupabase(): Promise<Flyer[]> {
  const { data, error } = await supabase
    .from('flyers')
    .select(`
      id,
      shop_name,
      offer_name,
      flyer_pages (
        page_url,
        page_number
      )
    `)
    .order('created_at', { ascending: false })
  
  if (error) {
    console.error('Error fetching flyers from Supabase:', error)
    return []
  }
  
  return (data || []).map((flyer: any) => ({
    id: `${flyer.shop_name}-${flyer.offer_name}`,
    shopName: flyer.shop_name,
    offerName: flyer.offer_name,
    pages: (flyer.flyer_pages || [])
      .sort((a: any, b: any) => a.page_number - b.page_number)
      .map((p: any) => p.page_url)
  }))
}

export async function GET(request: NextRequest) {
  try {
    console.log("🔍 Fetching flyers from Supabase...")

    const flyers = await fetchFlyersFromSupabase()

    console.log(`✅ Found ${flyers.length} flyers`)
    flyers.forEach((flyer) => {
      console.log(`  - ${flyer.shopName}/${flyer.offerName}: ${flyer.pages.length} pages`)
    })

    return NextResponse.json({
      success: true,
      flyers,
      count: flyers.length,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error("❌ Error in flyers scan API:", error)

    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch flyers from Supabase",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

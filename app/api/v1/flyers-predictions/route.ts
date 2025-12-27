import { createClient } from "@supabase/supabase-js"
import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"

function normalizeSimple(str: string | null): string {
  return (str || "").trim().toLowerCase()
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const shopParam = searchParams.get("shop")
  const offerParam = searchParams.get("offer")
  const itemParam = searchParams.get("item")

  console.log("API v1 flyers-predictions - params:", {
    shopParam,
    offerParam,
    itemParam,
  })

  if (!shopParam || !offerParam || !itemParam) {
    return NextResponse.json(
      { success: false, error: "Missing shop, offer or item parameter" },
      { status: 400 }
    )
  }

  const shopNorm = normalizeSimple(shopParam)
  const offerNorm = normalizeSimple(offerParam)
  const itemFile = itemParam // full filename like 2025-12-23_page_5_item_2.webp

  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://api.bigdealz.org"
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "ZXlKaGJHY2lPaUpJVXpJMU5pSXNJblI1Y0NJNklrcFhWQ0o5LmV5QWdDaUFnSUNBaWNtOXNaU0k2SUNKelpYSjJhV05sWDNKdmJHVWlMQW9nSUNBZ0ltbHpjeUk2SUNKemRYQmhZbUZ6WlMxa1pXMXZJaXdLSUNBZ0lDSnBZWFFpT2lBeE5qUXhOelk1TWpBd0xBb2dJQ0FnSW1WNGNDSTZJREUzT1RrMU16VTJNREFLZlEuRGFZbE5Fb1VyckVuMklnN3RxaWJTLVBISzV2Z3VzYmNibzdYMzZYVnQ0UQ=="

  const supabase = createClient(supabaseUrl, supabaseKey)

  // 1) First match by shop_name + offer_name (offer first, as requested)
  const { data, error } = await supabase
    .from("flyer_page_predictions")
    .select(
      "id, shop_name, offer_name, flyer_image_file, flyer_storage_path, flyer_public_url, objects"
    )
    .ilike("offer_name", offerNorm)
    .ilike("shop_name", shopNorm)

  if (error) {
    console.error("Supabase flyer item query error:", error.message)
    return NextResponse.json(
      { success: false, error: "Supabase query failed" },
      { status: 500 }
    )
  }

  // 2) Then match the exact item filename inside objects[].item_path
  const matches: any[] = []

  for (const row of data || []) {
    const objects = Array.isArray(row.objects) ? row.objects : []
    for (const obj of objects) {
      const rawPath: string = obj.item_path || ""
      if (!rawPath) continue

      const normalizedPath = rawPath.replace(/\\/g, "/")
      const baseName = normalizedPath.split("/").pop() || ""

      if (baseName === itemFile) {
        matches.push({
          flyer_image_file: row.flyer_image_file,
          flyer_storage_path: row.flyer_storage_path,
          flyer_public_url: row.flyer_public_url,
          shop_name: normalizeSimple(row.shop_name || ""),
          offer_name: row.offer_name,
          object: obj,
        })
      }
    }
  }

  // If multiple matches, return only the first one (keep original response shape: single `object`)
  const firstMatch = matches[0] || null
  const object = firstMatch ? firstMatch.object : null

  return NextResponse.json({
    success: true,
    shop: shopParam,
    offer: offerParam,
    item: itemParam,
    object,
  })
}
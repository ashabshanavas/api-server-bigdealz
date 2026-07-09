import { NextRequest, NextResponse } from "next/server"
import { fetchJSONLData } from "@/lib/data"

export interface SingleProductResponse {
  success: boolean
  data?: any
  message?: string
  error?: string
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params
    
    if (!id) {
      return NextResponse.json({
        success: false,
        error: "Product ID is required"
      }, { status: 400 })
    }

    console.log("🔍 Fetching product with ID:", id)

    // Fetch all products
    const allProducts = await fetchJSONLData()
    
    // Find the product by ID
    const product = allProducts.find(p => p.id === id)
    
    if (!product) {
      return NextResponse.json({
        success: false,
        error: "Product not found"
      }, { status: 404 })
    }

    // Get related products (same category or brand)
    const relatedProducts = allProducts
      .filter(p => p.id !== id && (p.category === product.category || p.brand === product.brand))
      .slice(0, 6)

    const response: SingleProductResponse = {
      success: true,
      data: {
        product,
        relatedProducts
      }
    }
    
    return NextResponse.json(response, {
      headers: {
        "Cache-Control": "public, max-age=300",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
      }
    })
    
  } catch (error) {
    console.error("❌ Error in single product API:", error)
    
    return NextResponse.json({
      success: false,
      error: "Failed to fetch product",
      message: error instanceof Error ? error.message : "Unknown error"
    }, { 
      status: 500,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
      }
    })
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    }
  })
} 
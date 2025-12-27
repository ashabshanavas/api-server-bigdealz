import { NextRequest, NextResponse } from "next/server"
import { fetchJSONLData } from "@/lib/data"

export interface SearchResponse {
  success: boolean
  data: {
    products: any[]
    suggestions: string[]
    categories: string[]
    brands: string[]
    totalResults: number
  }
  message?: string
  error?: string
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get("q") || ""
    const limit = parseInt(searchParams.get("limit") || "20")
    const type = searchParams.get("type") || "all" // all, products, suggestions
    
    if (!query.trim()) {
      return NextResponse.json({
        success: false,
        error: "Search query is required"
      }, { status: 400 })
    }

    console.log("🔍 Search query:", query, "Type:", type, "Limit:", limit)

    // Fetch all products
    const allProducts = await fetchJSONLData()
    
    // Search in products
    const searchLower = query.toLowerCase()
    const matchingProducts = allProducts.filter(product => {
      return (
        product.title?.toLowerCase().includes(searchLower) ||
        product.brand?.toLowerCase().includes(searchLower) ||
        product.category?.toLowerCase().includes(searchLower) ||
        product.searchTerms?.some(term => term.toLowerCase().includes(searchLower)) ||
        product.description?.toLowerCase().includes(searchLower)
      )
    }).slice(0, limit)
    
    // Generate search suggestions
    const suggestions = new Set<string>()
    
    // Add product names that start with the query
    allProducts.forEach(product => {
      if (product.title?.toLowerCase().startsWith(searchLower)) {
        suggestions.add(product.title)
      }
    })
    
    // Add categories that match
    allProducts.forEach(product => {
      if (product.category?.toLowerCase().includes(searchLower)) {
        suggestions.add(product.category)
      }
    })
    
    // Add brands that match
    allProducts.forEach(product => {
      if (product.brand?.toLowerCase().includes(searchLower)) {
        suggestions.add(product.brand)
      }
    })
    
    // Add search terms that match
    allProducts.forEach(product => {
      product.searchTerms?.forEach(term => {
        if (term.toLowerCase().includes(searchLower)) {
          suggestions.add(term)
        }
      })
    })
    
    // Convert to array and limit
    const suggestionsArray = Array.from(suggestions).slice(0, 10)
    
    // Extract unique categories and brands from matching products
    const categories = [...new Set(matchingProducts.map(p => p.category).filter(Boolean))]
    const brands = [...new Set(matchingProducts.map(p => p.brand).filter(Boolean))]
    
    const response: SearchResponse = {
      success: true,
      data: {
        products: type === "suggestions" ? [] : matchingProducts,
        suggestions: type === "products" ? [] : suggestionsArray,
        categories,
        brands,
        totalResults: matchingProducts.length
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
    console.error("❌ Error in search API:", error)
    
    return NextResponse.json({
      success: false,
      error: "Failed to perform search",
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
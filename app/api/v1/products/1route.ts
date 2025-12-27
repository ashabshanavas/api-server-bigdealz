import { NextRequest, NextResponse } from "next/server"
import fs from "fs"
import path from "path"

export interface ProductResponse {
  success: boolean
  data: {
    products: any[]
    pagination: {
      page: number
      limit: number
      total: number
      totalPages: number
      hasNext: boolean
      hasPrev: boolean
    }
    filters: {
      categories: string[]
      brands: string[]
      priceRange: {
        min: number
        max: number
      }
    }
  }
  message?: string
  error?: string
}

function readProductsJSONLFile() {
  const filePath = path.join(process.cwd(), "public", "data", "products.jsonl")
  if (!fs.existsSync(filePath)) return []
  const fileContent = fs.readFileSync(filePath, "utf8")
  return fileContent
    .split("\n")
    .filter(line => line.trim())
    .map(line => {
      try {
        return JSON.parse(line)
      } catch {
        return null
      }
    })
    .filter(Boolean)
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    
    // Pagination parameters
    const page = parseInt(searchParams.get("page") || "1")
    const limit = parseInt(searchParams.get("limit") || "20")
    const offset = (page - 1) * limit
    
    // Filter parameters
    const category = searchParams.get("category")
    const brand = searchParams.get("brand")
    const minPrice = searchParams.get("minPrice") ? parseFloat(searchParams.get("minPrice")!) : null
    const maxPrice = searchParams.get("maxPrice") ? parseFloat(searchParams.get("maxPrice")!) : null
    const search = searchParams.get("search")
    const isPopular = searchParams.get("isPopular") === "true"
    const isFeatured = searchParams.get("isFeatured") === "true"
    const isHot = searchParams.get("isHot") === "true"
    
    // Sort parameters
    const sortBy = searchParams.get("sortBy") || "name" // name, price, discount, date
    const sortOrder = searchParams.get("sortOrder") || "asc" // asc, desc
    
    // Read all products from JSONL file
    const allProducts = readProductsJSONLFile()
    
    // Apply filters
    let filteredProducts = allProducts.filter(product => {
      // Category filter
      if (category && product.category?.toLowerCase() !== category.toLowerCase()) {
        return false
      }
      // Brand filter
      if (brand && product.brand?.toLowerCase() !== brand.toLowerCase()) {
        return false
      }
      // Price range filter
      if (minPrice !== null && (product.models?.[0]?.offer_price || 0) < minPrice) {
        return false
      }
      if (maxPrice !== null && (product.models?.[0]?.offer_price || 0) > maxPrice) {
        return false
      }
      // Search filter
      if (search) {
        const searchLower = search.toLowerCase()
        const matchesSearch = 
          product.product_name?.toLowerCase().includes(searchLower) ||
          product.brand?.toLowerCase().includes(searchLower) ||
          product.category?.toLowerCase().includes(searchLower) ||
          (product.search || []).some((term: string) => term.toLowerCase().includes(searchLower))
        if (!matchesSearch) {
          return false
        }
      }
      // Status filters
      if (isPopular && !product.is_popular) return false
      if (isFeatured && !product.is_featured) return false
      if (isHot && !product.is_hot) return false
      return true
    })
    // Apply sorting
    filteredProducts.sort((a, b) => {
      if (sortBy === "price") {
        const aValue = a.models?.[0]?.offer_price || 0;
        const bValue = b.models?.[0]?.offer_price || 0;
        return sortOrder === "desc" ? bValue - aValue : aValue - bValue;
      }
      if (sortBy === "discount") {
        const aValue = a.models?.[0]?.before_price && a.models?.[0]?.offer_price
          ? ((a.models[0].before_price - a.models[0].offer_price) / a.models[0].before_price) * 100
          : 0;
        const bValue = b.models?.[0]?.before_price && b.models?.[0]?.offer_price
          ? ((b.models[0].before_price - b.models[0].offer_price) / b.models[0].before_price) * 100
          : 0;
        return sortOrder === "desc" ? bValue - aValue : aValue - bValue;
      }
      // Default: sort by name (string, localeCompare)
      const aName = typeof a.product_name === "string" ? a.product_name.toLowerCase() : "";
      const bName = typeof b.product_name === "string" ? b.product_name.toLowerCase() : "";
      return sortOrder === "desc"
        ? bName.localeCompare(aName)
        : aName.localeCompare(bName);
    })
    // Apply pagination
    const total = filteredProducts.length
    const totalPages = Math.ceil(total / limit)
    const paginatedProducts = filteredProducts.slice(offset, offset + limit)
    // Extract unique categories and brands for filters
    const categories = [...new Set(allProducts.map((p: any) => p.category).filter(Boolean))]
    const brands = [...new Set(allProducts.map((p: any) => p.brand).filter(Boolean))]
    // Calculate price range
    const prices = allProducts.map((p: any) => p.models?.[0]?.offer_price).filter((p: any) => p !== null && p !== undefined)
    const priceRange = {
      min: prices.length > 0 ? Math.min(...prices) : 0,
      max: prices.length > 0 ? Math.max(...prices) : 0
    }
    const response: ProductResponse = {
      success: true,
      data: {
        products: paginatedProducts,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        },
        filters: {
          categories,
          brands,
          priceRange
        }
      }
    }
    return NextResponse.json(response, {
      headers: {
        "Cache-Control": "public, max-age=300", // 5 minutes cache
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
      }
    })
  } catch (error) {
    console.error("❌ Error in products API:", error)
    return NextResponse.json({
      success: false,
      error: "Failed to fetch products",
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

// Handle CORS preflight requests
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
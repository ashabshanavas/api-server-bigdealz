import { NextRequest, NextResponse } from "next/server"
import { fetchJSONLData } from "@/lib/data"

export interface Category {
  id: string
  name: string
  icon: string
  offersCount: number
  image?: string
  description?: string
}

export interface CategoriesResponse {
  success: boolean
  data: {
    categories: Category[]
    totalCategories: number
    totalProducts: number
  }
  message?: string
  error?: string
}

export async function GET(request: NextRequest) {
  try {
    console.log("🔍 Fetching categories")

    // Fetch all products
    const allProducts = await fetchJSONLData()
    
    // Group products by category
    const categoryMap = new Map<string, Category>()
    
    allProducts.forEach(product => {
      if (product.category) {
        const categoryId = product.category.toLowerCase().replace(/\s+/g, "-")
        
        if (!categoryMap.has(categoryId)) {
          categoryMap.set(categoryId, {
            id: categoryId,
            name: product.category,
            icon: getCategoryIcon(product.category),
            offersCount: 0,
            image: product.image,
            description: getCategoryDescription(product.category)
          })
        }
        
        categoryMap.get(categoryId)!.offersCount++
      }
    })
    
    // Convert to array and sort by offers count
    const categories = Array.from(categoryMap.values())
      .sort((a, b) => b.offersCount - a.offersCount)
    
    const response: CategoriesResponse = {
      success: true,
      data: {
        categories,
        totalCategories: categories.length,
        totalProducts: allProducts.length
      }
    }
    
    return NextResponse.json(response, {
      headers: {
        "Cache-Control": "public, max-age=600", // 10 minutes cache
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
      }
    })
    
  } catch (error) {
    console.error("❌ Error in categories API:", error)
    
    return NextResponse.json({
      success: false,
      error: "Failed to fetch categories",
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

function getCategoryIcon(category: string): string {
  const categoryLower = category.toLowerCase()
  
  if (categoryLower.includes("electronics") || categoryLower.includes("tv") || categoryLower.includes("phone")) {
    return "📱"
  }
  if (categoryLower.includes("food") || categoryLower.includes("grocery") || categoryLower.includes("dairy")) {
    return "🛒"
  }
  if (categoryLower.includes("clothing") || categoryLower.includes("fashion")) {
    return "👕"
  }
  if (categoryLower.includes("home") || categoryLower.includes("kitchen")) {
    return "🏠"
  }
  if (categoryLower.includes("beauty") || categoryLower.includes("cosmetics")) {
    return "💄"
  }
  if (categoryLower.includes("sports") || categoryLower.includes("fitness")) {
    return "⚽"
  }
  if (categoryLower.includes("books") || categoryLower.includes("stationery")) {
    return "📚"
  }
  if (categoryLower.includes("toys") || categoryLower.includes("games")) {
    return "🎮"
  }
  if (categoryLower.includes("automotive") || categoryLower.includes("car")) {
    return "🚗"
  }
  if (categoryLower.includes("health") || categoryLower.includes("pharmacy")) {
    return "💊"
  }
  
  return "📦" // Default icon
}

function getCategoryDescription(category: string): string {
  const categoryLower = category.toLowerCase()
  
  if (categoryLower.includes("electronics")) {
    return "Latest electronics and gadgets at great prices"
  }
  if (categoryLower.includes("food") || categoryLower.includes("grocery")) {
    return "Fresh groceries and food items"
  }
  if (categoryLower.includes("clothing")) {
    return "Fashion and clothing items"
  }
  if (categoryLower.includes("home")) {
    return "Home and kitchen essentials"
  }
  if (categoryLower.includes("beauty")) {
    return "Beauty and personal care products"
  }
  if (categoryLower.includes("sports")) {
    return "Sports and fitness equipment"
  }
  
  return "Quality products at discounted prices"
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
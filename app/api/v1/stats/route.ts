import { NextRequest, NextResponse } from "next/server"
import { fetchJSONLData } from "@/lib/data"
import { promises as fs } from "fs"
import path from "path"

export interface StatsResponse {
  success: boolean
  data: {
    products: {
      total: number
      active: number
      featured: number
      popular: number
      hot: number
      averagePrice: number
      averageDiscount: number
    }
    categories: {
      total: number
      topCategories: Array<{ name: string; count: number }>
    }
    brands: {
      total: number
      topBrands: Array<{ name: string; count: number }>
    }
    flyers: {
      total: number
      active: number
      expired: number
      shops: number
    }
    priceRanges: {
      under10: number
      under50: number
      under100: number
      under500: number
      over500: number
    }
    lastUpdated: string
  }
  message?: string
  error?: string
}

async function scanFlyerStats() {
  try {
    const imagesPath = path.join(process.cwd(), "public", "images")
    await fs.access(imagesPath)
    
    const shopEntries = await fs.readdir(imagesPath, { withFileTypes: true })
    const shopDirs = shopEntries.filter((entry) => entry.isDirectory())
    
    let totalFlyers = 0
    let activeFlyers = 0
    let expiredFlyers = 0
    
    for (const shopDir of shopDirs) {
      const shopPath = path.join(imagesPath, shopDir.name)
      
      try {
        const offerEntries = await fs.readdir(shopPath, { withFileTypes: true })
        const offerDirs = offerEntries.filter((entry) => entry.isDirectory())
        
        for (const offerDir of offerDirs) {
          totalFlyers++
          
          // Check if flyer is expired based on directory name
          const fileName = offerDir.name
          const dateMatch = fileName.match(/(\d{4}-\d{2}-\d{2})/)
          
          if (dateMatch) {
            const expiryDate = new Date(dateMatch[1])
            if (expiryDate < new Date()) {
              expiredFlyers++
            } else {
              activeFlyers++
            }
          } else {
            activeFlyers++ // Assume active if no date found
          }
        }
      } catch (error) {
        console.error(`Error scanning shop directory ${shopDir.name}:`, error)
      }
    }
    
    return {
      total: totalFlyers,
      active: activeFlyers,
      expired: expiredFlyers,
      shops: shopDirs.length
    }
  } catch (error) {
    console.error("Error scanning flyer stats:", error)
    return {
      total: 0,
      active: 0,
      expired: 0,
      shops: 0
    }
  }
}

export async function GET(request: NextRequest) {
  try {
    console.log("📊 Fetching platform statistics")

    // Fetch all products
    const allProducts = await fetchJSONLData()
    
    // Calculate product statistics
    const activeProducts = allProducts.filter(p => !p.isHidden)
    const featuredProducts = allProducts.filter(p => p.isFeatured)
    const popularProducts = allProducts.filter(p => p.isPopular)
    const hotProducts = allProducts.filter(p => p.isHot)
    
    // Calculate average price and discount
    const prices = allProducts.map(p => p.discountedPrice).filter(p => p !== null && p !== undefined)
    const averagePrice = prices.length > 0 ? prices.reduce((a, b) => a + b, 0) / prices.length : 0
    
    const discounts = allProducts
      .filter(p => p.originalPrice && p.discountedPrice)
      .map(p => ((p.originalPrice! - p.discountedPrice!) / p.originalPrice!) * 100)
    const averageDiscount = discounts.length > 0 ? discounts.reduce((a, b) => a + b, 0) / discounts.length : 0
    
    // Calculate price ranges
    const priceRanges = {
      under10: allProducts.filter(p => p.discountedPrice && p.discountedPrice < 10).length,
      under50: allProducts.filter(p => p.discountedPrice && p.discountedPrice < 50).length,
      under100: allProducts.filter(p => p.discountedPrice && p.discountedPrice < 100).length,
      under500: allProducts.filter(p => p.discountedPrice && p.discountedPrice < 500).length,
      over500: allProducts.filter(p => p.discountedPrice && p.discountedPrice >= 500).length
    }
    
    // Calculate top categories
    const categoryCounts = new Map<string, number>()
    allProducts.forEach(product => {
      if (product.category) {
        categoryCounts.set(product.category, (categoryCounts.get(product.category) || 0) + 1)
      }
    })
    const topCategories = Array.from(categoryCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
    
    // Calculate top brands
    const brandCounts = new Map<string, number>()
    allProducts.forEach(product => {
      if (product.brand) {
        brandCounts.set(product.brand, (brandCounts.get(product.brand) || 0) + 1)
      }
    })
    const topBrands = Array.from(brandCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
    
    // Get flyer statistics
    const flyerStats = await scanFlyerStats()
    
    const response: StatsResponse = {
      success: true,
      data: {
        products: {
          total: allProducts.length,
          active: activeProducts.length,
          featured: featuredProducts.length,
          popular: popularProducts.length,
          hot: hotProducts.length,
          averagePrice: Math.round(averagePrice * 100) / 100,
          averageDiscount: Math.round(averageDiscount * 100) / 100
        },
        categories: {
          total: categoryCounts.size,
          topCategories
        },
        brands: {
          total: brandCounts.size,
          topBrands
        },
        flyers: flyerStats,
        priceRanges,
        lastUpdated: new Date().toISOString()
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
    console.error("❌ Error in stats API:", error)
    
    return NextResponse.json({
      success: false,
      error: "Failed to fetch statistics",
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
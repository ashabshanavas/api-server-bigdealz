import { NextRequest, NextResponse } from "next/server"
import { fetchJSONLData } from "@/lib/data"

export interface Brand {
  id: string
  name: string
  logo: string
  category: string
  offersCount: number
  image?: string
  description?: string
}

export interface BrandsResponse {
  success: boolean
  data: {
    brands: Brand[]
    totalBrands: number
    totalProducts: number
  }
  message?: string
  error?: string
}

export async function GET(request: NextRequest) {
  try {
    console.log("🔍 Fetching brands")

    // Fetch all products
    const allProducts = await fetchJSONLData()
    
    // Group products by brand
    const brandMap = new Map<string, Brand>()
    
    allProducts.forEach(product => {
      if (product.brand) {
        const brandId = product.brand.toLowerCase().replace(/\s+/g, "-")
        
        if (!brandMap.has(brandId)) {
          brandMap.set(brandId, {
            id: brandId,
            name: product.brand,
            logo: getBrandLogo(product.brand),
            category: product.category || "General",
            offersCount: 0,
            image: product.image,
            description: getBrandDescription(product.brand)
          })
        }
        
        brandMap.get(brandId)!.offersCount++
      }
    })
    
    // Convert to array and sort by offers count
    const brands = Array.from(brandMap.values())
      .sort((a, b) => b.offersCount - a.offersCount)
    
    const response: BrandsResponse = {
      success: true,
      data: {
        brands,
        totalBrands: brands.length,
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
    console.error("❌ Error in brands API:", error)
    
    return NextResponse.json({
      success: false,
      error: "Failed to fetch brands",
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

function getBrandLogo(brand: string): string {
  const brandLower = brand.toLowerCase()
  
  // Return brand-specific logos if available
  if (brandLower.includes("samsung")) {
    return "/images/brands/samsung-logo.png"
  }
  if (brandLower.includes("apple")) {
    return "/images/brands/apple-logo.png"
  }
  if (brandLower.includes("lg")) {
    return "/images/brands/lg-logo.png"
  }
  if (brandLower.includes("sony")) {
    return "/images/brands/sony-logo.png"
  }
  if (brandLower.includes("toshiba")) {
    return "/images/brands/toshiba-logo.png"
  }
  if (brandLower.includes("carrefour")) {
    return "/images/brands/carrefour-logo.png"
  }
  if (brandLower.includes("lulu")) {
    return "/images/brands/lulu-logo.png"
  }
  if (brandLower.includes("spar")) {
    return "/images/brands/spar-logo.png"
  }
  if (brandLower.includes("al meera")) {
    return "/images/brands/al-meera-logo.png"
  }
  
  // Default logo
  return "/placeholder.svg?height=60&width=120"
}

function getBrandDescription(brand: string): string {
  const brandLower = brand.toLowerCase()
  
  if (brandLower.includes("samsung")) {
    return "Leading electronics and mobile technology brand"
  }
  if (brandLower.includes("apple")) {
    return "Premium technology and innovation"
  }
  if (brandLower.includes("lg")) {
    return "Quality home appliances and electronics"
  }
  if (brandLower.includes("sony")) {
    return "Premium entertainment and electronics"
  }
  if (brandLower.includes("toshiba")) {
    return "Reliable electronics and home appliances"
  }
  if (brandLower.includes("carrefour")) {
    return "International retail and grocery chain"
  }
  if (brandLower.includes("lulu")) {
    return "Leading hypermarket and retail chain"
  }
  if (brandLower.includes("spar")) {
    return "International retail and convenience stores"
  }
  if (brandLower.includes("al meera")) {
    return "Local retail and grocery chain"
  }
  
  return "Quality products and reliable service"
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
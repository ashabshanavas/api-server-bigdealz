import { NextRequest, NextResponse } from "next/server"
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://api.bigdealz.org'
const supabaseKey = 'ZXlKaGJHY2lPaUpJVXpJMU5pSXNJblI1Y0NJNklrcFhWQ0o5LmV5QWdDaUFnSUNBaWNtOXNaU0k2SUNKelpYSjJhV05sWDNKdmJHVWlMQW9nSUNBZ0ltbHpjeUk2SUNKemRYQmhZbUZ6WlMxa1pXMXZJaXdLSUNBZ0lDSnBZWFFpT2lBeE5qUXhOelk1TWpBd0xBb2dJQ0FnSW1WNGNDSTZJREUzT1RrMU16VTJNREFLZlEuRGFZbE5Fb1VyckVuMklnN3RxaWJTLVBISzV2Z3VzYmNibzdYMzZYVnQ0UQ=='

interface Flyer {
  id: string
  shopName: string
  offerName: string
  pages: string[]
  expiryDate?: string
  isActive?: boolean
  totalPages: number
  thumbnail?: string
  birthtime?: string
}

export interface FlyersResponse {
  success: boolean
  data: {
    flyers: Flyer[]
    pagination: {
      page: number
      limit: number
      total: number
      totalPages: number
      hasNext: boolean
      hasPrev: boolean
    }
    filters: {
      shops: string[]
      activeCount: number
      expiredCount: number
    }
  }
  message?: string
  error?: string
}

interface SupabaseFlyer {
  id: string
  shop_name: string
  offer_name: string
  expiry_date: string | null
  is_active: boolean
  thumbnail_url: string | null
  total_pages: number
  birthtime: string | null
  flyer_pages: Array<{
    page_url: string
    page_number: number
  }>
}

async function fetchFlyersFromSupabase(filters: {
  shop?: string
  isActive?: boolean
  search?: string
  sortBy?: string
  sortOrder?: string
}): Promise<Flyer[]> {
  // First, fetch flyers
  let query = supabase
    .from('flyers')
    .select(`
      id,
      shop_name,
      offer_name,
      expiry_date,
      thumbnail_url,
      total_pages,
      birthtime
    `)
  
  // Apply filters
  if (filters.shop) {
    query = query.ilike('shop_name', `%${filters.shop}%`)
  }
  
  if (filters.search) {
    query = query.or(`shop_name.ilike.%${filters.search}%,offer_name.ilike.%${filters.search}%`)
  }
  
  // Apply sorting
  let sortColumn = 'expiry_date'
  if (filters.sortBy === 'shop') {
    sortColumn = 'shop_name'
  } else if (filters.sortBy === 'name') {
    sortColumn = 'offer_name'
  } else if (filters.sortBy === 'date') {
    sortColumn = 'expiry_date'
  }
  
  query = query.order(sortColumn, { 
    ascending: filters.sortOrder === 'asc',
    nullsFirst: false
  })
  
  const { data: flyersData, error: flyersError } = await query
  
  if (flyersError) {
    console.error('Error fetching flyers from Supabase:', flyersError)
    return []
  }
  
  if (!flyersData || flyersData.length === 0) {
    return []
  }
  
  // Calculate is_active and filter if needed
  const now = new Date()
  let filteredFlyers = flyersData.map((flyer: any) => {
    const isActive = flyer.expiry_date ? new Date(flyer.expiry_date) > now : true
    return { ...flyer, is_active: isActive }
  })
  
  // Apply isActive filter if specified
  if (filters.isActive !== undefined) {
    filteredFlyers = filteredFlyers.filter((f: any) => f.is_active === filters.isActive)
  }
  
  // Fetch pages for each flyer
  const flyerIds = filteredFlyers.map((f: any) => f.id)
  const { data: pagesData, error: pagesError } = await supabase
    .from('flyer_pages')
    .select('flyer_id, page_url, page_number')
    .in('flyer_id', flyerIds)
    .order('page_number', { ascending: true })
  
  // Group pages by flyer_id
  const pagesByFlyerId = new Map<string, Array<{ page_url: string; page_number: number }>>()
  
  if (pagesError) {
    // If table doesn't exist or error, construct pages from thumbnail URL
    console.warn('⚠️  flyer_pages table not found or error:', pagesError.message)
    console.log('📝 Constructing page URLs from thumbnail pattern...')
  } else if (pagesData && pagesData.length > 0) {
    // Use pages from database
    pagesData.forEach((page: any) => {
      if (!pagesByFlyerId.has(page.flyer_id)) {
        pagesByFlyerId.set(page.flyer_id, [])
      }
      pagesByFlyerId.get(page.flyer_id)!.push({
        page_url: page.page_url,
        page_number: page.page_number
      })
    })
  }
  
  // Transform to match existing response format
  return filteredFlyers.map((flyer: any) => {
    // Get pages from database if available
    let pages: string[] = []
    const dbPages = pagesByFlyerId.get(flyer.id)
    
    if (dbPages && dbPages.length > 0) {
      // Use pages from database
      pages = dbPages
        .sort((a, b) => a.page_number - b.page_number)
        .map(p => p.page_url)
    } else if (flyer.thumbnail_url && flyer.total_pages > 0) {
      // Construct page URLs from thumbnail pattern
      // Thumbnail format: https://api.bigdealz.org/storage/v1/object/public/flyers/{shop}/{offer}/{date}_page_1.jpg
      // We need to generate: page_1, page_2, ..., page_N
      const thumbnailUrl = flyer.thumbnail_url
      const urlMatch = thumbnailUrl.match(/(.*\/)(\d{4}-\d{2}-\d{2})_page_(\d+)\.(jpg|jpeg|webp|png)/i)
      
      if (urlMatch) {
        const baseUrl = urlMatch[1]
        const date = urlMatch[2]
        const extension = urlMatch[4]
        
        // Generate all page URLs
        for (let i = 1; i <= flyer.total_pages; i++) {
          pages.push(`${baseUrl}${date}_page_${i}.${extension}`)
        }
      } else {
        // Fallback: try to extract base path and generate pages
        const pathMatch = thumbnailUrl.match(/(.*\/)([^\/]+)$/)
        if (pathMatch) {
          const basePath = pathMatch[1]
          const fileName = pathMatch[2]
          const fileMatch = fileName.match(/(\d{4}-\d{2}-\d{2})_page_(\d+)\.(jpg|jpeg|webp|png)/i)
          if (fileMatch) {
            const date = fileMatch[1]
            const extension = fileMatch[3]
            for (let i = 1; i <= flyer.total_pages; i++) {
              pages.push(`${basePath}${date}_page_${i}.${extension}`)
            }
          }
        }
      }
    }
    
    return {
      id: `${flyer.shop_name}-${flyer.offer_name}`,
      shopName: flyer.shop_name,
      offerName: flyer.offer_name,
      pages,
      expiryDate: flyer.expiry_date || undefined,
      isActive: flyer.is_active,
      totalPages: flyer.total_pages,
      thumbnail: flyer.thumbnail_url || undefined,
      birthtime: flyer.birthtime || undefined
    }
  })
}

async function getFilterStats(): Promise<{
  shops: string[]
  activeCount: number
  expiredCount: number
}> {
  const { data, error } = await supabase
    .from('flyers')
    .select('shop_name, expiry_date')
  
  if (error) {
    console.error('Error fetching filter stats:', error)
    return { shops: [], activeCount: 0, expiredCount: 0 }
  }
  
  const now = new Date()
  const shops = [...new Set((data || []).map(f => f.shop_name))]
  const activeCount = (data || []).filter(f => {
    if (!f.expiry_date) return true
    return new Date(f.expiry_date) > now
  }).length
  const expiredCount = (data || []).filter(f => {
    if (!f.expiry_date) return false
    return new Date(f.expiry_date) <= now
  }).length
  
  return { shops, activeCount, expiredCount }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    
    // Pagination parameters
    const page = parseInt(searchParams.get("page") || "1")
    const limit = parseInt(searchParams.get("limit") || "20")
    const offset = (page - 1) * limit
    
    // Filter parameters
    const shop = searchParams.get("shop")
    const isActive = searchParams.get("isActive")
    const search = searchParams.get("search")
    
    // Sort parameters
    const sortBy = searchParams.get("sortBy") || "date" // date, shop, name
    const sortOrder = searchParams.get("sortOrder") || "desc" // asc, desc
    
    console.log("🔍 Fetching flyers from Supabase with filters:", {
      page,
      limit,
      shop,
      isActive,
      search,
      sortBy,
      sortOrder
    })

    // Fetch flyers from Supabase (filters applied in query)
    const allFlyers = await fetchFlyersFromSupabase({
      shop: shop || undefined,
      isActive: isActive ? isActive === "true" : undefined,
      search: search || undefined,
      sortBy,
      sortOrder
    })
    
    // Apply pagination
    const total = allFlyers.length
    const totalPages = Math.ceil(total / limit)
    const paginatedFlyers = allFlyers.slice(offset, offset + limit)
    
    // Get filter metadata
    const filterStats = await getFilterStats()
    
    const response: FlyersResponse = {
      success: true,
      data: {
        flyers: paginatedFlyers,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        },
        filters: {
          shops: filterStats.shops,
          activeCount: filterStats.activeCount,
          expiredCount: filterStats.expiredCount
        }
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
    console.error("❌ Error in flyers API:", error)
    
    return NextResponse.json({
      success: false,
      error: "Failed to fetch flyers",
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
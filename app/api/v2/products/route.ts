import { NextRequest, NextResponse } from "next/server"
import { createClient } from '@supabase/supabase-js'

let productsCache: any[] | null = null
let cacheReady = false
let cacheTimestamp = 0
let isLoading = false
const CACHE_TTL_MS = 3600_000

const supabaseUrl = process.env.SUPABASE_URL || 'https://api.bigdealz.org'
const supabaseKey = 'sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz'
const supabase = createClient(supabaseUrl, supabaseKey)

async function loadProductsFromSupabase() {
  if (isLoading) {
    while (isLoading) await new Promise(r => setTimeout(r, 50))
    return
  }

  isLoading = true

  try {
    const allRows = []
    let from = 0
    const batchSize = 1000

    while (true) {
      const { data: rows, error } = await supabase
        .from('products')
        .select()
        .not("offer_price", "is", null)
        .range(from, from + batchSize - 1)

      if (error) throw error
      if (!rows?.length) break

      allRows.push(...rows)
      from += batchSize
      if (rows.length < batchSize) break
    }

    const freshProducts = allRows.map(row => ({
      product_name: row.product_name,
      brand: row.brand,
      offer_price: row.offer_price,
      before_price: row.before_price,
      category: row.category,
      specifictype: row.specifictype,
      description: row.description,
      generictype: row.generictype,
      quantity: row.quantity,
      unit: row.unit,
      specs: row.specs,
      expiry_date: row.expiry_date,
      image_path: row.image_path
    }))

    const existingKeys = new Set(
      (productsCache ?? []).map(p => p?.image_path ?? JSON.stringify(p))
    )
    console.log(freshProducts)
    let addedCount = 0
    for (const product of freshProducts) {
      const key = product?.image_path ?? JSON.stringify(product)
      if (!existingKeys.has(key)) {
        productsCache = productsCache ?? []
        productsCache.push(product)
        existingKeys.add(key)
        addedCount++
      }
    }

    if (addedCount > 0) {
      console.log(`➕ Added ${addedCount} new product(s) to cache (total: ${productsCache!.length})`)
    } else {
      console.log(`✅ Cache up to date — no new products (total: ${productsCache!.length})`)
    }

    cacheReady = true
    cacheTimestamp = Date.now()
  } finally {
    isLoading = false
  }
}

function isExpired(product: any): boolean {
  if (!product.expiry_date) return true
  const expiryDate = new Date(product.expiry_date)
  expiryDate.setHours(23, 59, 59, 999)
  return expiryDate < new Date()
}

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
    const productType = searchParams.get("product_type")
    const hasProductTypeParam = searchParams.has("product_type")
    const imagePathParam = searchParams.get("image_path")
    const imagePath = imagePathParam?.replace(/^"|"$/g, "")
    const minPrice = searchParams.get("minPrice") ? parseFloat(searchParams.get("minPrice")!) : null
    const maxPrice = searchParams.get("maxPrice") ? parseFloat(searchParams.get("maxPrice")!) : null
    const search = searchParams.get("search")
    const isPopular = searchParams.get("isPopular") === "true"
    const isFeatured = searchParams.get("isFeatured") === "true"
    const isHot = searchParams.get("isHot") === "true"
    const validOnly = searchParams.get("valid") === "true"

    // Sort parameters
    const sortBy = searchParams.get("sortBy") || "name"
    const sortOrder = searchParams.get("sortOrder") || "asc"

    // Load cache if stale
    const now = Date.now()
    const isCacheStale = !cacheReady || !productsCache || (now - cacheTimestamp) > CACHE_TTL_MS
    if (isCacheStale) await loadProductsFromSupabase()

    if (!cacheReady) {
      return NextResponse.json({ success: false, error: "Cache loading..." }, { status: 503 })
    }

    const allProducts = productsCache!
    let filteredProducts = productsCache!

    // Only filter expired products if validOnly=true
    if (validOnly) {
      filteredProducts = filteredProducts.filter(product => !isExpired(product))
    }

    // Exact image_path filter
    if (imagePath) {
      filteredProducts = filteredProducts.filter(product => product.image_path === imagePath)
    }

    // product_type filter (always applies expiry check)
    if (hasProductTypeParam && !productType) {
      filteredProducts = []
    } else if (productType) {
      filteredProducts = filteredProducts.filter(product =>
        typeof product.product_type === 'string' &&
        product.product_type.toLowerCase() === productType.toLowerCase()
      )
      filteredProducts = filteredProducts.filter(product => !isExpired(product))
    }

    // Category filter
    if (category) {
      filteredProducts = filteredProducts.filter(product =>
        product.category?.toLowerCase() === category.toLowerCase()
      )
    }

    // Brand filter
    if (brand) {
      filteredProducts = filteredProducts.filter(product =>
        product.brand?.toLowerCase() === brand.toLowerCase()
      )
    }

    // Price range filter
    filteredProducts = filteredProducts.filter(product => {
      const offerPrice = parseFloat(product.models?.[0]?.offer_price || 0)
      if (minPrice !== null && offerPrice < minPrice) return false
      if (maxPrice !== null && offerPrice > maxPrice) return false
      return true
    })

    // Search filter
    if (search) {
      const searchLower = search.toLowerCase()
      filteredProducts = filteredProducts.filter(product =>
        product.product_name?.toLowerCase().includes(searchLower) ||
        product.brand?.toLowerCase().includes(searchLower) ||
        product.category?.toLowerCase().includes(searchLower) ||
        (product.search || []).some((term: string) => term.toLowerCase().includes(searchLower))
      )
    }

    // Status filters
    filteredProducts = filteredProducts.filter(product => {
      if (isPopular && !product.is_popular) return false
      if (isFeatured && !product.is_featured) return false
      if (isHot && !product.is_hot) return false
      return true
    })

    // Sorting
    filteredProducts.sort((a, b) => {
      if (sortBy === "price") {
        const aValue = parseFloat(a.models?.[0]?.offer_price || 0)
        const bValue = parseFloat(b.models?.[0]?.offer_price || 0)
        return sortOrder === "desc" ? bValue - aValue : aValue - bValue
      }
      if (sortBy === "discount") {
        const aValue = a.models?.[0]?.before_price && a.models?.[0]?.offer_price
          ? ((a.models[0].before_price - a.models[0].offer_price) / a.models[0].before_price) * 100
          : 0
        const bValue = b.models?.[0]?.before_price && b.models?.[0]?.offer_price
          ? ((b.models[0].before_price - b.models[0].offer_price) / b.models[0].before_price) * 100
          : 0
        return sortOrder === "desc" ? bValue - aValue : aValue - bValue
      }
      const aName = typeof a.product_name === "string" ? a.product_name.toLowerCase() : ""
      const bName = typeof b.product_name === "string" ? b.product_name.toLowerCase() : ""
      return sortOrder === "desc" ? bName.localeCompare(aName) : aName.localeCompare(bName)
    })

    // Pagination
    const total = filteredProducts.length
    const totalPages = Math.ceil(total / limit)
    const paginatedProducts = filteredProducts.slice(offset, offset + limit)

    // Extract filter metadata from full unfiltered cache
    const categories = [...new Set(allProducts.map((p: any) => p.category).filter(Boolean))]
    const brands = [...new Set(allProducts.map((p: any) => p.brand).filter(Boolean))]
    const prices = allProducts.map((p: any) => parseFloat(p.models?.[0]?.offer_price)).filter((p: any) => !isNaN(p))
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
        "Cache-Control": "public, max-age=300",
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

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { image_path, product_name, category, product_type, models } = body

    console.log('📥 PATCH request received:', { image_path, product_name, category, product_type, models })

    if (!image_path) {
      return NextResponse.json(
        { success: false, error: 'image_path is required' },
        { status: 400, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" } }
      )
    }

    const { data: existingProduct, error: checkError } = await supabase
      .from('image_products')
      .select('*')
      .eq('image_path', image_path)
      .single()

    if (checkError || !existingProduct) {
      console.log('❌ Product not found:', image_path)
      return NextResponse.json(
        { success: false, error: 'Product not found with the provided image_path' },
        { status: 404, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" } }
      )
    }

    const existingJson = existingProduct.full_json || {}
    const updatedFullJson = {
      ...existingJson,
      product_name,
      category,
      product_type,
      models,
      image_path
    }

    const { data, error } = await supabase
      .from('image_products')
      .update({
        product_name,
        category,
        product_type,
        models: JSON.stringify(models),
        full_json: updatedFullJson
      })
      .eq('image_path', image_path)
      .select()
      .single()

    if (error) {
      console.error('❌ Supabase update error:', error)
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" } }
      )
    }

    console.log('✅ Product updated successfully:', data)
    return NextResponse.json(
      { success: true, data, message: 'Product updated successfully' },
      { status: 200, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" } }
    )
  } catch (error) {
    console.error('❌ Error in PATCH /products:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update product', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" } }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json()
    const { image_path } = body

    console.log('🗑️ DELETE request received:', { image_path })

    if (!image_path) {
      return NextResponse.json(
        { success: false, error: 'image_path is required' },
        { status: 400, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" } }
      )
    }

    const { error } = await supabase
      .from('image_products')
      .delete()
      .eq('image_path', image_path)

    if (error) {
      console.error('❌ Supabase delete error:', error)
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" } }
      )
    }

    console.log('✅ Product deleted successfully:', image_path)
    return NextResponse.json(
      { success: true, message: 'Product deleted successfully' },
      { status: 200, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" } }
    )
  } catch (error) {
    console.error('❌ Error in DELETE /products:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to delete product', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" } }
    )
  }
}

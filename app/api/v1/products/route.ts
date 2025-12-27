import { NextRequest, NextResponse } from "next/server"
import { createClient } from '@supabase/supabase-js'
// 👈 ADD THESE 5 LINES (after imports)
let productsCache: any[] | null = null
let cacheReady = false
let cacheTimestamp = 0
let isLoading = false
const CACHE_TTL_MS = 300_000 // 5 minutes

const supabaseUrl = process.env.SUPABASE_URL || 'https://api.bigdealz.org'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyAgCiAgICAicm9sZSI6ICJhbm9uIiwKICAgICJpc3MiOiAic3VwYWJhc2UtZGVtbyIsCiAgICAiaWF0IjogMTY0MTc2OTIwMCwKICAgICJleHAiOiAxNzk5NTM1NjAwCn0.dc_X5iR_VP_qT0zsiyj_I_OZ2T9FtRU2BBNWN8Bu4GE'
const supabase = createClient(supabaseUrl, supabaseKey)
// 👈 ADD THIS FUNCTION (same as predictions)
async function loadProductsFromSupabase() {
  if (isLoading) {
    while (isLoading) await new Promise(r => setTimeout(r, 50))
    return
  }
  
  isLoading = true
  productsCache = null
  cacheReady = false
  
  const allRows = []
  let from = 0
  const batchSize = 1000
  
  while (true) {
    const { data: rows, error } = await supabase
      .from('image_products')
      .select('full_json')
      .range(from, from + batchSize - 1)
    
    if (error) throw error
    if (!rows?.length) break
    
    allRows.push(...rows)
    from += batchSize
    if (rows.length < batchSize) break
  }
  
  productsCache = allRows.map(row => row.full_json)
  cacheReady = true
  cacheTimestamp = Date.now()
  console.log(`✅ Loaded ${productsCache.length} products (cache ready)`)
  isLoading = false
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

// Helper to fetch all rows in batches of 1000
async function fetchAllProductsFromSupabase() {
  const allRows = [];
  let from = 0;
  const batchSize = 1000;
  let keepGoing = true;

  while (keepGoing) {
    const { data: rows, error } = await supabase
      .from('image_products')
      .select('full_json')
      .range(from, from + batchSize - 1);

    if (error) throw error;
    if (!rows || rows.length === 0) break;

    allRows.push(...rows);
    if (rows.length < batchSize) {
      keepGoing = false;
    } else {
      from += batchSize;
    }
  }
  return allRows;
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
    const imagePath = imagePathParam?.replace(/^"|"$/g, "") // strip encoded quotes
    const minPrice = searchParams.get("minPrice") ? parseFloat(searchParams.get("minPrice")!) : null
    const maxPrice = searchParams.get("maxPrice") ? parseFloat(searchParams.get("maxPrice")!) : null
    const search = searchParams.get("search")
    const isPopular = searchParams.get("isPopular") === "true"
    const isFeatured = searchParams.get("isFeatured") === "true"
    const isHot = searchParams.get("isHot") === "true"
    const validOnly = searchParams.get("valid") === "true"

    // Sort parameters
    const sortBy = searchParams.get("sortBy") || "name" // name, price, discount, date
    const sortOrder = searchParams.get("sortOrder") || "asc" // asc, desc

    // Fetch all products from Supabase (auto-paging)
    const now = Date.now()
    const isCacheStale = !cacheReady || !productsCache || (now - cacheTimestamp) > CACHE_TTL_MS
    if (isCacheStale) await loadProductsFromSupabase()
    
    if (!cacheReady) {
      return NextResponse.json({ success: false, error: "Cache loading..." }, { status: 503 })
    }
    

    const allProducts = productsCache!;

    // If validOnly, filter out expired products (based on Qatar time, using expiry date from image_path)
    let filteredProducts = productsCache!;
    if (validOnly) {
      filteredProducts = filteredProducts.filter(product => {
        // Extract expiry date from image_path (filename)
        const imagePath = product.image_path || '';
        const filename = imagePath.split('/').pop() || '';
        const dateMatch = filename.match(/(\d{4}-\d{2}-\d{2})/);
        if (!dateMatch) return false;
        const expiryDateStr = dateMatch[1];
        let expiryDate;
        try {
          expiryDate = new Date(expiryDateStr + 'T23:59:59+03:00'); // End of day Qatar time
          if (isNaN(expiryDate.getTime())) return false;
        } catch {
          return false;
        }
        const nowQatar = new Date(Date.now() + 3 * 60 * 60 * 1000);
        return expiryDate >= nowQatar;
      });
    }

    // Exact image_path filter (after validity check to keep logic consistent)
    if (imagePath) {
      filteredProducts = filteredProducts.filter(product => product.image_path === imagePath)
    }

    // Apply filters
    // If product_type parameter exists but is empty, return no products
    if (hasProductTypeParam && !productType) {
      filteredProducts = [];
    } else if (productType) {
      // Step 1: Filter by product_type (case-insensitive, exact match)
      filteredProducts = filteredProducts.filter(product =>
        typeof product.product_type === 'string' && product.product_type.toLowerCase() === productType.toLowerCase()
      );
      
      // Step 2: Filter by expiry date in filename only, with logging
      filteredProducts = filteredProducts.filter(product => {
        const imagePath = product.image_path || '';
        const filename = imagePath.split('/').pop() || '';
        const dateMatch = filename.match(/(\d{4}-\d{2}-\d{2})/);
        if (!dateMatch) {
          console.log(`[EXPIRY CHECK] Exclude: '${product.product_name}' | filename: '${filename}' - No date found in filename`);
          return false;
        }
        const expiryDateStr = dateMatch[1];
        let expiryDate;
        try {
          expiryDate = new Date(expiryDateStr + 'T23:59:59+03:00'); // End of day Qatar time
          if (isNaN(expiryDate.getTime())) {
            console.log(`[EXPIRY CHECK] Exclude: '${product.product_name}' | filename: '${filename}' - Invalid extracted expiryDate: ${expiryDateStr}`);
            return false;
          }
        } catch {
          console.log(`[EXPIRY CHECK] Exclude: '${product.product_name}' | filename: '${filename}' - Error parsing extracted expiryDate: ${expiryDateStr}`);
          return false;
        }
        const nowQatar = new Date(Date.now() + 3 * 60 * 60 * 1000);
        if (expiryDate < nowQatar) {
          console.log(`[EXPIRY CHECK] Exclude: '${product.product_name}' | filename: '${filename}' - Expired. extracted expiryDate: ${expiryDate.toISOString()}, nowQatar: ${nowQatar.toISOString()}`);
          return false;
        } else {
          console.log(`[EXPIRY CHECK] Include: '${product.product_name}' | filename: '${filename}' - Active. extracted expiryDate: ${expiryDate.toISOString()}, nowQatar: ${nowQatar.toISOString()}`);
          return true;
        }
      });
    }

      // Category filter
    if (category) {
      filteredProducts = filteredProducts.filter(product =>
        product.category?.toLowerCase() === category.toLowerCase()
      );
      }
      // Brand filter
    if (brand) {
      filteredProducts = filteredProducts.filter(product =>
        product.brand?.toLowerCase() === brand.toLowerCase()
      );
      }
      // Price range filter
    filteredProducts = filteredProducts.filter(product => {
      const offerPrice = parseFloat(product.models?.[0]?.offer_price || 0)
      if (minPrice !== null && offerPrice < minPrice) {
        return false
      }
      if (maxPrice !== null && offerPrice > maxPrice) {
        return false
      }
      return true;
    });
      // Search filter
      if (search) {
        const searchLower = search.toLowerCase()
      filteredProducts = filteredProducts.filter(product =>
          product.product_name?.toLowerCase().includes(searchLower) ||
          product.brand?.toLowerCase().includes(searchLower) ||
          product.category?.toLowerCase().includes(searchLower) ||
          (product.search || []).some((term: string) => term.toLowerCase().includes(searchLower))
      );
      }
      // Status filters
    filteredProducts = filteredProducts.filter(product => {
      if (isPopular && !product.is_popular) return false
      if (isFeatured && !product.is_featured) return false
      if (isHot && !product.is_hot) return false
      return true
    });

    // Apply sorting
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
      // Default: sort by name (string, localeCompare)
      const aName = typeof a.product_name === "string" ? a.product_name.toLowerCase() : ""
      const bName = typeof b.product_name === "string" ? b.product_name.toLowerCase() : ""
      return sortOrder === "desc"
        ? bName.localeCompare(aName)
        : aName.localeCompare(bName)
    })

    // Apply pagination
    const total = filteredProducts.length
    const totalPages = Math.ceil(total / limit)
    const paginatedProducts = filteredProducts.slice(offset, offset + limit)

    // Extract unique categories and brands for filters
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

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { image_path, product_name, category, product_type, models } = body;

    console.log('📥 PATCH request received:', { image_path, product_name, category, product_type, models });

    if (!image_path) {
      return NextResponse.json(
        { 
          success: false,
          error: 'image_path is required' 
        },
        { 
          status: 400,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type, Authorization"
          }
        }
      );
    }

    // First, check if the product exists
    const { data: existingProduct, error: checkError } = await supabase
      .from('image_products')
      .select('*')
      .eq('image_path', image_path)
      .single();

    if (checkError || !existingProduct) {
      console.log('❌ Product not found:', image_path);
      return NextResponse.json(
        { 
          success: false,
          error: 'Product not found with the provided image_path' 
        },
        { 
          status: 404,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type, Authorization"
          }
        }
      );
    }

    // Parse existing full_json and merge with new data
    const existingJson = existingProduct.full_json || {};
    const updatedFullJson = {
      ...existingJson,
      product_name,
      category,
      product_type,
      models,
      image_path
    };

    // Update the product in Supabase
    const { data, error } = await supabase
      .from('image_products')
      .update({
        product_name,
        category,
        product_type,
        models: JSON.stringify(models), // Store models as JSON string
        full_json: updatedFullJson
      })
      .eq('image_path', image_path)
      .select()
      .single();

    if (error) {
      console.error('❌ Supabase update error:', error);
      return NextResponse.json(
        { 
          success: false,
          error: error.message 
        },
        { 
          status: 500,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type, Authorization"
          }
        }
      );
    }

    console.log('✅ Product updated successfully:', data);

    return NextResponse.json(
      {
        success: true,
        data,
        message: 'Product updated successfully'
      },
      {
        status: 200,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization"
        }
      }
    );
  } catch (error) {
    console.error('❌ Error in PATCH /products:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to update product',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      {
        status: 500,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization"
        }
      }
    );
  }
}

// Handle product deletion
export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { image_path } = body;

    console.log('🗑️ DELETE request received:', { image_path });

    if (!image_path) {
      return NextResponse.json(
        { 
          success: false,
          error: 'image_path is required' 
        },
        { 
          status: 400,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type, Authorization"
          }
        }
      );
    }

    // Delete the product from Supabase
    const { error } = await supabase
      .from('image_products')
      .delete()
      .eq('image_path', image_path);

    if (error) {
      console.error('❌ Supabase delete error:', error);
      return NextResponse.json(
        { 
          success: false,
          error: error.message 
        },
        { 
          status: 500,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type, Authorization"
          }
        }
      );
    }

    console.log('✅ Product deleted successfully:', image_path);

    return NextResponse.json(
      {
        success: true,
        message: 'Product deleted successfully'
      },
      {
        status: 200,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization"
        }
      }
    );
  } catch (error) {
    console.error('❌ Error in DELETE /products:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to delete product',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      {
        status: 500,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization"
        }
      }
    );
  }
}


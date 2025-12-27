export interface Offer {
  id: string
  title: string
  description: string
  image: string
  discount: string
  originalPrice?: number
  discountedPrice?: number
  brand: string
  category: string
  expiryDate: string
  isPopular?: boolean
  isFeatured?: boolean
  isHot?: boolean
  isHidden?: boolean
  location: string
  terms: string[]
  capacity?: string
  searchTerms?: string[]
  imagePath?: string
  offerName?: string
  modelNumber?: string
  productType?: string
}

export interface Brand {
  id: string
  name: string
  logo: string
  category: string
  offersCount: number
}

export interface Category {
  id: string
  name: string
  icon: string
  offersCount: number
}

// JSONL data interface
interface ProductModel {
  before_price: number | null
  offer_price: number
  capacity: string
  model_number: string
}

interface ProductData {
  product_name: string
  product_type: string
  category: string
  models: ProductModel[]
  image_path: string
  is_popular?: boolean
  is_featured?: boolean
  is_hot?: boolean
  is_hidden?: boolean
  search?: string[]
}

// Global cache variables
let offersCache: Offer[] | null = null
let cacheTimestamp = 0
const CACHE_DURATION = 5 * 60 * 1000 // 5 minutes
let isLoading = false
let loadingPromise: Promise<Offer[]> | null = null

// Helper function to safely parse number from string or number
function parsePrice(value: any): number | null {
  if (value === null || value === undefined || value === "") {
    return null
  }

  if (typeof value === "number") {
    return isNaN(value) ? null : value
  }

  if (typeof value === "string") {
    // Remove any currency symbols, commas, and whitespace
    const cleanValue = value.replace(/[^\d.-]/g, "")
    const parsed = Number.parseFloat(cleanValue)
    return isNaN(parsed) ? null : parsed
  }

  return null
}

// Helper function to calculate discount from prices
function calculateDiscountFromPrices(originalPrice: number | null | undefined, discountedPrice: number): string {
  if (!originalPrice) {
    return "Special"
  }

  const discount = ((originalPrice - discountedPrice) / originalPrice) * 100
  return `${discount.toFixed(0)}%`
}

// Helper function to extract brand from image path
function extractBrandFromImagePath(imagePath: string): string {
  if (!imagePath) return "Local Store"

  try {
    // Split the path by both forward and backward slashes
    const pathParts = imagePath.split(/[\\/]/)

    // Find the index of the d4d_images_webp folder
    const webpIndex = pathParts.findIndex((part) => part.toLowerCase().includes("d4d_images_webp"))

    // The brand should be the next folder after d4d_images_webp
    if (webpIndex !== -1 && webpIndex + 1 < pathParts.length) {
      const brandName = pathParts[webpIndex + 1]

      // Clean up the brand name - replace underscores with spaces and proper case
      return brandName
        .replace(/_/g, " ")
        .split(" ")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(" ")
    }

    // Fallback: try to find known brand names in the path
    const knownBrands = [
      "al meera",
      "carrefour",
      "lulu",
      "spar",
      "family food centre",
      "samsung",
      "lg",
      "sony",
      "toshiba",
      "panasonic",
      "philips",
      "tcl",
      "hisense",
      "apple",
      "heinz",
      "puck",
      "nestle",
    ]

    for (const part of pathParts) {
      const lowerPart = part.toLowerCase().replace(/_/g, " ")
      const matchedBrand = knownBrands.find((brand) => lowerPart.includes(brand))
      if (matchedBrand) {
        return matchedBrand
          .split(" ")
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
          .join(" ")
      }
    }
  } catch (error) {
    console.warn("Could not parse brand from image path:", imagePath, error)
  }

  return "Local Store"
}

// Helper function to extract offer name from image path
function extractOfferNameFromImagePath(imagePath: string): string | undefined {
  const parts = imagePath.split("/")
  if (parts.length > 2) {
    const filename = parts[parts.length - 1] // Get the filename
    const offerName = filename.split(".")[0].replace(/_/g, " ") // Remove extension and replace underscores
    return offerName
  }
  return undefined
}

// Helper function to generate offer image path from imagePath
// Helper function to generate offer image path from imagePath
function getOfferImagePath(offer: { imagePath?: string, brand: string, category: string, title: string }): string {
  if (!offer.imagePath) {
    console.log("No imagePath found for offer:", offer.title)
    return "/placeholder.svg?height=300&width=400"
  }

  console.log("Original imagePath:", offer.imagePath)

  const pathParts = offer.imagePath.split(/[\\/]/)
  console.log("Path parts:", pathParts)

  // Find "d4d_images_webp" folder
  const webpIndex = pathParts.findIndex(part => part.toLowerCase().includes("d4d_images_webp"))
  
  if (webpIndex !== -1 && webpIndex + 2 < pathParts.length) {
    const shop = pathParts[webpIndex + 1]
    const offerName = pathParts[webpIndex + 2]
    
    // Check if this is already a cropped item path
    const isCroppedItem = pathParts.some(part => part.toLowerCase() === "cropped_items")
    
    if (isCroppedItem) {
      // If it's already a cropped item path, use it directly
      const fileName = pathParts[pathParts.length - 1]
      const resultPath = `/images/${shop}/${offerName}/cropped_items/${fileName}`
      console.log("Using existing cropped item path:", resultPath)
      return resultPath
    } else {
      // Otherwise, convert page path to cropped item path
      const fileName = pathParts[pathParts.length - 1]
      const croppedFileName = fileName.replace(/\.webp$/, "_item_1.webp") // Default to item_1
      const resultPath = `/images/${shop}/${offerName}/cropped_items/${croppedFileName}`
      console.log("Generated cropped item path:", resultPath)
      return resultPath
    }
  }

  // Fallback path
  if (offer.brand && offer.category) {
    const fallbackPath = `/images/${offer.brand}/${offer.category}/cropped_items/default_item_1.webp`
    console.log("Fallback path:", fallbackPath)
    return fallbackPath
  }

  console.log("Could not generate offer image path")
  return "/placeholder.svg?height=300&width=400"
}

// Helper function to convert image path to web path
function convertImagePathToWebPath(imagePath: string): string {
  return `/${imagePath}`
}

// Helper function to generate a random future date
function getRandomFutureDate(): string {
  const now = new Date()
  const future = new Date(now.getTime() + Math.random() * 30 * 24 * 60 * 60 * 1000) // Up to 30 days in the future
  return future.toISOString().split("T")[0] // Returns YYYY-MM-DD
}

// Function to check if cache is valid
function isCacheValid(): boolean {
  return offersCache !== null && Date.now() - cacheTimestamp < CACHE_DURATION
}

// Function to fetch data from JSONL file - EXPORTED for compatibility
export async function fetchLocalJSONLData(forceRefresh = false): Promise<Offer[]> {
  return await fetchJSONLData(forceRefresh)
}

// Function to fetch data from JSONL file with caching
export async function fetchJSONLData(forceRefresh = false): Promise<Offer[]> {
  // Return cached data if valid and not forcing refresh
  if (!forceRefresh && isCacheValid() && offersCache) {
    console.log("🚀 Returning cached data")
    return offersCache
  }

  // If already loading, return the existing promise
  if (isLoading && loadingPromise) {
    console.log("⏳ Already loading, waiting for existing request...")
    return loadingPromise
  }

  // Start loading
  isLoading = true
  loadingPromise = performDataFetch()

  try {
    const result = await loadingPromise
    return result
  } finally {
    isLoading = false
    loadingPromise = null
  }
}

async function performDataFetch(): Promise<Offer[]> {
  try {
    console.log("🔄 Fetching fresh JSONL data from server...")

    // Add cache busting parameter
    const cacheBuster = Date.now() + Math.random()
    const response = await fetch(`/api/data/products?v=${cacheBuster}`, {
      method: "GET",
      headers: {
        "Content-Type": "text/plain",
        "Cache-Control": "no-cache, no-store, must-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
      cache: "no-store",
    })

    console.log("📡 Response status:", response.status)

    if (!response.ok) {
      console.log("❌ JSONL file not found, initializing...")
      await initializeJSONLFile()

      // Try again after initialization
      const retryResponse = await fetch(`/api/data/products?v=${Date.now()}`, {
        method: "GET",
        headers: {
          "Content-Type": "text/plain",
          "Cache-Control": "no-cache",
        },
        cache: "no-store",
      })

      if (!retryResponse.ok) {
        throw new Error("Failed to fetch JSONL file even after initialization")
      }

      const retryText = await retryResponse.text()
      const offers = parseJSONLToOffers(retryText)

      // Cache the result
      offersCache = offers
      cacheTimestamp = Date.now()

      return offers
    }

    const jsonlText = await response.text()
    console.log("📄 Response text length:", jsonlText.length)

    // Check if we got HTML instead of JSONL
    if (jsonlText.trim().startsWith("<!DOCTYPE") || jsonlText.trim().startsWith("<html")) {
      console.log("❌ Received HTML instead of JSONL, initializing file...")
      await initializeJSONLFile()
      const offers = parseJSONLToOffers("")

      // Cache the result
      offersCache = offers
      cacheTimestamp = Date.now()

      return offers
    }

    const offers = parseJSONLToOffers(jsonlText)

    // Cache the result
    offersCache = offers
    cacheTimestamp = Date.now()

    console.log(`✅ Data cached successfully with ${offers.length} offers`)

    return offers
  } catch (error) {
    console.error("💥 Error fetching JSONL data:", error)
    console.log("🔄 Using cached data as fallback...")

    // Return cached data if available, even if expired
    if (offersCache) {
      return offersCache
    }

    return []
  }
}

// Function to initialize JSONL file if it doesn't exist
export async function initializeJSONLFile(): Promise<void> {
  try {
    console.log("🔧 Initializing JSONL file...")

    const response = await fetch("/api/admin/jsonl/initialize", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    })

    if (!response.ok) {
      throw new Error(`Failed to initialize JSONL file: ${response.status}`)
    }

    const result = await response.json()
    console.log("✅ JSONL file initialized:", result.message)
  } catch (error) {
    console.error("❌ Failed to initialize JSONL file:", error)
  }
}

// Function to parse JSONL text to offers
function parseJSONLToOffers(jsonlText: string): Offer[] {
  if (!jsonlText.trim()) {
    console.log("📭 JSONL file is empty")
    return []
  }

  const lines = jsonlText.split("\n").filter((line) => line.trim())
  console.log(`📊 Found ${lines.length} lines in JSONL file`)

  if (lines.length === 0) {
    return []
  }

  const offers: Offer[] = []

  lines.forEach((line, lineIndex) => {
    try {
      const productData: ProductData = JSON.parse(line)

      if (!productData.product_name) {
        console.warn(`⚠️ Line ${lineIndex + 1}: Missing product_name, skipping...`)
        return
      }

      const brandFromPath = extractBrandFromImagePath(productData.image_path)
      const offerNameFromPath = extractOfferNameFromImagePath(productData.image_path)

      if (!productData.models || !Array.isArray(productData.models)) {
        console.warn(`⚠️ Product ${productData.product_name} has no valid models array, skipping...`)
        return
      }

      productData.models.forEach((model, modelIndex) => {
        if (!model) {
          console.warn(
            `⚠️ Product ${productData.product_name} at model index ${modelIndex}: Model is null/undefined, skipping...`,
          )
          return
        }

        const offerPrice = parsePrice(model.offer_price)
        if (offerPrice === null || offerPrice <= 0) {
          console.warn(
            `⚠️ Product ${productData.product_name} at model index ${modelIndex}: Invalid offer_price (${model.offer_price}), skipping...`,
          )
          return
        }

        const beforePrice = parsePrice(model.before_price)

        // Create a temporary offer object to use for image path generation
        const tempOffer = {
          imagePath: productData.image_path,
          brand: brandFromPath || "Local Store",
          category: productData.category,
          title: `${productData.product_name}${model.model_number ? ` - ${model.model_number}` : ""}`
        }

        const offer: Offer = {
          id: `jsonl-${lineIndex}-${modelIndex}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          title: `${productData.product_name}${model.model_number ? ` - ${model.model_number}` : ""}`,
          description: `${productData.product_name}${model.capacity ? ` - ${model.capacity}` : ""}${
            offerNameFromPath ? ` (${offerNameFromPath})` : ""
          }`,
          image: getOfferImagePath(tempOffer), // Use the helper function here
          discount: calculateDiscountFromPrices(beforePrice, offerPrice),
          originalPrice: beforePrice || undefined,
          discountedPrice: offerPrice,
          brand: brandFromPath || "Local Store",
          category: productData.category,
          expiryDate: getRandomFutureDate(),
          isPopular: productData.is_popular !== undefined ? productData.is_popular : Math.random() > 0.8,
          isFeatured: productData.is_featured !== undefined ? productData.is_featured : Math.random() > 0.8,
          isHot: productData.is_hot !== undefined ? productData.is_hot : Math.random() > 0.7,
          isHidden: productData.is_hidden !== undefined ? productData.is_hidden : false,
          location: "Doha, Qatar",
          terms: ["Valid while stocks last", "Terms and conditions apply", "Cannot be combined with other offers"],
          capacity: model.capacity || undefined,
          searchTerms: [productData.product_name, productData.product_type, ...(productData.search || [])],
          imagePath: productData.image_path,
          offerName: offerNameFromPath,
          modelNumber: model.model_number || undefined,
          productType: productData.product_type,
        }

        offers.push(offer)
      })
    } catch (parseError) {
      console.error(`💥 Error parsing line ${lineIndex + 1}:`, parseError)
      console.error("Problematic line:", line.substring(0, 100) + "...")
    }
  })

  console.log(`🎉 Successfully parsed ${offers.length} offers from JSONL file`)

  // Filter out hidden offers for regular users (admin will see all)
  const visibleOffers = offers.filter((offer) => !offer.isHidden)
  return visibleOffers
}

// Main function to get all offers - NO GOOGLE SHEETS
export async function fetchGoogleSheetsData(forceRefresh = false): Promise<Offer[]> {
  return await fetchJSONLData(forceRefresh)
}

// Function to force clear all caches - EXPORTED for compatibility
export function clearAllCaches() {
  console.log("🧹 Clearing all caches...")

  // Clear in-memory cache
  offersCache = null
  cacheTimestamp = 0

  // Clear localStorage
  if (typeof window !== "undefined") {
    localStorage.removeItem("productsCache")
    localStorage.removeItem("productsCacheTimestamp")
    localStorage.removeItem("admin_offers_cache")
    localStorage.removeItem("admin_offers_timestamp")
  }

  // Clear browser cache if available
  if (typeof window !== "undefined" && "caches" in window) {
    caches.keys().then((names) => {
      names.forEach((name) => {
        console.log(`🗑️ Clearing cache: ${name}`)
        caches.delete(name)
      })
    })
  }

  console.log("✅ All caches cleared!")
}

// Function to get cached data synchronously (for immediate UI updates)
export function getCachedOffers(): Offer[] | null {
  return isCacheValid() ? offersCache : null
}

// Function to preload data (can be called on app startup)
export async function preloadData(): Promise<void> {
  if (!isCacheValid()) {
    console.log("🚀 Preloading data...")
    await fetchJSONLData()
  }
}

// Static categories data
export const categories: Category[] = [
  { id: "1", name: "Dairy", icon: "🥛", offersCount: 45 },
  { id: "2", name: "Groceries", icon: "🛒", offersCount: 32 },
  { id: "3", name: "Food & Beverages", icon: "🍽️", offersCount: 28 },
  { id: "4", name: "Sweets & Snacks", icon: "🍫", offersCount: 19 },
  { id: "5", name: "Baking", icon: "🧁", offersCount: 23 },
  { id: "6", name: "Canned Goods", icon: "🥫", offersCount: 15 },
  { id: "7", name: "Beverages", icon: "☕", offersCount: 12 },
  { id: "8", name: "Electronics", icon: "📺", offersCount: 25 },
  { id: "9", name: "Home & Kitchen", icon: "🏠", offersCount: 18 },
  { id: "10", name: "Other", icon: "📦", offersCount: 10 },
]

// Export brands as a static array for immediate use, and keep getBrands for dynamic loading
export const brands: Brand[] = [
  { id: "1", name: "SPAR", logo: "/placeholder.svg?height=60&width=120", category: "Groceries", offersCount: 8 },
  { id: "2", name: "Carrefour", logo: "/placeholder.svg?height=60&width=120", category: "Groceries", offersCount: 5 },
  { id: "3", name: "Lulu", logo: "/placeholder.svg?height=60&width=120", category: "Groceries", offersCount: 6 },
  {
    id: "4",
    name: "Al Meera",
    logo: "/placeholder.svg?height=60&width=120",
    category: "Groceries",
    offersCount: 4,
  },
  {
    id: "5",
    name: "Family Food Centre",
    logo: "/placeholder.svg?height=60&width=120",
    category: "Groceries",
    offersCount: 3,
  },
  {
    id: "6",
    name: "TOSHIBA",
    logo: "/placeholder.svg?height=60&width=120",
    category: "Electronics",
    offersCount: 2,
  },
  {
    id: "7",
    name: "SAMSUNG",
    logo: "/placeholder.svg?height=60&width=120",
    category: "Electronics",
    offersCount: 3,
  },
  {
    id: "8",
    name: "APPLE",
    logo: "/placeholder.svg?height=60&width=120",
    category: "Electronics",
    offersCount: 2,
  },
  {
    id: "9",
    name: "HEINZ",
    logo: "/placeholder.svg?height=60&width=120",
    category: "Groceries",
    offersCount: 2,
  },
  {
    id: "10",
    name: "PUCK",
    logo: "/placeholder.svg?height=60&width=120",
    category: "Dairy",
    offersCount: 1,
  },
]

// Generate brands from offers data
export async function getBrands(): Promise<Brand[]> {
  try {
    const offers = await fetchJSONLData()
    const brandMap = new Map<string, Brand>()

    offers.forEach((offer) => {
      if (!brandMap.has(offer.brand)) {
        brandMap.set(offer.brand, {
          id: offer.brand.toLowerCase().replace(/\s+/g, "-"),
          name: offer.brand,
          logo: "/placeholder.svg?height=60&width=120",
          category: offer.category,
          offersCount: 0,
        })
      }
      brandMap.get(offer.brand)!.offersCount++
    })

    return Array.from(brandMap.values())
  } catch (error) {
    console.error("Error generating brands:", error)
    return brands // Return static brands as fallback
  }
}

// Cities export - FIXED
export const cities = [
  "Doha",
  "Al Rayyan",
  "Al Wakra",
  "Al Khor",
  "Al Shamal",
  "Al-Shahaniya",
  "Umm Salal",
  "Al Daayen",
]
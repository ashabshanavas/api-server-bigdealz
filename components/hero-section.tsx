"use client"

import type React from "react"

import { Button } from "@/components/ui/button"
import { useLanguage } from "@/components/language-provider"
import {
  Shield,
  Cpu,
  Search,
  ListChecks,
  Sparkles,
  ArrowRight,
  Target,
  Star,
  Trophy,
  Clock,
  Users,
  Zap,
  MapPin,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Move,
  X,
  Package,
  Tag,
  Calendar,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { useState, useEffect, useRef } from "react"
import { fetchJSONLData, type Offer } from "@/lib/data"
import { Badge } from "@/components/ui/badge"
import type { ProductModel } from "@/lib/types"

interface Flyer {
  id: string
  shopName: string
  offerName: string
  pages: string[]
}

interface ProductDetails {
  product_name: string
  search: string[]
  models: ProductModel[]
  image_path: string
  item_path: string
  confidence: number
  bbox: any
  product_type: string | null
}

function LivePriceTicker({ onFlyerClick }: { onFlyerClick?: (product: Offer) => void }) {
  const router = useRouter()
  const [currentProductIndex, setCurrentProductIndex] = useState(0)
  const [products, setProducts] = useState<Offer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isSpinning, setIsSpinning] = useState(false)
  const [priceDigits, setPriceDigits] = useState(["0", ".", "0", "0"])

  // Keep as fallback only if brand is not available in JSONL
  const fallbackShopNames = [
    "Al Meera",
    "Lulu",
    "Carrefour",
    "Family Food",
    "Safari",
    "Monoprix",
    "Giant Store",
    "Spinneys",
  ]

  useEffect(() => {
    const loadProducts = async () => {
      try {
        // Force fetch from JSONL only - no fallback to other sources
        const data = await fetchJSONLData()
        console.log("🔍 LivePriceTicker: Loaded products from JSONL:", data.length)

        if (!data || data.length === 0) {
          console.warn("⚠️ LivePriceTicker: No products found in JSONL file")
          setLoading(false)
          return
        }

        const validProducts = data
          .filter((product) => {
            // Check for valid discounted price (this is the offer price from JSONL)
            const hasValidOfferPrice = product.discountedPrice && product.discountedPrice > 0
            if (!hasValidOfferPrice) {
              console.log(
                `⚠️ Filtering out product with invalid offer price: ${product.title} - Price: ${product.discountedPrice}`,
              )
            } else {
              console.log(`✅ Valid product: ${product.title} - Offer Price: QAR ${product.discountedPrice}`)
            }
            return hasValidOfferPrice
          })
          .sort((a, b) => (a.discountedPrice || 0) - (b.discountedPrice || 0))
          .slice(0, 15) // Increased to show more variety
          .map((product, index) => {
            // Log the actual JSONL data being used
            console.log(`📊 Product ${index + 1}:`, {
              title: product.title,
              offerPrice: product.discountedPrice,
              originalPrice: product.originalPrice,
              brand: product.brand,
              discount: product.discount,
              capacity: product.capacity,
              modelNumber: product.modelNumber,
            })

            return {
              ...product,
              // Use existing brand from JSONL or assign from fallback list
              location: product.brand || fallbackShopNames[index % fallbackShopNames.length],
            }
          })

        console.log("✅ LivePriceTicker: Valid products after filtering and sorting:", validProducts.length)
        console.log("💰 Price range:", {
          lowest: validProducts[0]?.discountedPrice,
          highest: validProducts[validProducts.length - 1]?.discountedPrice,
        })

        setProducts(validProducts)
        setLoading(false)

        if (validProducts.length > 0) {
          const firstProduct = validProducts[0]
          // Use the actual offer price from JSONL (discountedPrice field)
          const offerPrice = firstProduct.discountedPrice?.toFixed(2) || "0.00"
          setPriceDigits(parsePrice(offerPrice))
          console.log(`🎯 LivePriceTicker: Starting with product: ${firstProduct.title}`)
          console.log(`💵 Starting offer price: QAR ${offerPrice}`)
          console.log(`🏪 Store: ${firstProduct.location}`)
          if (firstProduct.originalPrice) {
            console.log(`💸 Original price: QAR ${firstProduct.originalPrice}`)
            console.log(`💰 Savings: QAR ${(firstProduct.originalPrice - firstProduct.discountedPrice!).toFixed(2)}`)
          }
        }
      } catch (error) {
        console.error("💥 LivePriceTicker: Error loading JSONL data:", error)
        setLoading(false)
        // Don't set any fallback data - keep empty if JSONL fails
      }
    }

    loadProducts()
  }, [])

  const parsePrice = (price: string) => {
    const digits = []
    const parts = price.split(".")
    const wholePart = parts[0]
    const decimalPart = parts[1] || "00"

    for (let i = 0; i < wholePart.length; i++) {
      digits.push(wholePart[i])
    }
    digits.push(".")
    digits.push(decimalPart[0] || "0")
    digits.push(decimalPart[1] || "0")

    return digits
  }

  useEffect(() => {
    if (products.length === 0) return

    console.log("🔄 LivePriceTicker: Starting price rotation with", products.length, "JSONL products")

    const interval = setInterval(() => {
      setIsSpinning(true)

      setTimeout(() => {
        const nextIndex = (currentProductIndex + 1) % products.length
        setCurrentProductIndex(nextIndex)
        const nextProduct = products[nextIndex]

        console.log(`🎰 LivePriceTicker: Rotating to product ${nextIndex + 1}/${products.length}:`)
        console.log(`📦 Product: ${nextProduct.title}`)
        console.log(`💵 Offer Price: QAR ${nextProduct.discountedPrice}`)
        console.log(`🏪 Store: ${nextProduct.location}`)
        console.log(`🏷️ Discount: ${nextProduct.discount || "No discount info"}`)

        if (nextProduct.originalPrice) {
          console.log(`💸 Original Price: QAR ${nextProduct.originalPrice}`)
          const savings = nextProduct.originalPrice - nextProduct.discountedPrice!
          console.log(`💰 You Save: QAR ${savings.toFixed(2)}`)
        }

        if (nextProduct.discountedPrice) {
          // Use the actual offer price from JSONL
          const offerPrice = nextProduct.discountedPrice.toFixed(2)
          setPriceDigits(parsePrice(offerPrice))
          console.log(`🎯 Displaying offer price: QAR ${offerPrice}`)
        }

        setTimeout(() => {
          setIsSpinning(false)
        }, 600)
      }, 400)
    }, 3500)

    return () => clearInterval(interval)
  }, [currentProductIndex, products])

  const handlePriceTickerClick = () => {
    console.log("🖱️ LivePriceTicker: Price ticker clicked!")

    const currentProduct = products[currentProductIndex]
    console.log("📦 LivePriceTicker: Current product:", currentProduct?.title)

    if (!currentProduct) {
      console.warn("⚠️ LivePriceTicker: No current product")
      return
    }

    if (!onFlyerClick) {
      console.warn("⚠️ LivePriceTicker: No onFlyerClick handler provided")
      return
    }

    // Pass the entire product object instead of extracted data
    onFlyerClick(currentProduct)
  }

  if (loading || products.length === 0) {
    return (
      <div className="flex items-center gap-2 text-cyan-300 animate-pulse p-2">
        <div className="w-2 h-2 bg-cyan-400 rounded-full animate-ping"></div>
        <span className="text-xs">Loading prices...</span>
      </div>
    )
  }

  const currentProduct = products[currentProductIndex]
  // Find the lowest offer price from JSONL data
  const isLowestPrice = currentProduct.discountedPrice === Math.min(...products.map((p) => p.discountedPrice || 0))

  // Pad digits to ensure consistent display
  const displayDigits = [...priceDigits]
  while (displayDigits.length < 5) {
    displayDigits.unshift("0")
  }
  if (displayDigits.length > 6) {
    displayDigits.splice(6)
  }

  return (
    <div className="p-2 space-y-2 cursor-pointer" onClick={handlePriceTickerClick}>
      {/* Compact Product Name */}
      <div className="text-center">
        <div
          className={`text-xl font-medium transition-all duration-500 ${
            isSpinning ? "text-cyan-400 blur-sm animate-pulse" : "text-cyan-300"
          }`}
        >
          {isSpinning
            ? "🔍 Scanning..."
            : currentProduct.title.length > 20
              ? currentProduct.title.substring(0, 20) + "..."
              : currentProduct.title}
        </div>
      </div>

      {/* Compact Price Display - Shows REAL OFFER PRICE from JSONL */}
      <div className="flex items-center justify-center px-4">
        <div className="bg-gradient-to-br from-slate-900/90 to-black/90 border border-cyan-400/40 rounded-lg px-6 py-3 shadow-lg shadow-cyan-500/20 backdrop-blur-sm min-w-[200px]">
          <div className="flex items-center justify-center gap-1 mb-1">
            <span className="text-sm font-bold text-cyan-400">QAR</span>
            <div className="flex items-center">
              {displayDigits.map((digit, index) => (
                <CompactSpinningDigit key={index} digit={digit} isSpinning={isSpinning} reelIndex={index} />
              ))}
            </div>
            {isLowestPrice && !isSpinning && (
              <div className="ml-1 flex items-center gap-1 bg-gradient-to-r from-yellow-400/20 to-orange-400/20 px-1 py-0.5 rounded-full border border-yellow-400/40">
                <Star className="h-2 w-2 text-yellow-400 animate-pulse" />
                <span className="text-xs font-bold text-yellow-300"></span>
              </div>
            )}
          </div>

          {/* Show original price if available for comparison */}
          {!isSpinning &&
            currentProduct.originalPrice &&
            currentProduct.originalPrice > currentProduct.discountedPrice! && (
              <div className="text-center">
                <span className="text-2xl text-gray-400 line-through">
                  QAR {currentProduct.originalPrice.toFixed(2)}
                </span>
              </div>
            )}
        </div>
      </div>

      {/* Compact Shop Name */}
      <div className="text-center">
        <div className={`transition-all duration-500 ${isSpinning ? "animate-pulse blur-sm" : ""}`}>
          {isSpinning ? (
            <div className="flex items-center justify-center gap-1 text-blue-300">
              <MapPin className="h-2 w-2 animate-bounce" />
              <span className="text-xs font-medium">Finding best offer...</span>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-1">
              <div className="bg-gradient-to-r from-emerald-500/20 to-teal-500/20 border border-emerald-400/30 rounded px-2 py-1 backdrop-blur-sm">
                <div className="flex items-center gap-1">
                  <MapPin className="h-2 w-2 text-emerald-400" />
                  <span className="text-xl font-bold text-emerald-300">{currentProduct.location}</span>
                </div>
              </div>
              {currentProduct.discount && (
                <div className="bg-gradient-to-r from-orange-500/20 to-red-500/20 border border-orange-400/30 rounded px-1 py-0.5 backdrop-blur-sm">
                  <span className="text-xl font-bold text-orange-300">
                    {currentProduct.discount.replace("OFF", "")}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Compact Status */}
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 bg-red-400 rounded-full animate-pulse bg-opacity-100"></div>
          <span className="text-emerald-300 font-bold text-xl">LIVE</span>
        </div>
        <div className="flex items-center gap-1">
          <Zap className="h-4 w-4 text-cyan-400 animate-pulse" />
          <span className="text-cyan-300 font-bold text-xl">OFFER PRICE</span>
        </div>
      </div>
    </div>
  )
}

function CompactSpinningDigit({
  digit,
  isSpinning,
  reelIndex,
}: {
  digit: string
  isSpinning: boolean
  reelIndex: number
}) {
  const [reelPosition, setReelPosition] = useState(0)

  // Generate random digits for spinning effect
  const digits = digit === "." ? ["."] : ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]
  const extendedDigits = [...digits, ...digits, ...digits]

  useEffect(() => {
    if (isSpinning) {
      let spinCount = 0
      const spinInterval = setInterval(
        () => {
          setReelPosition((prev) => prev - 24) // Smaller movement for compact display
          spinCount++

          if (spinCount >= 6 + reelIndex) {
            clearInterval(spinInterval)
            setReelPosition(0)
          }
        },
        50 + reelIndex * 10,
      )
    }
  }, [isSpinning, reelIndex])

  return (
    <div className="relative w-5 h-8 overflow-hidden mx-0.5">
      <div
        className="absolute inset-0 flex flex-col transition-transform duration-100 ease-out"
        style={{
          transform: `translateY(${reelPosition}px)`,
        }}
      >
        {extendedDigits.map((d, index) => (
          <div key={index} className="h-8 flex items-center justify-center flex-shrink-0 text-xl font-bold font-mono">
            <span
              className={`transition-all duration-200 ${
                isSpinning
                  ? "text-cyan-400 blur-sm scale-110 animate-pulse"
                  : digit === "."
                    ? "text-blue-400"
                    : "text-cyan-300"
              }`}
            >
              {isSpinning ? d : digit}
            </span>
          </div>
        ))}
      </div>

      {/* Compact Spinning Glow Effect */}
      {isSpinning && (
        <div className="absolute inset-0 bg-gradient-to-b from-cyan-400/20 via-transparent to-cyan-400/20 animate-pulse rounded"></div>
      )}
    </div>
  )
}

function CompactSmartHub({ onFlyerClick }: { onFlyerClick?: (product: Offer) => void }) {
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState("")
  const [isReceiptVisible, setIsReceiptVisible] = useState(false)

  const handleSmartListClick = () => {
    // Shopping list functionality removed
    console.log("Shopping list feature removed")
  }

  const handleSearch = (query: string) => {
    if (query.trim()) {
      // Search functionality can be implemented later
      console.log("Search:", query.trim())
    }
  }

  // Get current timestamp for receipt
  const getCurrentTimestamp = () => {
    const now = new Date()
    return now
      .toLocaleString("en-US", {
        year: "2-digit",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
      .replace(/[/,]/g, "")
      .replace(" ", " ")
  }

  // Animate receipt visibility on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsReceiptVisible(true)
    }, 800)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="premium-dashboard-card p-4 animate-glow-pulse backdrop-blur-xl bg-gradient-to-br from-slate-800/90 via-slate-900/90 to-black/90 border-2 border-cyan-400/30 shadow-xl shadow-cyan-500/20 rounded-xl">
      {/* Compact Header */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-white text-lg font-bold flex items-center gap-2">
            <div className="w-2 h-2 bg-gradient-to-r from-cyan-400 to-blue-400 rounded-full animate-ping"></div>
            Smart Hub
          </h3>
          <div className="flex items-center gap-1">
            <Zap className="h-2 w-2 text-cyan-400 animate-pulse" />
            <span className="text-xs text-cyan-400 font-bold">AI</span>
          </div>
        </div>

        {/* Compact Live Price Ticker */}
        <div className="bg-gradient-to-br from-slate-900/80 to-black/80 border border-cyan-400/30 rounded-lg backdrop-blur-sm shadow-lg shadow-cyan-500/20">
          <LivePriceTicker onFlyerClick={onFlyerClick} />
        </div>
      </div>

      {/* Compact Search Bar */}
      <div className="relative mb-3 animate-slide-in-up animation-delay-300">
        <input
          type="text"
          placeholder="Search deals..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              handleSearch(searchQuery)
            }
          }}
          className="w-full px-3 py-2 premium-input text-white placeholder-cyan-300/60 text-sm backdrop-blur-md border border-cyan-400/40 focus:border-cyan-400/80 transition-all duration-300 rounded-lg"
        />
        <Button
          onClick={() => handleSearch(searchQuery)}
          className="absolute right-1 top-1/2 transform -translate-y-1/2 premium-button-primary px-2 py-1 h-auto shadow-lg shadow-cyan-500/30 rounded"
        >
          <Search className="h-3 w-3 animate-pulse" />
        </Button>
      </div>

      {/* Ultra Compact Smart List */}
      <div className="animate-slide-in-up animation-delay-400">
        <div className="flex items-center gap-2 mb-2">
          <div className="flex items-center gap-1">
            <ListChecks className="h-3 w-3 text-emerald-400" />
            <span className="text-xs font-bold text-emerald-300">SMART LIST</span>
          </div>
          <div className="flex-1 h-px bg-gradient-to-r from-emerald-400/50 to-transparent"></div>
          <button
            onClick={handleSmartListClick}
            className="text-xs text-emerald-400 hover:text-emerald-300 transition-colors flex items-center gap-1 group"
          >
            View
            <ArrowRight className="h-2 w-2 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        {/* Receipt-Style Smart List Display */}
        <div className="bg-gradient-to-br from-slate-900/60 to-black/60 border border-emerald-400/20 rounded-lg p-2 backdrop-blur-sm">
          <div
            className={`relative overflow-hidden shadow-2xl rounded-sm transform transition-all duration-1000 ${
              isReceiptVisible ? "translate-y-0 opacity-100 scale-100" : "translate-y-4 opacity-0 scale-95"
            }`}
            style={{
              background: "linear-gradient(180deg, #ffffff 0%, #ffffff 50%, #fafafa 100%)",
              backgroundImage: `
                radial-gradient(circle at 20% 80%, rgba(0, 0, 0, 0.01) 0%, transparent 50%),
                radial-gradient(circle at 80% 20%, rgba(255, 255, 255, 0.8) 0%, transparent 50%),
                radial-gradient(circle at 40% 40%, rgba(0, 0, 0, 0.005) 0%, transparent 50%)
              `,
            }}
          >
            {/* Perforated Edge Effect */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-gray-300 to-transparent opacity-30"></div>
            <div className="absolute top-0 left-0 right-0 flex justify-center">
              {Array.from({ length: 20 }, (_, i) => (
                <div key={i} className="w-1 h-1 bg-gray-300 rounded-full mx-1 opacity-40"></div>
              ))}
            </div>

            {/* AI Badge with Animation */}
            <div
              className={`absolute top-2 right-2 z-20 transform transition-all duration-700 delay-300 ${
                isReceiptVisible ? "translate-x-0 opacity-100 rotate-0" : "translate-x-4 opacity-0 rotate-12"
              }`}
            >
              <div className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1 shadow-lg animate-pulse">
                <Sparkles className="h-2 w-2 animate-spin" />
                AI
              </div>
            </div>

            {/* Receipt Content */}
            <div className="relative z-10 p-4 bg-white" style={{ fontFamily: "Courier New, monospace" }}>
              {/* Receipt Header with Animation */}
              <div
                className={`text-center mb-4 transform transition-all duration-500 delay-500 ${
                  isReceiptVisible ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
                }`}
              >
                <div className="text-xs text-gray-500 font-mono mb-1">{getCurrentTimestamp()}</div>
                <div className="font-bold text-black text-lg tracking-widest mb-1">BIG DEALZ</div>
                <div className="text-xs text-gray-600 font-mono tracking-wide">SMART SHOPPING LIST</div>
                <div className="text-xs text-gray-500 font-mono">AI OPTIMIZED SAVINGS</div>
                <div className="mt-2 border-b border-dashed border-gray-400 pb-1"></div>
              </div>

              {/* Receipt Items with Staggered Animation */}
              <div className="space-y-2 mb-4">
                {[
                  { name: "FRESH MILK 1L", store: "AL MEERA", price: "2.50", delay: "delay-700" },
                  { name: "BANANAS 1KG", store: "LULU", price: "7.00", delay: "delay-900" },
                ].map((item, index) => (
                  <div
                    key={index}
                    className={`transform transition-all duration-500 ${item.delay} ${
                      isReceiptVisible ? "translate-x-0 opacity-100" : "translate-x-4 opacity-0"
                    }`}
                  >
                    <div className="flex justify-between items-start py-1 border-b border-gray-200 hover:bg-gray-50 transition-colors duration-200">
                      <div className="flex-1">
                        <div className="font-semibold text-black text-sm tracking-wide">{item.name}</div>
                        <div className="flex items-center gap-1 mt-1">
                          <div className="w-2 h-2 bg-emerald-500 rounded-sm"></div>
                          <span className="text-emerald-700 font-bold text-xs tracking-wider">{item.store}</span>
                        </div>
                      </div>
                      <div className="font-mono font-bold text-black text-sm bg-yellow-100 px-2 py-1 rounded shadow-sm">
                        {item.price}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Receipt Total with Animation */}
              <div
                className={`border-t-2 border-dashed border-gray-400 pt-3 mb-3 transform transition-all duration-500 delay-1300 ${
                  isReceiptVisible ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
                }`}
              >
                <div className="flex justify-between font-bold text-black text-lg bg-gray-100 p-2 rounded shadow-inner">
                  <span className="tracking-wider">TOTAL QAR</span>
                  <span className="font-mono text-emerald-700 bg-emerald-100 px-3 py-1 rounded shadow-sm">12.75</span>
                </div>
              </div>

              {/* Receipt Savings with Animation */}
              <div
                className={`text-center mb-4 transform transition-all duration-500 delay-1500 ${
                  isReceiptVisible ? "scale-100 opacity-100" : "scale-95 opacity-0"
                }`}
              >
                <div className="bg-gradient-to-r from-emerald-200 to-teal-200 text-emerald-800 px-3 py-2 rounded-lg shadow-md border border-emerald-300">
                  <div className="font-bold text-sm tracking-wide">★ YOU SAVE: QAR 4.25 ★</div>
                  <div className="text-xs mt-1 font-mono">VS REGULAR PRICES</div>
                </div>
              </div>

              {/* Receipt Barcode with Animation */}
              <div
                className={`mb-4 transform transition-all duration-500 delay-1700 ${
                  isReceiptVisible ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
                }`}
              >
                <div className="flex justify-center space-x-px bg-white p-2 rounded">
                  {Array.from({ length: 30 }, (_, i) => (
                    <div
                      key={i}
                      className="bg-black animate-pulse"
                      style={{
                        width: Math.random() > 0.5 ? "2px" : "1px",
                        height: "20px",
                        animationDelay: `${i * 50}ms`,
                      }}
                    ></div>
                  ))}
                </div>
              </div>

              {/* Receipt Footer with Animation */}
              <div
                className={`text-center text-xs text-gray-600 font-mono transform transition-all duration-500 delay-1900 ${
                  isReceiptVisible ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
                }`}
              >
                <div className="mb-1 tracking-wide">POWERED BY AI OPTIMIZATION</div>
                <div className="mb-2 tracking-wide">THANK YOU FOR SMART SHOPPING!</div>
                <div className="border-t border-dashed border-gray-400 pt-2">
                  <div className="tracking-widest">━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━</div>
                </div>
              </div>
            </div>

            {/* Thermal Paper Fade Effect */}
            <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-white/80 to-transparent pointer-events-none"></div>

            {/* Paper Texture Overlay */}
            <div
              className="absolute inset-0 opacity-10 pointer-events-none"
              style={{
                backgroundImage: `
                  radial-gradient(circle at 25% 25%, rgba(0,0,0,0.01) 0%, transparent 50%),
                  radial-gradient(circle at 75% 75%, rgba(0,0,0,0.01) 0%, transparent 50%)
                `,
                backgroundSize: "20px 20px",
              }}
            ></div>

            {/* Interactive Overlay with Hover Animation */}
            <button
              onClick={handleSmartListClick}
              className="absolute inset-0 w-full h-full bg-transparent hover:bg-gradient-to-br hover:from-emerald-50/20 hover:to-teal-50/20 transition-all duration-300 group cursor-pointer rounded transform hover:scale-105 hover:shadow-xl"
            >
              {/* Hover Arrow */}
              <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-all duration-300 transform group-hover:scale-110">
                <div className="bg-emerald-500 text-white p-2 rounded-full shadow-lg animate-bounce">
                  <ArrowRight className="h-3 w-3" />
                </div>
              </div>

              {/* Hover Glow Effect */}
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-400/10 to-teal-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded animate-pulse"></div>
            </button>

            {/* Paper Flutter Animation */}
            <div className="absolute top-1 right-1 w-4 h-4 bg-gradient-to-br from-white to-gray-100 rounded-full opacity-30 animate-ping"></div>
            <div className="absolute bottom-2 left-2 w-2 h-2 bg-gradient-to-br from-white to-gray-100 rounded-full opacity-20 animate-pulse"></div>
          </div>
        </div>
      </div>

      {/* Compact Action Buttons with Animation */}
      <div className="grid grid-cols-2 gap-2 mt-3 animate-slide-in-up animation-delay-500">
        <Button
          onClick={() => handleSearch("")}
          className="premium-button-secondary text-xs py-2 px-3 h-auto shadow-md shadow-cyan-500/20 rounded-lg flex items-center gap-1 group transform hover:scale-105 transition-all duration-300"
        >
          <Search className="h-3 w-3 group-hover:scale-110 transition-transform animate-pulse" />
          Smart Search
        </Button>
        <Button
          onClick={handleSmartListClick}
          className="premium-button-primary text-xs py-2 px-3 h-auto shadow-md shadow-emerald-500/20 rounded-lg flex items-center gap-1 group transform hover:scale-105 transition-all duration-300"
        >
          <ListChecks className="h-3 w-3 group-hover:scale-110 transition-transform animate-bounce" />
          Smart Lists
        </Button>
      </div>
    </div>
  )
}

export function HeroSection() {
  const { t } = useLanguage()
  const router = useRouter()

  // Flyer carousel state
  const [selectedFlyer, setSelectedFlyer] = useState<any | null>(null)
  const [zoomLevel, setZoomLevel] = useState(1)
  const [panPosition, setPanPosition] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const imageContainerRef = useRef<HTMLDivElement>(null)
  const [predictions, setPredictions] = useState<any[]>([])
  const [selectedProduct, setSelectedProduct] = useState<ProductDetails | null>(null)
  const [showProductModal, setShowProductModal] = useState(false)
  const [offersData, setOffersData] = useState<Offer[]>([])
  const [lastPanPosition, setLastPanPosition] = useState({ x: 0, y: 0 })
  const [highlightedItem, setHighlightedItem] = useState<string | null>(null)
  const [hoveredOverlay, setHoveredOverlay] = useState<number | null>(null)
  const [showClickAnimations, setShowClickAnimations] = useState(false)

  // Update the handleFlyerClick function to use JSONL data like the offers page
  const handleFlyerClick = (product: Offer) => {
    console.log("🎯 HeroSection: handleFlyerClick called with product:", product.title)

    if (!product.imagePath) {
      console.warn("⚠️ HeroSection: No image path in product")
      return
    }

    // Extract flyer information from the image path (same logic as offers page)
    const imagePath = product.imagePath
    const pathParts = imagePath.split(/[\\/]/)

    if (pathParts.length < 3) {
      console.warn("⚠️ HeroSection: Invalid image path structure")
      return
    }

    // Extract shop name, offer name, and page number from path
    const shopName = pathParts[pathParts.length - 3] || ""
    const offerName = pathParts[pathParts.length - 2] || ""
    const filename = pathParts[pathParts.length - 1] || ""

    // Extract page number from filename
    const pageMatch = filename.match(/page_?(\d+)/i)
    const pageNumber = pageMatch ? Number.parseInt(pageMatch[1], 10) : 1

    // Convert image path to web path
    const webImagePath = `/${imagePath.replace(/\\/g, "/")}`

    console.log("🗂️ HeroSection: Extracted flyer info:", {
      shopName,
      offerName,
      pageNumber,
      webImagePath,
    })

    // Create a single-page flyer object with just this page
    const singlePageFlyer = {
      id: `${shopName}-${offerName}-page-${pageNumber}`,
      shopName,
      offerName,
      pages: [webImagePath], // Only show this specific page
      currentPage: 0, // Always 0 since we only have one page
    }

    // Set up the flyer carousel
    setSelectedFlyer(singlePageFlyer)
    setZoomLevel(1)
    setPanPosition({ x: 0, y: 0 })
    setLastPanPosition({ x: 0, y: 0 })

    // Highlight the item
    setHighlightedItem(filename)
    setTimeout(() => setHighlightedItem(null), 5000)

    setShowClickAnimations(true)
    setTimeout(() => setShowClickAnimations(false), 3000)
  }

  // Load predictions and offers data
  useEffect(() => {
    const loadData = async () => {
      try {
        // Load predictions
        try {
          const predResponse = await fetch("/data/prediction.json")
          if (predResponse.ok) {
            const predData = await predResponse.json()
            console.log("✅ HeroSection: Loaded predictions:", predData.length || 0)
            setPredictions(predData)
          }
        } catch (predError) {
          console.warn("⚠️ HeroSection: Failed to load predictions:", predError)
        }

        // Load offers data
        try {
          const offers = await fetchJSONLData()
          console.log("✅ HeroSection: Loaded offers:", offers.length || 0)
          setOffersData(offers)
        } catch (offersError) {
          console.warn("⚠️ HeroSection: Failed to load offers:", offersError)
        }
      } catch (error) {
        console.error("💥 HeroSection: Error loading data:", error)
      }
    }

    loadData()
  }, [])

  // All the flyer carousel functions (same as in offers-grid.tsx)
  const extractExpiryDate = (imagePath: string) => {
    const fileName = imagePath.split("/").pop() || ""
    const dateMatch = fileName.match(/(\d{4}-\d{2}-\d{2})/)
    if (dateMatch) {
      const date = new Date(dateMatch[1])
      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    }
    return null
  }

  const isExpired = (imagePath: string) => {
    const fileName = imagePath.split("/").pop() || ""
    const dateMatch = fileName.match(/(\d{4}-\d{2}-\d{2})/)
    if (dateMatch) {
      const expiryDate = new Date(dateMatch[1])
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      return expiryDate < today
    }
    return false
  }

  const getCurrentImagePredictions = () => {
    if (!selectedFlyer || !predictions.length) return []

    const currentPageIndex = selectedFlyer.currentPage || 0
    const currentImagePath = selectedFlyer.pages[currentPageIndex]
    const normalizedImagePath = currentImagePath.replace(/^\/?images\//, "")

    const normalizePredictionPath = (path: string) => {
      const forwardSlashes = path.replace(/\\/g, "/")
      const match = forwardSlashes.match(/d4d_images_webp\/(.+)$/i)
      return match ? match[1] : ""
    }

    const prediction = predictions.find((p) => {
      const normalizedPredictionPath = normalizePredictionPath(p.path)
      return normalizedPredictionPath === normalizedImagePath
    })

    return prediction ? prediction.objects : []
  }

  const findOfferByImagePath = (imagePath: string): Offer | null => {
    if (!offersData.length || !imagePath) return null
    const normalizedSearchPath = imagePath.replace(/\\/g, "/").toLowerCase()
    return (
      offersData.find((offer) => {
        if (!offer.imagePath) return false
        const normalizedOfferPath = offer.imagePath.replace(/\\/g, "/").toLowerCase()
        return normalizedOfferPath.includes(normalizedSearchPath)
      }) || null
    )
  }

  function convertItemPathToWebPath(imagePath: string): string {
    const match = imagePath.match(/d4d_images_webp[\\/](.*)/i)
    return match ? `/images/${match[1].replace(/\\/g, "/")}` : "/placeholder.svg"
  }

  const handleOverlayClick = (obj: any, index: number, event: React.MouseEvent | React.TouchEvent) => {
    const itemPath = obj.item_path
    const webItemPath = convertItemPathToWebPath(itemPath)
    const offer = findOfferByImagePath(itemPath)

    if (offer) {
      const productDetails: ProductDetails = {
        product_name: offer.title || offer.product_name || `Product ${index + 1}`,
        search: offer.searchTerms || offer.search || [offer.title || `product ${index + 1}`],
        models: [
          {
            before_price: offer.originalPrice || offer.models?.[0]?.before_price || null,
            offer_price: offer.discountedPrice || offer.models?.[0]?.offer_price || 0,
            capacity: offer.capacity || offer.models?.[0]?.capacity || "",
            model_number: offer.modelNumber || offer.models?.[0]?.model_number || "",
          },
        ],
        image_path: offer.imagePath || "",
        item_path: webItemPath,
        confidence: obj.confidence,
        bbox: obj.bbox,
        product_type: offer.productType || null,
      }

      setSelectedProduct(productDetails)
      setShowProductModal(true)
    }
  }

  const closeProductModal = () => {
    setShowProductModal(false)
    setSelectedProduct(null)
  }

  const handleSimilarProducts = () => {
    // Similar products functionality removed
    console.log("Similar products feature removed")
  }

  // Zoom and pan handlers
  const handleZoomIn = () => {
    setZoomLevel((prev) => Math.min(prev + 0.25, 4))
  }

  const handleZoomOut = () => {
    setZoomLevel((prev) => {
      const newZoom = Math.max(prev - 0.25, 0.5)
      if (newZoom <= 1) {
        setPanPosition({ x: 0, y: 0 })
        setLastPanPosition({ x: 0, y: 0 })
      }
      return newZoom
    })
  }

  const handleResetZoom = () => {
    setZoomLevel(1)
    setPanPosition({ x: 0, y: 0 })
    setLastPanPosition({ x: 0, y: 0 })
  }

  const handleImageMouseDown = (e: React.MouseEvent) => {
    if (zoomLevel > 1) {
      e.preventDefault()
      e.stopPropagation()
      setIsDragging(true)
      setDragStart({ x: e.clientX, y: e.clientY })
      setLastPanPosition(panPosition)
    }
  }

  const handleImageMouseMove = (e: React.MouseEvent) => {
    if (isDragging && zoomLevel > 1) {
      e.preventDefault()
      e.stopPropagation()
      const deltaX = e.clientX - dragStart.x
      const deltaY = e.clientY - dragStart.y

      const maxPanX = ((imageContainerRef.current?.offsetWidth || 0) * (zoomLevel - 1)) / 2
      const maxPanY = ((imageContainerRef.current?.offsetHeight || 0) * (zoomLevel - 1)) / 2

      const newPanX = Math.max(-maxPanX, Math.min(maxPanX, lastPanPosition.x + deltaX))
      const newPanY = Math.max(-maxPanY, Math.min(maxPanY, lastPanPosition.y + deltaY))

      setPanPosition({ x: newPanX, y: newPanY })
    }
  }

  const handleImageMouseUp = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleBackgroundClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      setSelectedFlyer(null)
    }
  }

  const handleSmartListClick = () => {
    // Shopping list functionality removed
    console.log("Shopping list feature removed")
  }

  const handleSmartSearchClick = () => {
    // Search functionality can be implemented later
    console.log("Search feature removed")
  }

  // Lock body scroll when modal is open
  useEffect(() => {
    if (selectedFlyer || showProductModal) {
      document.body.style.overflow = "hidden"
    } else {
      document.body.style.overflow = "unset"
    }

    return () => {
      document.body.style.overflow = "unset"
    }
  }, [selectedFlyer, showProductModal])

  return (
    <>
      <section className="premium-hero min-h-[85vh] flex items-center relative overflow-hidden pt-12 md:pt-16">
        {/* Enhanced Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-blue-900/30 to-slate-900"></div>

        {/* Animated Particles */}
        <div className="absolute inset-0">
          {Array.from({ length: 10 }, (_, i) => (
            <div
              key={i}
              className="absolute w-1 h-1 bg-cyan-400/30 rounded-full animate-float"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 5}s`,
                animationDuration: `${3 + Math.random() * 4}s`,
              }}
            />
          ))}
        </div>

        {/* Animated Grid Pattern */}
        <div className="absolute inset-0 opacity-10 md:opacity-20">
          <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.1)_1px,transparent_1px)] bg-[size:30px_30px] md:bg-[size:50px_50px] animate-grid-move"></div>
        </div>

        {/* Compact Floating Orbs */}
        <div className="absolute top-10 left-10 md:top-20 md:left-20 w-16 h-16 md:w-32 md:h-32 bg-gradient-to-r from-blue-500/20 to-cyan-500/20 rounded-full blur-2xl animate-float-slow"></div>
        <div className="absolute bottom-16 right-16 md:bottom-32 md:right-32 w-24 h-24 md:w-40 md:h-40 bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-full blur-2xl animate-float animation-delay-1000"></div>
        <div className="absolute top-1/2 left-1/4 md:left-1/3 w-12 h-12 md:w-24 md:h-24 bg-gradient-to-r from-cyan-500/20 to-teal-500/20 rounded-full blur-xl animate-float animation-delay-500"></div>

        <div className="container mx-auto px-4 md:px-6 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center min-h-[70vh]">
            {/* Left Content - Compact */}
            <div className="lg:col-span-7 text-white text-center lg:text-left">
              {/* Compact Premium Badge */}
              <div className="inline-flex items-center gap-2 px-3 md:px-4 py-1.5 md:py-2 premium-badge mb-4 md:mb-6 animate-slide-in-left backdrop-blur-md">
                <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-ping"></div>
                <Cpu className="h-3 w-3 text-cyan-400 animate-spin-slow" />
                <span className="text-xs font-medium bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 bg-clip-text text-transparent">
                  AI-Powered • Real-Time • Smart Savings
                </span>
                <Shield className="h-3 w-3 text-emerald-400" />
              </div>

              {/* Compact Main Heading */}
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold mb-4 md:mb-6 leading-tight animate-fade-in-up">
                <span className="block text-white animate-slide-down drop-shadow-2xl">Big Dealz</span>
                <span className="block bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-400 bg-clip-text text-transparent animate-gradient-x bg-[length:200%_auto] animate-shimmer drop-shadow-2xl">
                  AI Shopping Hub
                </span>
              </h1>

              {/* Compact Features Caption */}
              <div className="mb-6 md:mb-8 animate-fade-in-up animation-delay-600">
                <p className="text-lg md:text-xl text-blue-100/90 mb-6 md:mb-8 leading-relaxed">
                  <span className="font-semibold text-cyan-300">Discover smart deals</span> across Qatar's top stores
                  with
                  <span className="font-semibold text-emerald-300"> AI-powered shopping lists</span> that maximize your
                  savings.
                </p>

                {/* Compact Feature Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4 justify-center lg:justify-start">
                  {/* Compact Smart Search Card */}
                  <button
                    onClick={handleSmartSearchClick}
                    className="relative group overflow-hidden rounded-xl bg-gradient-to-br from-blue-600/30 via-cyan-600/30 to-blue-800/30 border border-blue-400/40 p-3 hover:scale-105 transition-all duration-700 cursor-pointer backdrop-blur-lg shadow-xl shadow-blue-500/20"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 via-cyan-500/30 to-blue-600/20 opacity-0 group-hover:opacity-100 transition-opacity duration-700 animate-pulse"></div>

                    <div className="relative z-10">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center mb-2 group-hover:rotate-12 transition-transform duration-700 shadow-xl shadow-blue-500/40">
                        <Search className="h-5 w-5 text-white animate-pulse group-hover:scale-110 transition-transform duration-500" />
                      </div>

                      <div className="text-left">
                        <div className="text-white font-bold text-base group-hover:text-cyan-300 transition-colors duration-500 flex items-center gap-1 mb-1">
                          Smart Search
                          <Sparkles className="h-3 w-3 text-cyan-400 animate-spin-slow" />
                        </div>
                        <div className="text-blue-200/90 text-sm group-hover:text-cyan-200/90 transition-colors duration-500 mb-2">
                          AI-powered deals
                        </div>

                        <div className="flex items-center gap-2 text-xs">
                          <div className="flex items-center gap-1 text-cyan-300">
                            <Clock className="h-2 w-2" />
                            <span>Instant</span>
                          </div>
                          <div className="flex items-center gap-1 text-blue-300">
                            <Star className="h-2 w-2" />
                            <span>Live</span>
                          </div>
                        </div>
                      </div>

                      <ArrowRight className="absolute bottom-2 right-2 h-3 w-3 text-cyan-400 opacity-0 group-hover:opacity-100 group-hover:translate-x-2 transition-all duration-500" />
                    </div>
                  </button>

                  {/* Compact Smart Lists Card */}
                  <button
                    onClick={handleSmartListClick}
                    className="relative group overflow-hidden rounded-xl bg-gradient-to-br from-emerald-600/30 via-teal-600/30 to-green-800/30 border border-emerald-400/40 p-3 hover:scale-105 transition-all duration-700 cursor-pointer backdrop-blur-lg shadow-xl shadow-emerald-500/20 animation-delay-200"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/20 via-teal-500/30 to-green-600/20 opacity-0 group-hover:opacity-100 transition-opacity duration-700 animate-pulse"></div>

                    <div className="relative z-10">
                      <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-xl flex items-center justify-center mb-2 group-hover:-rotate-12 transition-transform duration-700 shadow-xl shadow-emerald-500/40">
                        <ListChecks className="h-5 w-5 text-white animate-bounce group-hover:scale-110 transition-transform duration-500 animation-delay-200" />
                      </div>

                      <div className="text-left">
                        <div className="text-white font-bold text-base group-hover:text-emerald-300 transition-colors duration-500 flex items-center gap-1 mb-1">
                          Smart Lists
                          <Trophy className="h-3 w-3 text-emerald-400 animate-pulse" />
                        </div>
                        <div className="text-blue-200/90 text-sm group-hover:text-emerald-200/90 transition-colors duration-500 mb-2">
                          Smart optimization
                        </div>

                        <div className="flex items-center gap-2 text-xs">
                          <div className="flex items-center gap-1 text-emerald-300">
                            <Users className="h-2 w-2" />
                            <span>Multi-Store</span>
                          </div>
                          <div className="flex items-center gap-1 text-teal-300">
                            <Target className="h-2 w-2" />
                            <span>Best Price</span>
                          </div>
                        </div>
                      </div>

                      <ArrowRight className="absolute bottom-2 right-2 h-3 w-3 text-emerald-400 opacity-0 group-hover:opacity-100 group-hover:translate-x-2 transition-all duration-500" />
                    </div>
                  </button>
                </div>
              </div>

              {/* Compact CTA Button */}
              <div className="flex justify-center lg:justify-start animate-fade-in-up animation-delay-1000">
                <Button
                  onClick={() => {
                    const offersSection = document.getElementById("offers-section")
                    if (offersSection) {
                      offersSection.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                      })
                    }
                  }}
                  className="premium-button-primary px-6 md:px-8 py-3 md:py-4 h-auto text-base md:text-lg font-bold flex items-center gap-2 md:gap-3 group w-full sm:w-auto max-w-xs cursor-pointer shadow-xl shadow-cyan-500/30 hover:shadow-cyan-500/50 transition-all duration-500"
                >
                  <Sparkles className="h-5 w-5 group-hover:animate-spin transition-all duration-500" />
                  Start Smart Shopping
                  <ArrowRight className="h-5 w-5 group-hover:translate-x-2 transition-all duration-500" />
                </Button>
              </div>
            </div>

            {/* Right Content - Compact Smart Hub */}
            <div className="lg:col-span-5 animate-slide-in-right mt-6 lg:mt-0">
              <div className="relative">
                <CompactSmartHub onFlyerClick={handleFlyerClick} />

                {/* Compact Floating Elements */}
                <button
                  onClick={handleSmartSearchClick}
                  className="absolute -top-2 -right-2 animate-float hover:scale-125 transition-transform duration-500 cursor-pointer group"
                >
                  <div className="premium-floating-card p-2 text-center backdrop-blur-lg bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border border-blue-400/40 shadow-lg shadow-blue-500/30 rounded-lg">
                    <Search className="h-3 w-3 text-blue-400 mx-auto mb-0.5 animate-pulse group-hover:scale-125 transition-transform" />
                    <div className="text-xs text-blue-300/90 group-hover:text-cyan-300 transition-colors font-bold">
                      Search
                    </div>
                  </div>
                </button>

                <button
                  onClick={handleSmartListClick}
                  className="absolute -bottom-2 -left-2 animate-float animation-delay-300 hover:scale-125 transition-transform duration-500 cursor-pointer group"
                >
                  <div className="premium-floating-card p-2 text-center backdrop-blur-lg bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-400/40 shadow-lg shadow-emerald-500/30 rounded-lg">
                    <ListChecks className="h-3 w-3 text-emerald-400 mx-auto mb-0.5 animate-bounce group-hover:scale-125 transition-transform" />
                    <div className="text-xs text-emerald-300/90 group-hover:text-teal-300 transition-colors font-bold">
                      Lists
                    </div>
                  </div>
                </button>

                <div className="absolute top-1/2 -right-4 animate-float animation-delay-600 hover:scale-125 transition-transform duration-500">
                  <div className="premium-floating-card p-1.5 text-center backdrop-blur-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-400/40 shadow-lg shadow-purple-500/30 rounded-lg">
                    <Sparkles className="h-3 w-3 text-purple-400 mx-auto mb-0.5 animate-spin-slow" />
                    <div className="text-xs text-purple-300/90 font-bold">AI</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Flyer Carousel Modal */}
      {selectedFlyer && (
        <div
          className="fixed inset-0 bg-black bg-opacity-95 flex items-center justify-center z-50"
          onClick={handleBackgroundClick}
          style={{ overflow: "hidden" }}
        >
          <div className="relative w-full h-full flex flex-col" onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="flex flex-col md:flex-row md:justify-between md:items-center p-4 md:p-6 bg-black bg-opacity-50 gap-2">
              <div className="flex-1">
                <h2 className="text-lg md:text-xl font-bold text-white capitalize">
                  {selectedFlyer.shopName.replace(/-/g, " ")} - {selectedFlyer.offerName.replace(/-/g, " ")}
                </h2>
                {extractExpiryDate(selectedFlyer.pages[0]) && (
                  <p
                    className={`text-xs md:text-sm mt-1 ${
                      isExpired(selectedFlyer.pages[0]) ? "text-red-400" : "text-green-400"
                    }`}
                  >
                    {isExpired(selectedFlyer.pages[0])
                      ? `Expired on ${extractExpiryDate(selectedFlyer.pages[0])}`
                      : `Valid until ${extractExpiryDate(selectedFlyer.pages[0])}`}
                  </p>
                )}
                <p className="text-xs text-gray-400 mt-1">
                  Page {(selectedFlyer.currentPage || 0) + 1} of {selectedFlyer.pages.length}
                </p>
              </div>
              <div className="flex items-center gap-1 md:gap-2">
                <button
                  onClick={handleZoomOut}
                  className="text-white hover:text-gray-300 p-2 bg-black bg-opacity-50 rounded text-sm"
                  disabled={zoomLevel <= 0.5}
                >
                  <ZoomOut className="h-3 w-3 md:h-4 md:w-4" />
                </button>
                <span className="text-white text-xs md:text-sm min-w-[2.5rem] md:min-w-[3rem] text-center">
                  {Math.round(zoomLevel * 100)}%
                </span>
                <button
                  onClick={handleZoomIn}
                  className="text-white hover:text-gray-300 p-2 bg-black bg-opacity-50 rounded text-sm"
                  disabled={zoomLevel >= 4}
                >
                  <ZoomIn className="h-3 w-3 md:h-4 md:w-4" />
                </button>
                <button
                  onClick={handleResetZoom}
                  className="text-white hover:text-gray-300 p-2 bg-black bg-opacity-50 rounded text-sm"
                >
                  <RotateCcw className="h-3 w-3 md:h-4 md:w-4" />
                </button>
                <button
                  onClick={() => setSelectedFlyer(null)}
                  className="text-white hover:text-gray-300 p-2 bg-black bg-opacity-50 rounded text-sm"
                >
                  <X className="h-3 w-3 md:h-4 md:w-4" />
                </button>
              </div>
            </div>

            {/* Image Container */}
            <div className="flex-1 overflow-hidden relative">
              <div
                ref={imageContainerRef}
                className={`w-full h-full flex items-center justify-center ${
                  zoomLevel > 1 ? "cursor-move" : "cursor-default"
                }`}
                onMouseDown={handleImageMouseDown}
                onMouseMove={handleImageMouseMove}
                onMouseUp={handleImageMouseUp}
                onMouseLeave={handleImageMouseUp}
              >
                <div
                  className="relative transition-transform duration-100"
                  style={{
                    transform: `scale(${zoomLevel}) translate(${panPosition.x / zoomLevel}px, ${
                      panPosition.y / zoomLevel
                    }px)`,
                  }}
                >
                  {/* Current Flyer Image */}
                  <img
                    src={selectedFlyer.pages[selectedFlyer.currentPage || 0]}
                    alt={`${selectedFlyer.shopName} flyer page ${(selectedFlyer.currentPage || 0) + 1}`}
                    className="max-w-full max-h-[calc(100vh-200px)] object-contain"
                    draggable={false}
                  />

                  {/* Overlays for detected objects */}
                  {getCurrentImagePredictions().map((obj: any, index: number) => {
                    const [x, y, width, height] = obj.bbox
                    const isHighlighted = highlightedItem && obj.item_path && obj.item_path.includes(highlightedItem)
                    const isHovered = hoveredOverlay === index

                    return (
                      <div
                        key={index}
                        className={`absolute border-2 ${
                          isHighlighted
                            ? "border-yellow-400 bg-yellow-400/20"
                            : isHovered
                              ? "border-cyan-400 bg-cyan-400/20"
                              : "border-transparent hover:border-cyan-400 hover:bg-cyan-400/10"
                        } transition-all duration-300 cursor-pointer`}
                        style={{
                          left: `${x * 100}%`,
                          top: `${y * 100}%`,
                          width: `${width * 100}%`,
                          height: `${height * 100}%`,
                        }}
                        onClick={(e) => handleOverlayClick(obj, index, e)}
                        onMouseEnter={() => setHoveredOverlay(index)}
                        onMouseLeave={() => setHoveredOverlay(null)}
                      >
                        {/* Click animation */}
                        {isHighlighted && showClickAnimations && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-16 h-16 rounded-full bg-yellow-400/30 animate-ping"></div>
                            <div className="absolute w-8 h-8 rounded-full bg-yellow-400/50 animate-pulse"></div>
                          </div>
                        )}

                        {/* Tooltip */}
                        {isHovered && (
                          <div className="absolute -top-10 left-1/2 transform -translate-x-1/2 bg-black bg-opacity-80 text-white text-xs py-1 px-2 rounded whitespace-nowrap">
                            Click to view details
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Pan indicator */}
              {zoomLevel > 1 && (
                <div className="absolute bottom-4 right-4 bg-black bg-opacity-50 text-white text-xs p-2 rounded flex items-center gap-1">
                  <Move className="h-3 w-3" />
                  <span>Pan to explore</span>
                </div>
              )}
            </div>

            {/* Footer with pagination */}
            <div className="p-4 bg-black bg-opacity-50 flex justify-center">
              <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-2">
                {selectedFlyer.pages.map((page, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      setSelectedFlyer({ ...selectedFlyer, currentPage: index })
                      setZoomLevel(1)
                      setPanPosition({ x: 0, y: 0 })
                      setLastPanPosition({ x: 0, y: 0 })
                    }}
                    className={`min-w-[40px] h-[56px] border-2 ${
                      (selectedFlyer.currentPage || 0) === index
                        ? "border-cyan-400 shadow-lg shadow-cyan-400/30"
                        : "border-gray-600"
                    } rounded overflow-hidden transition-all hover:border-cyan-400`}
                  >
                    <img
                      src={page || "/placeholder.svg"}
                      alt={`Thumbnail ${index + 1}`}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Product Modal */}
      {showProductModal && selectedProduct && (
        <div
          className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50 p-4"
          onClick={() => closeProductModal()}
        >
          <div
            className="bg-white dark:bg-gray-900 rounded-lg max-w-lg w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">{selectedProduct.product_name}</h3>
                <button
                  onClick={() => closeProductModal()}
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex flex-col md:flex-row gap-4">
                {/* Product Image */}
                <div className="md:w-1/2">
                  <div className="aspect-square bg-gray-100 dark:bg-gray-800 rounded-lg overflow-hidden">
                    <img
                      src={selectedProduct.item_path || "/placeholder.svg"}
                      alt={selectedProduct.product_name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>

                {/* Product Details */}
                <div className="md:w-1/2">
                  {selectedProduct.models && selectedProduct.models.length > 0 && (
                    <div className="mb-4">
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                          QAR {selectedProduct.models[0].offer_price?.toFixed(2)}
                        </span>
                        {selectedProduct.models[0].before_price && (
                          <span className="text-sm text-gray-500 line-through">
                            QAR {selectedProduct.models[0].before_price?.toFixed(2)}
                          </span>
                        )}
                      </div>

                      {selectedProduct.models[0].capacity && (
                        <div className="mt-2 flex items-center gap-2">
                          <Package className="h-4 w-4 text-gray-500" />
                          <span className="text-sm text-gray-700 dark:text-gray-300">
                            {selectedProduct.models[0].capacity}
                          </span>
                        </div>
                      )}

                      {selectedProduct.models[0].model_number && (
                        <div className="mt-2 flex items-center gap-2">
                          <Tag className="h-4 w-4 text-gray-500" />
                          <span className="text-sm text-gray-700 dark:text-gray-300">
                            Model: {selectedProduct.models[0].model_number}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Search Terms */}
                  {selectedProduct.search && selectedProduct.search.length > 0 && (
                    <div className="mb-4">
                      <div className="text-sm text-gray-500 mb-1">Related searches:</div>
                      <div className="flex flex-wrap gap-2">
                        {selectedProduct.search.slice(0, 3).map((term, i) => (
                          <Badge key={i} variant="outline" className="text-xs">
                            {term}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Product Type */}
                  {selectedProduct.product_type && (
                    <div className="mb-4">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-gray-500" />
                        <span className="text-sm text-gray-700 dark:text-gray-300">
                          Category: {selectedProduct.product_type}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-col gap-2 mt-4">
                    <Button onClick={handleSimilarProducts} className="w-full" disabled={!selectedProduct.product_type}>
                      Find Similar Products
                    </Button>
                    <Button onClick={() => closeProductModal()} variant="outline" className="w-full">
                      Close
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

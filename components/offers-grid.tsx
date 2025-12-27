"use client"

import type React from "react"
import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { CustomPagination } from "@/components/custom-pagination"
import { Zap, Grid3X3, ZoomIn, ZoomOut, RotateCcw, Move, X, Package, Tag, MapPin, Calendar, Search } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { ProductModel } from "@/lib/types"
import { fetchJSONLData, type Offer } from "@/lib/data"
// import { AnalyticsTracker } from "@/components/analytics-tracker"

interface OffersGridProps {
  showPagination?: boolean
  itemsPerPage?: number
  title?: string
  showViewAll?: boolean
  initialFlyer?: {
    shopName: string
    offerName: string
    pageNumber: number
    highlightItem?: string
  } | null
}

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
  item_path?: string
  confidence: number
  bbox: any
  product_type: string | null
}

export function OffersGrid({
  showPagination = false,
  itemsPerPage = 8,
  title = "Featured Offers",
  showViewAll = true,
  initialFlyer = null,
}: OffersGridProps) {
  // State variables
  const [flyers, setFlyers] = useState<Flyer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [selectedShop, setSelectedShop] = useState("all")
  const [selectedFlyer, setSelectedFlyer] = useState<any | null>(null)
  const [shopNames, setShopNames] = useState([])
  const [zoomLevel, setZoomLevel] = useState(1)
  const [panPosition, setPanPosition] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const imageContainerRef = useRef<HTMLDivElement>(null)
  const [predictions, setPredictions] = useState<any[]>([])
  const [showOverlays, setShowOverlays] = useState(false) // Changed to false by default
  const [selectedProduct, setSelectedProduct] = useState<ProductDetails | null>(null)
  const [showProductModal, setShowProductModal] = useState(false)
  const [offersData, setOffersData] = useState<Offer[]>([])
  const [lastPanPosition, setLastPanPosition] = useState({ x: 0, y: 0 })
  const [highlightedItem, setHighlightedItem] = useState<string | null>(null)
  const [hoveredOverlay, setHoveredOverlay] = useState<number | null>(null)
  const [showClickAnimations, setShowClickAnimations] = useState(false)
  const [showQuickActionPopup, setShowQuickActionPopup] = useState<{
    visible: boolean
    x: number
    y: number
    productType: string | null
  }>({
    visible: false,
    x: 0,
    y: 0,
    productType: null,
  })

  // All existing functions remain the same...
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

  const loadPredictions = async () => {
    try {
      const response = await fetch("/data/prediction.json")
      const data = await response.json()
      setPredictions(data)
    } catch (error) {
      console.error("Error loading predictions:", error)
    }
  }

  const loadOffersData = async () => {
    try {
      const offers = await fetchJSONLData()
      setOffersData(offers)
      console.log(`Loaded ${offers.length} offers from JSONL`)
    } catch (error) {
      console.error("Error loading offers data:", error)
    }
  }

  const getCurrentImagePredictions = () => {
    if (!selectedFlyer || !predictions.length) return []

    const currentPageIndex = selectedFlyer.currentPage || 0
    const currentImagePath = selectedFlyer.pages[currentPageIndex]

    // Normalize image path: remove leading "images/" and optional slash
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

  // Function to find and open specific flyer
  const findAndOpenFlyer = (shopName: string, offerName: string, pageNumber: number, highlightItem?: string) => {
    const targetFlyer = flyers.find((flyer) => flyer.shopName === shopName && flyer.offerName === offerName)

    if (targetFlyer) {
      // Convert to zero-indexed page number (pageNumber - 1)
      const zeroIndexedPage = Math.max(0, pageNumber - 1)
      setSelectedFlyer({ ...targetFlyer, currentPage: zeroIndexedPage })
      setZoomLevel(1)
      setPanPosition({ x: 0, y: 0 })
      setLastPanPosition({ x: 0, y: 0 })
      if (highlightItem) {
        setHighlightedItem(highlightItem)
        // Clear highlight after 5 seconds for better visibility
        setTimeout(() => setHighlightedItem(null), 5000)
      }
    }
  }

  // Handle initial flyer opening from URL parameters
  useEffect(() => {
    if (initialFlyer && flyers.length > 0) {
      findAndOpenFlyer(
        initialFlyer.shopName,
        initialFlyer.offerName,
        initialFlyer.pageNumber,
        initialFlyer.highlightItem,
      )
    }
  }, [initialFlyer, flyers])

  // All other existing functions remain the same...
  const parseFlyerPath = (imagePath: string) => {
    const pathParts = imagePath.split(/[\\/]/)
    const filename = pathParts[pathParts.length - 1] || ""

    const dateMatch = filename.match(/(\d{4}-\d{2}-\d{2})/)
    const pageMatch = filename.match(/page_?(\d+)/)

    return {
      shop: pathParts[pathParts.length - 3] || "",
      offer: pathParts[pathParts.length - 2] || "",
      filename,
      date: dateMatch ? dateMatch[1] : undefined,
      page: pageMatch ? pageMatch[1] : undefined,
    }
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
    // Get mouse position for popup
    const clientX = "touches" in event ? event.touches[0].clientX : (event as React.MouseEvent).clientX
    const clientY = "touches" in event ? event.touches[0].clientY : (event as React.MouseEvent).clientY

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
    } else {
      console.warn("No matching offer found for image path:", itemPath)
      const mockProduct: ProductDetails = {
        product_name: `Product ${index + 1}`,
        search: [`product ${index + 1}`, "offer"],
        models: [
          {
            before_price: Math.random() > 0.5 ? Math.floor(Math.random() * 50) + 10 : null,
            offer_price: Math.floor(Math.random() * 30) + 5,
            capacity: `${Math.floor(Math.random() * 500) + 100}G`,
            model_number: "",
          },
        ],
        image_path: "/placeholder.svg?height=300&width=400",
        item_path: webItemPath,
        confidence: obj.confidence,
        bbox: obj.bbox,
        product_type: null,
      }

      setSelectedProduct(mockProduct)
      setShowProductModal(true)
    }
  }

  const handleSeeProductsByType = (productType: string | null) => {
    if (!productType) return

    // Navigate to offers page with ONLY product_type parameter
    window.open(`/offers?product_type=${encodeURIComponent(productType)}`, "_blank")

    // Hide the popup
    setShowQuickActionPopup({
      visible: false,
      x: 0,
      y: 0,
      productType: null,
    })
  }

  const handleSimilarProducts = () => {
    if (!selectedProduct || !selectedProduct.product_type) return

    // Use ONLY product_type for the search
    const offersUrl = `/offers?product_type=${encodeURIComponent(selectedProduct.product_type)}`
    window.open(offersUrl, "_blank")
  }

  const closeProductModal = () => {
    setShowProductModal(false)
    setSelectedProduct(null)
  }

  const scanFlyerDirectories = async (): Promise<Flyer[]> => {
    try {
      const response = await fetch("/api/flyers/scan", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch flyers: ${response.status}`)
      }

      const data = await response.json()
      return data.flyers || []
    } catch (error) {
      console.error("Error scanning flyer directories:", error)

      console.log("Falling back to mock data...")
      return [
        {
          id: "al-meera-eid-2025",
          shopName: "al-meera",
          offerName: "eid-al-adha",
          pages: [
            "/images/al-meera/eid-al-adha/2025-06-11_page_1.webp",
            "/images/al-meera/eid-al-adha/2025-06-11_page_2.webp",
            "/images/al-meera/eid-al-adha/2025-06-11_page_3.webp",
            "/images/al-meera/eid-al-adha/2025-06-11_page_4.webp",
            "/images/al-meera/eid-al-adha/2025-06-11_page_5.webp",
            "/images/al-meera/eid-al-adha/2025-06-11_page_6.webp",
            "/images/al-meera/eid-al-adha/2025-06-11_page_7.webp",
            "/images/al-meera/eid-al-adha/2025-06-11_page_8.webp",
          ],
        },
      ]
    }
  }

  useEffect(() => {
    const loadFlyers = async () => {
      try {
        setLoading(true)
        setError(null)

        const flyerData = await scanFlyerDirectories()
        const sortedData = flyerData.sort((a, b) => a.shopName.localeCompare(b.shopName))
        setFlyers(sortedData)

        const uniqueShopNames = [...new Set(flyerData.map((flyer) => flyer.shopName))]
        setShopNames(uniqueShopNames)
      } catch (error) {
        console.error("Error loading flyers:", error)
        setError("Failed to load flyers. Please try again later.")
      } finally {
        setLoading(false)
      }
    }

    loadFlyers()
    loadPredictions()
    loadOffersData()
  }, [])

  const openCarousel = (flyer: any) => {
    setSelectedFlyer({ ...flyer, currentPage: 0 })
    setZoomLevel(1)
    setPanPosition({ x: 0, y: 0 })
    setLastPanPosition({ x: 0, y: 0 })
    // Show click animations for first 3 seconds
    setShowClickAnimations(true)
    setTimeout(() => setShowClickAnimations(false), 3000)
  }

  // All the zoom and pan handlers remain the same...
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

      setPanPosition({
        x: newPanX,
        y: newPanY,
      })
    }
  }

  const handleImageMouseUp = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleImageTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1 && zoomLevel > 1) {
      e.preventDefault()
      e.stopPropagation()
      setIsDragging(true)
      setDragStart({ x: e.touches[0].clientX, y: e.touches[0].clientY })
      setLastPanPosition(panPosition)
    }
  }

  const handleImageTouchMove = (e: React.TouchEvent) => {
    if (isDragging && e.touches.length === 1 && zoomLevel > 1) {
      e.preventDefault()
      e.stopPropagation()
      const deltaX = e.touches[0].clientX - dragStart.x
      const deltaY = e.touches[0].clientY - dragStart.y

      const maxPanX = ((imageContainerRef.current?.offsetWidth || 0) * (zoomLevel - 1)) / 2
      const maxPanY = ((imageContainerRef.current?.offsetHeight || 0) * (zoomLevel - 1)) / 2

      const newPanX = Math.max(-maxPanX, Math.min(maxPanX, lastPanPosition.x + deltaX))
      const newPanY = Math.max(-maxPanY, Math.min(maxPanY, lastPanPosition.y + deltaY))

      setPanPosition({
        x: newPanX,
        y: newPanY,
      })
    }
  }

  const handleImageTouchEnd = (e: React.TouchEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleImageWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const delta = e.deltaY > 0 ? -0.1 : 0.1
    setZoomLevel((prev) => {
      const newZoom = Math.max(0.5, Math.min(4, prev + delta))
      if (newZoom <= 1) {
        setPanPosition({ x: 0, y: 0 })
        setLastPanPosition({ x: 0, y: 0 })
      }
      return newZoom
    })
  }

  const [lastTap, setLastTap] = useState(0)
  const handleDoubleClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (zoomLevel === 1) {
      setZoomLevel(2)
    } else {
      handleResetZoom()
    }
  }

  const handleImageTouchEndForDoubleTap = (e: React.TouchEvent) => {
    const currentTime = new Date().getTime()
    const tapLength = currentTime - lastTap
    if (tapLength < 500 && tapLength > 0) {
      e.preventDefault()
      e.stopPropagation()
      if (zoomLevel === 1) {
        setZoomLevel(2)
      } else {
        handleResetZoom()
      }
    }
    setLastTap(currentTime)
    handleImageTouchEnd(e)
  }

  const handleBackgroundClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      setSelectedFlyer(null)
    }
  }

  const handleRetry = () => {
    setError(null)
    const loadFlyers = async () => {
      try {
        setLoading(true)
        const flyerData = await scanFlyerDirectories()
        const sortedData = flyerData.sort((a, b) => a.shopName.localeCompare(b.shopName))
        setFlyers(sortedData)

        const uniqueShopNames = [...new Set(flyerData.map((flyer) => flyer.shopName))]
        setShopNames(uniqueShopNames)
      } catch (error) {
        console.error("Error loading flyers:", error)
        setError("Failed to load flyers. Please try again later.")
      } finally {
        setLoading(false)
      }
    }
    loadFlyers()
  }

  const getCroppedImagePath = (bbox: any) => {
    if (!selectedFlyer) return "/placeholder.svg"

    const currentPageIndex = selectedFlyer.currentPage || 0
    const currentImagePath = selectedFlyer.pages[currentPageIndex]

    const pathParts = currentImagePath.split("/")
    const filename = pathParts[pathParts.length - 1].replace(/\.[^/.]+$/, "")

    return `/images/shop/offer/cropped_items/${filename}_item_${Math.round(bbox.xmin)}_${Math.round(bbox.ymin)}.webp`
  }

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

  useEffect(() => {
    const handleClickOutside = () => {
      setShowQuickActionPopup({
        visible: false,
        x: 0,
        y: 0,
        productType: null,
      })
    }

    document.addEventListener("click", handleClickOutside)
    return () => {
      document.removeEventListener("click", handleClickOutside)
    }
  }, [])

  if (loading) {
    return (
      <section className="py-8 md:py-16 bg-gray-900">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <div className="fresh-loading h-12 w-12 mx-auto mb-4"></div>
            <p className="text-gray-400">Loading flyers...</p>
          </div>
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className="py-8 md:py-16 bg-gray-900">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <div className="text-4xl md:text-6xl mb-4">⚠️</div>
            <h3 className="text-lg md:text-xl font-semibold mb-2 text-white">Error Loading Flyers</h3>
            <p className="text-gray-400 text-sm md:text-base mb-4">{error}</p>
            <Button onClick={handleRetry} className="bg-primary hover:bg-primary/90">
              Try Again
            </Button>
          </div>
        </div>
      </section>
    )
  }

  const filteredFlyers = selectedShop === "all" ? flyers : flyers.filter((flyer) => flyer.shopName === selectedShop)

  const totalPages = Math.ceil(filteredFlyers.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentFlyers = showPagination
    ? filteredFlyers.slice(startIndex, endIndex)
    : filteredFlyers.slice(0, itemsPerPage)

  return (
    <section className="py-8 md:py-16 bg-gray-900">
      {/* <AnalyticsTracker /> */}
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 md:mb-12 gap-4">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold mb-2 text-white flex items-center gap-3">
              <Zap className="h-6 w-6 md:h-8 md:w-8 text-accent" />
              {title.replace("Offers", "Flyers")}
            </h2>
            <p className="text-gray-400 text-sm md:text-base">
              {showPagination
                ? `Showing ${startIndex + 1}-${Math.min(endIndex, flyers.length)} of ${flyers.length} flyers`
                : `Discover the latest promotional flyers in Doha`}
            </p>
          </div>
          {showViewAll && !showPagination && (
            <Button variant="outline" className="fresh-button-secondary w-full md:w-auto" asChild>
              <a href="/flyers">
                <Grid3X3 className="h-4 w-4 mr-2" />
                View All Flyers
              </a>
            </Button>
          )}
        </div>

        {/* Shop Filter Tabs */}
        <div className="flex flex-wrap gap-2 mb-6 md:mb-8">
          <button
            onClick={() => setSelectedShop("all")}
            className={`px-3 py-2 md:px-4 md:py-2 rounded-lg text-xs md:text-sm font-medium transition-colors ${
              selectedShop === "all" ? "bg-primary text-white" : "bg-gray-800 text-gray-300 hover:bg-gray-700"
            }`}
          >
            All Shops
          </button>
          {shopNames.map((shop) => (
            <button
              key={shop}
              onClick={() => setSelectedShop(shop)}
              className={`px-3 py-2 md:px-4 md:py-2 rounded-lg text-xs md:text-sm font-medium transition-colors ${
                selectedShop === shop ? "bg-primary text-white" : "bg-gray-800 text-gray-300 hover:bg-gray-700"
              }`}
            >
              {shop.replace("-", " ").replace(/\b\w/g, (l) => l.toUpperCase())}
            </button>
          ))}
        </div>

        {flyers.length > 0 ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6 mb-6 md:mb-8">
              {currentFlyers.map((flyer) => {
                const expiryDate = extractExpiryDate(flyer.pages[0])
                const expired = isExpired(flyer.pages[0])

                return (
                  <div
                    key={flyer.id}
                    className={`bg-gray-800 rounded-lg overflow-hidden cursor-pointer hover:bg-gray-700 transition-colors relative ${
                      expired ? "opacity-75" : ""
                    }`}
                    onClick={() => {
                      openCarousel(flyer)
                      // Track flyer view
                      // fetch("/api/analytics/track", {
                      //   method: "POST",
                      //   headers: { "Content-Type": "application/json" },
                      //   body: JSON.stringify({
                      //     type: "flyer_view",
                      //     itemId: flyer.id,
                      //     metadata: {
                      //       shopName: flyer.shopName,
                      //       offerName: flyer.offerName,
                      //       pageCount: flyer.pages.length,
                      //     },
                      //   }),
                      // }).catch(console.error)
                    }}
                  >
                    <div className="aspect-[3/4] bg-gray-700 overflow-hidden relative">
                      <img
                        src={flyer.pages[0] || "/placeholder.svg"}
                        alt={`${flyer.shopName} ${flyer.offerName}`}
                        className="w-full h-full object-cover"
                      />
                      {expiryDate && (
                        <div
                          className={`absolute top-2 right-2 px-2 py-1 rounded text-xs font-medium ${
                            expired ? "bg-red-500 text-white" : "bg-green-500 text-white"
                          }`}
                        >
                          {expired ? "Expired" : `Until ${expiryDate}`}
                        </div>
                      )}
                    </div>
                    <div className="p-3 md:p-4">
                      <h3 className="font-semibold text-white mb-1 capitalize text-sm md:text-base">
                        {flyer.offerName.replace(/-/g, " ")}
                      </h3>
                      <p className="text-xs md:text-sm text-gray-400 capitalize">{flyer.shopName.replace(/-/g, " ")}</p>
                      <p className="text-xs text-gray-500 mt-1">{flyer.pages.length} pages</p>
                    </div>
                  </div>
                )
              })}
            </div>

            {showPagination && totalPages > 1 && (
              <div className="flex justify-center">
                <CustomPagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
              </div>
            )}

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
                        className="text-white hover:text-gray-300 text-xl md:text-2xl ml-2 md:ml-4 p-1"
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  {zoomLevel > 1 && (
                    <div className="md:hidden bg-black bg-opacity-50 text-white text-xs p-2 text-center">
                      <Move className="h-3 w-3 inline mr-1" />
                      Drag to pan around the zoomed image • Double tap to reset
                    </div>
                  )}

                  {/* Page Navigation Thumbnails */}
                  {selectedFlyer.pages.length > 1 && (
                    <div className="bg-black bg-opacity-70 px-4 py-2">
                      <div className="flex gap-2 overflow-x-auto scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-gray-800">
                        {selectedFlyer.pages.map((page, index) => (
                          <button
                            key={index}
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedFlyer({ ...selectedFlyer, currentPage: index })
                              handleResetZoom()
                              setHoveredOverlay(null)
                              // Reset click animation state for new page
                              setShowClickAnimations(true)
                              setTimeout(() => setShowClickAnimations(false), 3000)
                            }}
                            className={`flex-shrink-0 relative transition-all duration-200 ${
                              (selectedFlyer.currentPage || 0) === index
                                ? "ring-2 ring-cyan-400 scale-105"
                                : "hover:ring-1 hover:ring-gray-400 hover:scale-102"
                            }`}
                          >
                            <div className="w-12 h-16 md:w-16 md:h-20 bg-gray-700 rounded overflow-hidden">
                              <img
                                src={page || "/placeholder.svg"}
                                alt={`Page ${index + 1}`}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div
                              className={`absolute -bottom-1 left-1/2 transform -translate-x-1/2 text-xs px-1 rounded ${
                                (selectedFlyer.currentPage || 0) === index
                                  ? "bg-cyan-400 text-black font-bold"
                                  : "bg-gray-600 text-white"
                              }`}
                            >
                              {index + 1}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Carousel */}
                  <div className="flex-1 relative" style={{ overflow: "hidden" }}>
                    <div
                      className="flex transition-transform duration-300 ease-in-out h-full"
                      style={{ transform: `translateX(-${(selectedFlyer.currentPage || 0) * 100}%)` }}
                    >
                      {selectedFlyer.pages.map((page, index) => (
                        <div
                          key={index}
                          className="w-full flex-shrink-0 flex items-center justify-center p-2 md:p-4"
                          style={{ overflow: "hidden" }}
                          ref={imageContainerRef}
                        >
                          <div
                            className="relative select-none"
                            style={{
                              transform: `scale(${zoomLevel}) translate(${panPosition.x / zoomLevel}px, ${panPosition.y / zoomLevel}px)`,
                              cursor: zoomLevel > 1 ? (isDragging ? "grabbing" : "grab") : "default",
                              transition: isDragging ? "none" : "transform 0.1s ease-out",
                            }}
                            onMouseDown={handleImageMouseDown}
                            onMouseMove={handleImageMouseMove}
                            onMouseUp={handleImageMouseUp}
                            onMouseLeave={handleImageMouseUp}
                            onWheel={handleImageWheel}
                            onDoubleClick={handleDoubleClick}
                            onTouchStart={handleImageTouchStart}
                            onTouchMove={handleImageTouchMove}
                            onTouchEnd={handleImageTouchEndForDoubleTap}
                          >
                            <img
                              src={page || "/placeholder.svg"}
                              alt={`Page ${index + 1}`}
                              className="max-w-full max-h-full object-contain rounded-lg select-none pointer-events-none"
                              draggable={false}
                              style={{ maxHeight: "calc(100vh - 250px)" }}
                            />
                            {/* Always-on Bounding Box Overlays with Click Animations */}
                            {index === (selectedFlyer.currentPage || 0) && (
                              <div className="absolute inset-0 pointer-events-none">
                                {(() => {
                                  const currentPredictions = getCurrentImagePredictions()
                                  if (!currentPredictions.length) return null

                                  return currentPredictions.map((obj: any, objIndex: number) => {
                                    const { bbox } = obj
                                    const imgElement = document.querySelector(
                                      `img[alt="Page ${index + 1}"]`,
                                    ) as HTMLImageElement

                                    if (!imgElement) return null

                                    const imageWidth = imgElement.naturalWidth || 1280
                                    const imageHeight = imgElement.naturalHeight || 1810

                                    const leftPercent = (bbox.xmin / imageWidth) * 100
                                    const topPercent = (bbox.ymin / imageHeight) * 100
                                    const widthPercent = ((bbox.xmax - bbox.xmin) / imageWidth) * 100
                                    const heightPercent = ((bbox.ymax - bbox.ymin) / imageHeight) * 100

                                    const isHighlighted =
                                      highlightedItem && obj.item_path && obj.item_path.includes(highlightedItem)

                                    const isHovered = hoveredOverlay === objIndex

                                    const handleInteraction = (e: React.SyntheticEvent) => {
                                      e.preventDefault()
                                      e.stopPropagation()

                                      const isTouch = e.nativeEvent instanceof TouchEvent

                                      if (isTouch) {
                                        const timeout = setTimeout(() => {
                                          handleOverlayClick(obj, objIndex, e as React.TouchEvent)
                                        }, 400)

                                        const cancel = () => {
                                          clearTimeout(timeout)
                                          document.removeEventListener("touchend", cancel)
                                          document.removeEventListener("touchcancel", cancel)
                                        }

                                        document.addEventListener("touchend", cancel)
                                        document.addEventListener("touchcancel", cancel)
                                      } else {
                                        handleOverlayClick(obj, objIndex, e as React.MouseEvent)
                                      }
                                    }

                                    return (
                                      <div
                                        key={objIndex}
                                        className={`absolute border-2 cursor-pointer transition-all pointer-events-auto overlay-item ${
                                          isHighlighted
                                            ? "border-yellow-400 bg-yellow-400 bg-opacity-40 animate-pulse"
                                            : isHovered
                                              ? "border-green-500 bg-green-500 bg-opacity-30 shadow-lg"
                                              : "border-blue-500 bg-blue-500 bg-opacity-20 hover:bg-opacity-30"
                                        }`}
                                        style={{
                                          left: `${leftPercent}%`,
                                          top: `${topPercent}%`,
                                          width: `${widthPercent}%`,
                                          height: `${heightPercent}%`,
                                          transform: isHovered ? "scale(1.02)" : "scale(1)",
                                        }}
                                        onClick={handleInteraction}
                                        onTouchStart={handleInteraction}
                                        onMouseEnter={() => setHoveredOverlay(objIndex)}
                                        onMouseLeave={() => setHoveredOverlay(null)}
                                        title={`Item ${objIndex + 1} (${Math.round(obj.confidence * 100)}% confidence) - Click to view details`}
                                      >
                                        {/* Always visible confidence badge */}
                                        <div
                                          className={`absolute -top-6 left-0 text-white text-xs px-1 rounded whitespace-nowrap transition-all ${
                                            isHighlighted
                                              ? "bg-yellow-500"
                                              : isHovered
                                                ? "bg-green-500 shadow-lg"
                                                : "bg-blue-500"
                                          }`}
                                        >
                                          {Math.round(obj.confidence * 100)}%
                                        </div>

                                        {/* Click animation - only show for first 3 seconds */}
                                        {showClickAnimations && (
                                          <>
                                            {/* Pulsing click indicator */}
                                            <div
                                              className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                                              style={{
                                                animation: "click-pulse 1.5s ease-in-out infinite",
                                                animationDelay: `${objIndex * 0.2}s`,
                                              }}
                                            >
                                              <div className="w-8 h-8 bg-white bg-opacity-80 rounded-full flex items-center justify-center">
                                                <div className="w-4 h-4 bg-blue-600 rounded-full animate-ping"></div>
                                              </div>
                                            </div>

                                            {/* Click me text */}
                                            <div
                                              className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 mt-6 pointer-events-none"
                                              style={{
                                                animation: "fade-in-out 2s ease-in-out infinite",
                                                animationDelay: `${objIndex * 0.2}s`,
                                              }}
                                            >
                                              <div className="bg-black bg-opacity-80 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                                                👆 Click me!
                                              </div>
                                            </div>
                                          </>
                                        )}
                                      </div>
                                    )
                                  })
                                })()}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Navigation Arrows */}
                    {selectedFlyer.pages.length > 1 && (
                      <>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            const currentPage = selectedFlyer.currentPage || 0
                            const newPage = currentPage > 0 ? currentPage - 1 : selectedFlyer.pages.length - 1
                            setSelectedFlyer({ ...selectedFlyer, currentPage: newPage })
                            handleResetZoom()
                            setHoveredOverlay(null)
                            // Reset click animation state for new page
                            setShowClickAnimations(true)
                            setTimeout(() => setShowClickAnimations(false), 3000)
                          }}
                          className="absolute left-2 md:left-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-70 text-white p-3 md:p-4 rounded-full hover:bg-opacity-90 transition-all text-lg md:text-xl z-10 shadow-lg"
                        >
                          ←
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            const currentPage = selectedFlyer.currentPage || 0
                            const newPage = currentPage < selectedFlyer.pages.length - 1 ? currentPage + 1 : 0
                            setSelectedFlyer({ ...selectedFlyer, currentPage: newPage })
                            handleResetZoom()
                            setHoveredOverlay(null)
                            // Reset click animation state for new page
                            setShowClickAnimations(true)
                            setTimeout(() => setShowClickAnimations(false), 3000)
                          }}
                          className="absolute right-2 md:right-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-70 text-white p-3 md:p-4 rounded-full hover:bg-opacity-90 transition-all text-lg md:text-xl z-10 shadow-lg"
                        >
                          →
                        </button>
                      </>
                    )}
                  </div>

                  {/* Page Indicators */}
                  {selectedFlyer.pages.length > 1 && (
                    <div className="flex justify-center space-x-1 md:space-x-2 p-3 md:p-4 bg-black bg-opacity-50">
                      {selectedFlyer.pages.map((_, index) => (
                        <button
                          key={index}
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedFlyer({ ...selectedFlyer, currentPage: index })
                            handleResetZoom()
                            setHoveredOverlay(null)
                            // Reset click animation state for new page
                            setShowClickAnimations(true)
                            setTimeout(() => setShowClickAnimations(false), 3000)
                          }}
                          className={`w-3 h-3 md:w-4 md:h-4 rounded-full transition-all hover:scale-110 ${
                            (selectedFlyer.currentPage || 0) === index ? "bg-cyan-400" : "bg-gray-500 hover:bg-gray-400"
                          }`}
                        />
                      ))}
                    </div>
                  )}

                  <div className="hidden md:block bg-black bg-opacity-50 text-white text-xs p-2 text-center">
                    Scroll on image to zoom • Click and drag to pan around zoomed image • Double click to reset • Click
                    on items to see details • Use arrows, thumbnails, or dots to navigate
                  </div>
                </div>
              </div>
            )}

            {/* Quick Action Popup */}
            {showQuickActionPopup.visible && showQuickActionPopup.productType && (
              <div
                className="fixed z-[70] bg-black bg-opacity-90 rounded-lg shadow-lg p-3 transform -translate-x-1/2 animate-fade-in"
                style={{
                  top: `${showQuickActionPopup.y}px`,
                  left: `${showQuickActionPopup.x}px`,
                  maxWidth: "250px",
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex flex-col gap-2">
                  <div className="text-white text-sm font-medium">
                    Product Type: <span className="text-cyan-400">{showQuickActionPopup.productType}</span>
                  </div>
                  <Button
                    className="bg-blue-600 hover:bg-blue-700 text-white text-xs py-1 px-2 w-full"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleSeeProductsByType(showQuickActionPopup.productType)
                    }}
                  >
                    <Search className="h-3 w-3 mr-1" />
                    See Similar Products
                  </Button>
                  <Button
                    variant="outline"
                    className="text-xs py-1 px-2 w-full"
                    onClick={(e) => {
                      e.stopPropagation()
                      setShowQuickActionPopup({
                        visible: false,
                        x: 0,
                        y: 0,
                        productType: null,
                      })
                      setShowProductModal(true)
                    }}
                  >
                    View Details
                  </Button>
                </div>
              </div>
            )}

            {/* Product Details Modal */}
            {showProductModal && selectedProduct && (
              <div
                className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-[60] p-3"
                onClick={closeProductModal}
              >
                <Card
                  className="w-full max-w-3xl bg-gray-900 border-gray-700 relative"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={closeProductModal}
                    className="absolute top-3 right-3 text-gray-400 hover:text-white transition-colors z-10"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <div className="flex flex-col md:flex-row">
                    <div className="md:w-2/5 p-4">
                      <div className="relative aspect-square bg-gray-800 rounded-lg overflow-hidden">
                        <img
                          src={selectedProduct.item_path || "/placeholder.svg"}
                          alt={selectedProduct.product_name}
                          className="w-full h-full object-contain p-3"
                          onError={(e) => {
                            e.currentTarget.src = "/placeholder.svg?height=320&width=320"
                          }}
                        />
                        <Badge className="absolute top-2 right-2 bg-blue-600 text-white text-xs px-2 py-1">
                          {Math.round(selectedProduct.confidence * 100)}% Match
                        </Badge>
                      </div>
                    </div>

                    <div className="md:w-3/5 p-4 relative">
                      <h3 className="text-xl font-bold text-white mb-2 pr-8">{selectedProduct.product_name}</h3>

                      <p className="text-gray-400 text-sm mb-3">
                        {selectedProduct.search && selectedProduct.search.length > 0
                          ? selectedProduct.search.join(", ")
                          : "No description available"}
                      </p>

                      {selectedProduct.models && selectedProduct.models.length > 0 && (
                        <div className="flex items-center gap-2 mb-3">
                          <span className="text-2xl font-bold text-green-400">
                            QAR {selectedProduct.models[0].offer_price}
                          </span>
                          {selectedProduct.models[0].before_price && (
                            <span className="text-base text-gray-500 line-through">
                              QAR {selectedProduct.models[0].before_price}
                            </span>
                          )}
                          {selectedProduct.models[0].before_price && (
                            <Badge className="bg-red-600 text-white text-xs px-2 py-1">
                              {Math.round(
                                ((selectedProduct.models[0].before_price - selectedProduct.models[0].offer_price) /
                                  selectedProduct.models[0].before_price) *
                                  100,
                              )}
                              % OFF
                            </Badge>
                          )}
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-3 mb-4">
                        {selectedProduct.models &&
                          selectedProduct.models.length > 0 &&
                          selectedProduct.models[0].capacity && (
                            <div className="flex items-center gap-2 text-gray-300">
                              <Package className="h-3 w-3" />
                              <span className="text-xs">{selectedProduct.models[0].capacity}</span>
                            </div>
                          )}
                        {selectedProduct.models &&
                          selectedProduct.models.length > 0 &&
                          selectedProduct.models[0].model_number && (
                            <div className="flex items-center gap-2 text-gray-300">
                              <Tag className="h-3 w-3" />
                              <span className="text-xs">{selectedProduct.models[0].model_number}</span>
                            </div>
                          )}
                        <div className="flex items-center gap-2 text-gray-300">
                          <MapPin className="h-3 w-3" />
                          <span className="text-xs capitalize">{selectedFlyer?.shopName.replace(/-/g, " ")}</span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-300">
                          <Calendar className="h-3 w-3" />
                          <span className="text-xs">
                            {extractExpiryDate(selectedFlyer?.pages[0] || "") &&
                              `Until ${extractExpiryDate(selectedFlyer?.pages[0] || "")}`}
                          </span>
                        </div>
                      </div>

                      <Button
                        onClick={handleSimilarProducts}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white text-sm py-2"
                      >
                        <Search className="h-3 w-3 mr-2" />
                        See Similar Products from Other Stores
                      </Button>
                    </div>
                  </div>
                </Card>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12 md:py-16">
            <div className="text-4xl md:text-6xl mb-4">📄</div>
            <h3 className="text-lg md:text-xl font-semibold mb-2 text-white">No flyers available</h3>
            <p className="text-gray-400 text-sm md:text-base">Check back soon for new promotional flyers!</p>
          </div>
        )}
      </div>
    </section>
  )
}

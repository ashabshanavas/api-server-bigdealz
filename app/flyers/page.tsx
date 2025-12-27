"use client"

import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { OffersGrid } from "@/components/offers-grid"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Search, Filter, FileText, Zap } from "lucide-react"

interface FlyerStats {
  totalFlyers: number
  activeFlyers: number
  expiredFlyers: number
  totalShops: number
}

export default function FlyersPage() {
  const searchParams = useSearchParams()
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [stats, setStats] = useState<FlyerStats>({
    totalFlyers: 0,
    activeFlyers: 0,
    expiredFlyers: 0,
    totalShops: 0,
  })
  const [initialFlyer, setInitialFlyer] = useState<{
    shopName: string
    offerName: string
    pageNumber: number
    highlightItem?: string
  } | null>(null)

  useEffect(() => {
    // Check if we have URL parameters for direct flyer opening
    const shop = searchParams.get("shop")
    const offer = searchParams.get("offer")
    const page = searchParams.get("page")
    const highlight = searchParams.get("highlight")

    if (shop && offer && page) {
      setInitialFlyer({
        shopName: shop,
        offerName: offer,
        pageNumber: Number.parseInt(page, 10),
        highlightItem: highlight || undefined,
      })
    }

    // Load flyer statistics
    loadFlyerStats()
  }, [searchParams])

  const loadFlyerStats = async () => {
    try {
      const response = await fetch("/api/flyers/scan")
      if (response.ok) {
        const data = await response.json()
        const flyers = data.flyers || []

        const now = new Date()
        let activeCount = 0
        let expiredCount = 0
        const shops = new Set()

        flyers.forEach((flyer: any) => {
          shops.add(flyer.shopName)

          // Check if flyer is expired based on first page filename
          const fileName = flyer.pages[0]?.split("/").pop() || ""
          const dateMatch = fileName.match(/(\d{4}-\d{2}-\d{2})/)

          if (dateMatch) {
            const expiryDate = new Date(dateMatch[1])
            if (expiryDate < now) {
              expiredCount++
            } else {
              activeCount++
            }
          } else {
            activeCount++ // Assume active if no date found
          }
        })

        setStats({
          totalFlyers: flyers.length,
          activeFlyers: activeCount,
          expiredFlyers: expiredCount,
          totalShops: shops.size,
        })
      }
    } catch (error) {
      console.error("Error loading flyer stats:", error)
    }
  }

  const categories = [
    // { id: "all", name: "All Flyers", icon: "📄" },
    // { id: "active", name: "Active Offers", icon: "✅" },
    // { id: "expired", name: "Expired", icon: "⏰" },
    // { id: "grocery", name: "Grocery Stores", icon: "🛒" },
    // { id: "electronics", name: "Electronics", icon: "📱" },
  ]

  return (
    <div className="min-h-screen bg-gray-900">
      {/* Header Section */}
      <div className="bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 border-b border-gray-700">
        <div className="container mx-auto px-4 py-8 md:py-12">
          <div className="text-center mb-8">
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-4 flex items-center justify-center gap-3">
              <FileText className="h-8 w-8 md:h-10 md:w-10 text-cyan-400" />
              Store Flyers & Catalogs
            </h1>
            <p className="text-gray-400 text-lg max-w-2xl mx-auto">
              Browse through the latest promotional flyers from all major stores in Doha. Find the best deals and offers
              updated regularly.
            </p>
          </div>

          {/* Statistics Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <Card className="bg-gray-800/50 border-gray-700 p-4 text-center">
              <div className="text-2xl md:text-3xl font-bold text-cyan-400 mb-1">{stats.totalFlyers}</div>
              <div className="text-sm text-gray-400">Total Flyers</div>
            </Card>
            <Card className="bg-gray-800/50 border-gray-700 p-4 text-center">
              <div className="text-2xl md:text-3xl font-bold text-green-400 mb-1">{stats.activeFlyers}</div>
              <div className="text-sm text-gray-400">Active Offers</div>
            </Card>
            <Card className="bg-gray-800/50 border-gray-700 p-4 text-center">
              <div className="text-2xl md:text-3xl font-bold text-red-400 mb-1">{stats.expiredFlyers}</div>
              <div className="text-sm text-gray-400">Expired</div>
            </Card>
            <Card className="bg-gray-800/50 border-gray-700 p-4 text-center">
              <div className="text-2xl md:text-3xl font-bold text-purple-400 mb-1">{stats.totalShops}</div>
              <div className="text-sm text-gray-400">Stores</div>
            </Card>
          </div>

          {/* Search and Filter Section */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                type="text"
                placeholder="Search flyers by store name or offer..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-gray-800 border-gray-600 text-white placeholder-gray-400"
              />
            </div>
            <Button variant="outline" className="bg-gray-800 border-gray-600 text-white hover:bg-gray-700">
              <Filter className="h-4 w-4 mr-2" />
              Advanced Filters
            </Button>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex flex-wrap gap-2 justify-center">
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                  selectedCategory === category.id
                    ? "bg-cyan-600 text-white"
                    : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                }`}
              >
                <span>{category.icon}</span>
                {category.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Flyers Grid */}
      <div className="container mx-auto px-4 py-8">
        <OffersGrid
          showPagination={true}
          itemsPerPage={16}
          title="All Store Flyers"
          showViewAll={false}
          initialFlyer={initialFlyer}
        />
      </div>

      {/* Quick Tips Section */}
      <div className="bg-gray-800/50 border-t border-gray-700 py-8">
        <div className="container mx-auto px-4">
          <h3 className="text-xl font-bold text-white mb-4 text-center">
            <Zap className="inline h-5 w-5 mr-2 text-cyan-400" />
            Quick Tips
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
            <div className="text-gray-300">
              <div className="text-2xl mb-2">🔍</div>
              <p className="text-sm">Click on any flyer to view all pages in full-screen mode</p>
            </div>
            <div className="text-gray-300">
              <div className="text-2xl mb-2">📱</div>
              <p className="text-sm">Hover over items in flyers to see product details and prices</p>
            </div>
            <div className="text-gray-300">
              <div className="text-2xl mb-2">🛒</div>
              <p className="text-sm">Use the search feature to find specific products across all flyers</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

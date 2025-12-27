import { NextRequest, NextResponse } from "next/server"
import fs from "fs"
import path from "path"

// Analytics dashboard data structure
interface DashboardData {
  overview: {
    totalEvents: number
    totalSessions: number
    totalUsers: number
    averageDataCompleteness: number
    lastUpdated: string
  }
  eventBreakdown: {
    byType: Record<string, number>
    byCategory: Record<string, number>
    byPriority: Record<string, number>
  }
  timeSeries: {
    hourly: Record<string, number>
    daily: Record<string, number>
    weekly: Record<string, number>
  }
  topInteractions: {
    mostViewedFlyers: Array<{ shopName: string; offerName: string; views: number }>
    mostAddedProducts: Array<{ productName: string; adds: number }>
    mostSearchedTerms: Array<{ query: string; searches: number }>
  }
  userBehavior: {
    averageSessionDuration: number
    mostActiveHours: Array<{ hour: number; events: number }>
    deviceBreakdown: Record<string, number>
    platformBreakdown: Record<string, number>
  }
  recentActivity: Array<{
    id: string
    eventType: string
    description: string
    timestamp: string
    userId: string
    sessionId: string
    data: any
  }>
}

// GET - Retrieve analytics dashboard data
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const timeRange = searchParams.get('timeRange') || '7d' // 7d, 30d, 90d, all
    const limit = parseInt(searchParams.get('limit') || '50')

    console.log(`📊 Generating analytics dashboard for timeRange: ${timeRange}`)

    // Load analytics data
    const analyticsData = await loadAnalyticsData()
    
    if (analyticsData.length === 0) {
      return NextResponse.json({
        success: true,
        data: getEmptyDashboardData(),
        message: "No analytics data available"
      })
    }

    // Filter by time range
    const filteredData = filterDataByTimeRange(analyticsData, timeRange)
    
    // Generate dashboard data
    const dashboardData = generateDashboardData(filteredData, limit)

    return NextResponse.json({
      success: true,
      data: dashboardData,
      filters: {
        timeRange,
        limit,
        totalRecords: analyticsData.length,
        filteredRecords: filteredData.length
      }
    })

  } catch (error) {
    console.error("❌ Error generating analytics dashboard:", error)
    return NextResponse.json(
      { error: "Failed to generate analytics dashboard" },
      { status: 500 }
    )
  }
}

// Load analytics data from file
async function loadAnalyticsData(): Promise<any[]> {
  try {
    const analyticsFile = path.join(process.cwd(), "public", "data", "analytics", "analytics.jsonl")
    
    if (!fs.existsSync(analyticsFile)) {
      return []
    }

    const fileContent = fs.readFileSync(analyticsFile, "utf8")
    const lines = fileContent.split('\n').filter(line => line.trim())
    
    return lines.map(line => {
      try {
        return JSON.parse(line)
      } catch (error) {
        console.error("❌ Error parsing analytics line:", error)
        return null
      }
    }).filter(Boolean)

  } catch (error) {
    console.error("❌ Error loading analytics data:", error)
    return []
  }
}

// Filter data by time range
function filterDataByTimeRange(data: any[], timeRange: string): any[] {
  const now = new Date()
  let cutoffDate: Date

  switch (timeRange) {
    case '24h':
      cutoffDate = new Date(now.getTime() - 24 * 60 * 60 * 1000)
      break
    case '7d':
      cutoffDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      break
    case '30d':
      cutoffDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
      break
    case '90d':
      cutoffDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
      break
    case 'all':
    default:
      return data
  }

  return data.filter(event => new Date(event.timestamp) >= cutoffDate)
}

// Generate dashboard data
function generateDashboardData(data: any[], limit: number): DashboardData {
  const overview = generateOverview(data)
  const eventBreakdown = generateEventBreakdown(data)
  const timeSeries = generateTimeSeries(data)
  const topInteractions = generateTopInteractions(data)
  const userBehavior = generateUserBehavior(data)
  const recentActivity = generateRecentActivity(data, limit)

  return {
    overview,
    eventBreakdown,
    timeSeries,
    topInteractions,
    userBehavior,
    recentActivity
  }
}

// Generate overview statistics
function generateOverview(data: any[]) {
  const sessions = new Set(data.map(event => event.sessionId))
  const users = new Set(data.map(event => event.userId))
  const totalCompleteness = data.reduce((sum, event) => sum + (event.eventMetadata?.dataCompleteness || 0), 0)

  return {
    totalEvents: data.length,
    totalSessions: sessions.size,
    totalUsers: users.size,
    averageDataCompleteness: data.length > 0 ? totalCompleteness / data.length : 0,
    lastUpdated: new Date().toISOString()
  }
}

// Generate event breakdown
function generateEventBreakdown(data: any[]) {
  const byType: Record<string, number> = {}
  const byCategory: Record<string, number> = {}
  const byPriority: Record<string, number> = {}

  data.forEach(event => {
    // Count by event type
    byType[event.eventType] = (byType[event.eventType] || 0) + 1
    
    // Count by category
    const category = event.eventMetadata?.category || 'unknown'
    byCategory[category] = (byCategory[category] || 0) + 1
    
    // Count by priority
    const priority = event.eventMetadata?.priority || 'low'
    byPriority[priority] = (byPriority[priority] || 0) + 1
  })

  return { byType, byCategory, byPriority }
}

// Generate time series data
function generateTimeSeries(data: any[]) {
  const hourly: Record<string, number> = {}
  const daily: Record<string, number> = {}
  const weekly: Record<string, number> = {}

  data.forEach(event => {
    const date = new Date(event.timestamp)
    
    // Hourly breakdown
    const hourKey = date.toISOString().slice(0, 13) + ':00:00.000Z'
    hourly[hourKey] = (hourly[hourKey] || 0) + 1
    
    // Daily breakdown
    const dayKey = date.toISOString().slice(0, 10)
    daily[dayKey] = (daily[dayKey] || 0) + 1
    
    // Weekly breakdown
    const weekStart = new Date(date)
    weekStart.setDate(date.getDate() - date.getDay())
    const weekKey = weekStart.toISOString().slice(0, 10)
    weekly[weekKey] = (weekly[weekKey] || 0) + 1
  })

  return { hourly, daily, weekly }
}

// Generate top interactions
function generateTopInteractions(data: any[]) {
  // Most viewed flyers
  const flyerViews = data
    .filter(event => event.eventType === 'flyer_view')
    .reduce((acc, event) => {
      const key = `${event.data.shopName || 'Unknown'} - ${event.data.offerName || 'Unknown'}`
      if (!acc[key]) {
        acc[key] = {
          shopName: event.data.shopName || 'Unknown',
          offerName: event.data.offerName || 'Unknown',
          flyerId: event.data.flyerId,
          views: 0,
          uniqueUsers: new Set()
        }
      }
      acc[key].views++
      acc[key].uniqueUsers.add(event.userId)
      return acc
    }, {} as Record<string, any>)

  const mostViewedFlyers = Object.values(flyerViews)
    .map((flyer: any) => ({
      shopName: flyer.shopName,
      offerName: flyer.offerName,
      flyerId: flyer.flyerId,
      views: flyer.views,
      uniqueUsers: flyer.uniqueUsers.size
    }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 10)

  // Most added products (combines both product_add_to_list and flyer_item_add_to_cart)
  const productAdds = data
    .filter(event => event.eventType === 'product_add_to_list' || event.eventType === 'flyer_item_add_to_cart')
    .reduce((acc, event) => {
      const key = event.data.productName || event.data.itemName || 'Unknown Product'
      if (!acc[key]) {
        acc[key] = {
          productName: event.data.productName || event.data.itemName || 'Unknown Product',
          productId: event.data.productId || event.data.itemId,
          brand: event.data.brand || event.data.itemBrand,
          category: event.data.category || event.data.itemCategory,
          adds: 0,
          totalQuantity: 0,
          uniqueUsers: new Set()
        }
      }
      acc[key].adds++
      acc[key].totalQuantity += event.data.quantity || 1
      acc[key].uniqueUsers.add(event.userId)
      return acc
    }, {} as Record<string, any>)

  const mostAddedProducts = Object.values(productAdds)
    .map((product: any) => ({
      productName: product.productName,
      productId: product.productId,
      brand: product.brand,
      category: product.category,
      adds: product.adds,
      totalQuantity: product.totalQuantity,
      uniqueUsers: product.uniqueUsers.size
    }))
    .sort((a, b) => b.adds - a.adds)
    .slice(0, 10)

  // Most searched terms
  const searches = data
    .filter(event => event.eventType === 'search')
    .reduce((acc, event) => {
      const query = event.data.query || 'Unknown'
      if (!acc[query]) {
        acc[query] = {
          query: query,
          searches: 0,
          uniqueUsers: new Set()
        }
      }
      acc[query].searches++
      acc[query].uniqueUsers.add(event.userId)
      return acc
    }, {} as Record<string, any>)

  const mostSearchedTerms = Object.values(searches)
    .map((search: any) => ({
      query: search.query,
      searches: search.searches,
      uniqueUsers: search.uniqueUsers.size
    }))
    .sort((a, b) => b.searches - a.searches)
    .slice(0, 10)

  return {
    mostViewedFlyers,
    mostAddedProducts,
    mostSearchedTerms
  }
}

// Generate user behavior insights
function generateUserBehavior(data: any[]) {
  const deviceBreakdown: Record<string, number> = {}
  const platformBreakdown: Record<string, number> = {}
  const hourlyActivity: Record<number, number> = {}

  data.forEach(event => {
    // Device breakdown
    const os = event.deviceInfo?.os || 'Unknown'
    deviceBreakdown[os] = (deviceBreakdown[os] || 0) + 1
    
    // Platform breakdown
    const platform = event.platform || 'Unknown'
    platformBreakdown[platform] = (platformBreakdown[platform] || 0) + 1
    
    // Hourly activity
    const hour = new Date(event.timestamp).getHours()
    hourlyActivity[hour] = (hourlyActivity[hour] || 0) + 1
  })

  // Calculate average session duration (simplified)
  const sessionDurations: Record<string, number[]> = {}
  data.forEach(event => {
    if (!sessionDurations[event.sessionId]) {
      sessionDurations[event.sessionId] = []
    }
    sessionDurations[event.sessionId].push(new Date(event.timestamp).getTime())
  })

  const avgSessionDuration = Object.values(sessionDurations)
    .map(timestamps => {
      if (timestamps.length < 2) return 0
      const sorted = timestamps.sort((a, b) => a - b)
      return sorted[sorted.length - 1] - sorted[0]
    })
    .filter(duration => duration > 0)
    .reduce((sum, duration) => sum + duration, 0) / Object.keys(sessionDurations).length || 0

  return {
    averageSessionDuration: avgSessionDuration / 1000, // Convert to seconds
    mostActiveHours: Object.entries(hourlyActivity)
      .map(([hour, events]) => ({ hour: parseInt(hour), events }))
      .sort((a, b) => b.events - a.events)
      .slice(0, 24),
    deviceBreakdown,
    platformBreakdown
  }
}

// Generate recent activity
function generateRecentActivity(data: any[], limit: number) {
  return data
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, limit)
    .map(event => ({
      id: event.id,
      eventType: event.eventType,
      description: event.eventMetadata?.description || 'Unknown event',
      timestamp: event.timestamp,
      userId: event.userId,
      sessionId: event.sessionId,
      data: event.data
    }))
}

// Get empty dashboard data
function getEmptyDashboardData(): DashboardData {
  return {
    overview: {
      totalEvents: 0,
      totalSessions: 0,
      totalUsers: 0,
      averageDataCompleteness: 0,
      lastUpdated: new Date().toISOString()
    },
    eventBreakdown: {
      byType: {},
      byCategory: {},
      byPriority: {}
    },
    timeSeries: {
      hourly: {},
      daily: {},
      weekly: {}
    },
    topInteractions: {
      mostViewedFlyers: [],
      mostAddedProducts: [],
      mostSearchedTerms: []
    },
    userBehavior: {
      averageSessionDuration: 0,
      mostActiveHours: [],
      deviceBreakdown: {},
      platformBreakdown: {}
    },
    recentActivity: []
  }
}
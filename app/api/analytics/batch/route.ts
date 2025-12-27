import { NextRequest, NextResponse } from "next/server"
import fs from "fs"
import path from "path"

// Analytics event types and their metadata
const EVENT_TYPES = {
  // Flyer interactions
  flyer_view: {
    category: 'flyer_interaction',
    description: 'User viewed a flyer',
    priority: 'high',
    requiresData: ['flyerId', 'shopName', 'offerName']
  },
  flyer_share: {
    category: 'flyer_interaction',
    description: 'User shared a flyer',
    priority: 'medium',
    requiresData: ['flyerId', 'shopName', 'offerName']
  },
  flyer_shop_click: {
    category: 'flyer_interaction',
    description: 'User clicked shop link in flyer',
    priority: 'high',
    requiresData: ['flyerId', 'shopName', 'shopUrl']
  },
  flyer_item_click: {
    category: 'flyer_interaction',
    description: 'User clicked on item in flyer',
    priority: 'high',
    requiresData: ['flyerId', 'itemPath', 'itemName']
  },

  // Product interactions
  product_view: {
    category: 'product_interaction',
    description: 'User viewed a product',
    priority: 'medium',
    requiresData: ['productId', 'productName']
  },
  product_add_to_list: {
    category: 'product_interaction',
    description: 'User added product to shopping list',
    priority: 'high',
    requiresData: ['productId', 'productName', 'quantity']
  },

  // Search and navigation
  search: {
    category: 'navigation',
    description: 'User performed a search',
    priority: 'medium',
    requiresData: ['query', 'resultsCount']
  },
  filter_usage: {
    category: 'navigation',
    description: 'User applied a filter',
    priority: 'low',
    requiresData: ['filterType', 'filterValue']
  },
  page_view: {
    category: 'navigation',
    description: 'User viewed a page',
    priority: 'low',
    requiresData: ['pageName']
  },

  // Session tracking
  session_start: {
    category: 'session',
    description: 'User session started',
    priority: 'low',
    requiresData: []
  },
  session_end: {
    category: 'session',
    description: 'User session ended',
    priority: 'low',
    requiresData: []
  },

  // Errors
  error: {
    category: 'error',
    description: 'Application error occurred',
    priority: 'high',
    requiresData: ['error', 'context']
  }
}

// Analytics data structure
interface AnalyticsEvent {
  eventType: string
  timestamp: string
  sessionId: string
  userId: string
  platform: string
  appVersion: string
  data: {
    [key: string]: any
    timestamp: number
  }
}

// Enhanced analytics record with additional metadata
interface AnalyticsRecord extends AnalyticsEvent {
  id: string
  processedAt: string
  eventMetadata: {
    category: string
    description: string
    priority: string
    dataCompleteness: number
    missingFields: string[]
  }
  userAgent?: string
  ipAddress?: string
  geoLocation?: {
    country?: string
    city?: string
    timezone?: string
  }
  deviceInfo?: {
    screenSize?: string
    os?: string
    browser?: string
  }
}

// POST - Receive analytics events
export async function POST(request: NextRequest) {
  try {
    const { events } = await request.json()
    
    if (!events || !Array.isArray(events)) {
      return NextResponse.json(
        { error: "Invalid request: events array is required" },
        { status: 400 }
      )
    }

    console.log(`📊 Received ${events.length} analytics events`)

    // Get client information
    const userAgent = request.headers.get('user-agent') || 'unknown'
    const ipAddress = getClientIP(request)
    
    // Process each event
    const processedEvents: AnalyticsRecord[] = events.map((event: AnalyticsEvent) => {
      return processAnalyticsEvent(event, userAgent, ipAddress)
    })

    // Store events in analytics file
    await storeAnalyticsEvents(processedEvents)

    // Generate analytics summary
    const summary = generateAnalyticsSummary(processedEvents)

    // Log important events
    logImportantEvents(processedEvents)

    return NextResponse.json({
      success: true,
      message: `Processed ${events.length} analytics events`,
      summary,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error("❌ Error processing analytics events:", error)
    return NextResponse.json(
      { error: "Failed to process analytics events" },
      { status: 500 }
    )
  }
}

// GET - Retrieve analytics data (for admin dashboard)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '100')
    const eventType = searchParams.get('eventType')
    const sessionId = searchParams.get('sessionId')
    const userId = searchParams.get('userId')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    const analyticsData = await loadAnalyticsData()
    
    // Apply filters
    let filteredData = analyticsData

    if (eventType) {
      filteredData = filteredData.filter(event => event.eventType === eventType)
    }

    if (sessionId) {
      filteredData = filteredData.filter(event => event.sessionId === sessionId)
    }

    if (userId) {
      filteredData = filteredData.filter(event => event.userId === userId)
    }

    if (startDate) {
      const start = new Date(startDate)
      filteredData = filteredData.filter(event => new Date(event.timestamp) >= start)
    }

    if (endDate) {
      const end = new Date(endDate)
      filteredData = filteredData.filter(event => new Date(event.timestamp) <= end)
    }

    // Apply limit and sort by timestamp (newest first)
    const limitedData = filteredData
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit)

    return NextResponse.json({
      success: true,
      data: limitedData,
      total: filteredData.length,
      limit,
      filters: {
        eventType,
        sessionId,
        userId,
        startDate,
        endDate
      }
    })

  } catch (error) {
    console.error("❌ Error retrieving analytics data:", error)
    return NextResponse.json(
      { error: "Failed to retrieve analytics data" },
      { status: 500 }
    )
  }
}

// Process individual analytics event
function processAnalyticsEvent(
  event: AnalyticsEvent, 
  userAgent: string, 
  ipAddress: string
): AnalyticsRecord {
  const eventType = event.eventType
  const eventConfig = EVENT_TYPES[eventType as keyof typeof EVENT_TYPES]

  // Validate event type
  if (!eventConfig) {
    console.warn(`⚠️ Unknown event type: ${eventType}`)
  }

  // Calculate data completeness
  const requiredFields = eventConfig?.requiresData || []
  const providedFields = Object.keys(event.data || {})
  const missingFields = requiredFields.filter(field => !providedFields.includes(field))
  const dataCompleteness = requiredFields.length > 0 
    ? ((requiredFields.length - missingFields.length) / requiredFields.length) * 100 
    : 100

  // Generate unique ID
  const id = `analytics_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

  // Create enhanced record
  const record: AnalyticsRecord = {
    ...event,
    id,
    processedAt: new Date().toISOString(),
    eventMetadata: {
      category: eventConfig?.category || 'unknown',
      description: eventConfig?.description || 'Unknown event type',
      priority: eventConfig?.priority || 'low',
      dataCompleteness,
      missingFields
    },
    userAgent,
    ipAddress,
    deviceInfo: extractDeviceInfo(userAgent)
  }

  return record
}

// Store analytics events in file
async function storeAnalyticsEvents(events: AnalyticsRecord[]) {
  try {
    const analyticsDir = path.join(process.cwd(), "public", "data", "analytics")
    const analyticsFile = path.join(analyticsDir, "analytics.jsonl")

    // Ensure directory exists
    if (!fs.existsSync(analyticsDir)) {
      fs.mkdirSync(analyticsDir, { recursive: true })
    }

    // Append events to file
    const lines = events.map(event => JSON.stringify(event))
    fs.appendFileSync(analyticsFile, lines.join('\n') + '\n')

    console.log(`💾 Stored ${events.length} analytics events`)

    // Also create a summary file for quick access
    await updateAnalyticsSummary(events)

  } catch (error) {
    console.error("❌ Error storing analytics events:", error)
    throw error
  }
}

// Load analytics data from file
async function loadAnalyticsData(): Promise<AnalyticsRecord[]> {
  try {
    const analyticsFile = path.join(process.cwd(), "public", "data", "analytics", "analytics.jsonl")
    
    if (!fs.existsSync(analyticsFile)) {
      return []
    }

    const fileContent = fs.readFileSync(analyticsFile, "utf8")
    const lines = fileContent.split('\n').filter(line => line.trim())
    
    return lines.map(line => {
      try {
        return JSON.parse(line) as AnalyticsRecord
      } catch (error) {
        console.error("❌ Error parsing analytics line:", error)
        return null
      }
    }).filter(Boolean) as AnalyticsRecord[]

  } catch (error) {
    console.error("❌ Error loading analytics data:", error)
    return []
  }
}

// Generate analytics summary
function generateAnalyticsSummary(events: AnalyticsRecord[]) {
  const summary = {
    totalEvents: events.length,
    eventTypes: {} as Record<string, number>,
    categories: {} as Record<string, number>,
    priorities: {} as Record<string, number>,
    sessions: new Set<string>(),
    users: new Set<string>(),
    averageDataCompleteness: 0,
    timeRange: {
      start: null as string | null,
      end: null as string | null
    }
  }

  let totalCompleteness = 0
  let minTime: string | null = null
  let maxTime: string | null = null

  events.forEach(event => {
    // Count event types
    summary.eventTypes[event.eventType] = (summary.eventTypes[event.eventType] || 0) + 1
    
    // Count categories
    const category = event.eventMetadata.category
    summary.categories[category] = (summary.categories[category] || 0) + 1
    
    // Count priorities
    const priority = event.eventMetadata.priority
    summary.priorities[priority] = (summary.priorities[priority] || 0) + 1
    
    // Track sessions and users
    summary.sessions.add(event.sessionId)
    summary.users.add(event.userId)
    
    // Calculate data completeness
    totalCompleteness += event.eventMetadata.dataCompleteness
    
    // Track time range
    const eventTime = new Date(event.timestamp)
    if (!minTime || eventTime < new Date(minTime)) {
      minTime = event.timestamp
    }
    if (!maxTime || eventTime > new Date(maxTime)) {
      maxTime = event.timestamp
    }
  })

  summary.averageDataCompleteness = events.length > 0 ? totalCompleteness / events.length : 0
  summary.timeRange.start = minTime
  summary.timeRange.end = maxTime

  return {
    ...summary,
    sessions: summary.sessions.size,
    users: summary.users.size
  }
}

// Update analytics summary file
async function updateAnalyticsSummary(events: AnalyticsRecord[]) {
  try {
    const summaryDir = path.join(process.cwd(), "public", "data", "analytics")
    const summaryFile = path.join(summaryDir, "summary.json")
    
    const summary = generateAnalyticsSummary(events)
    const summaryData = {
      lastUpdated: new Date().toISOString(),
      summary
    }
    
    fs.writeFileSync(summaryFile, JSON.stringify(summaryData, null, 2))
    
  } catch (error) {
    console.error("❌ Error updating analytics summary:", error)
  }
}

// Log important events
function logImportantEvents(events: AnalyticsRecord[]) {
  const importantEvents = events.filter(event => 
    event.eventMetadata.priority === 'high' || 
    event.eventType === 'error' ||
    event.eventType === 'product_add_to_list' ||
    event.eventType === 'flyer_shop_click'
  )

  if (importantEvents.length > 0) {
    console.log(`🚨 ${importantEvents.length} important events detected:`)
    importantEvents.forEach(event => {
      console.log(`  - ${event.eventType}: ${event.eventMetadata.description}`)
      if (event.data) {
        console.log(`    Data:`, event.data)
      }
    })
  }
}

// Extract device information from user agent
function extractDeviceInfo(userAgent: string) {
  const deviceInfo: any = {}
  
  // Extract OS
  if (userAgent.includes('Android')) {
    deviceInfo.os = 'Android'
  } else if (userAgent.includes('iOS')) {
    deviceInfo.os = 'iOS'
  } else if (userAgent.includes('Windows')) {
    deviceInfo.os = 'Windows'
  } else if (userAgent.includes('Mac')) {
    deviceInfo.os = 'macOS'
  } else if (userAgent.includes('Linux')) {
    deviceInfo.os = 'Linux'
  }

  // Extract browser
  if (userAgent.includes('Chrome')) {
    deviceInfo.browser = 'Chrome'
  } else if (userAgent.includes('Safari')) {
    deviceInfo.browser = 'Safari'
  } else if (userAgent.includes('Firefox')) {
    deviceInfo.browser = 'Firefox'
  } else if (userAgent.includes('Edge')) {
    deviceInfo.browser = 'Edge'
  }

  return deviceInfo
}

// Get client IP address
function getClientIP(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for')
  const realIP = request.headers.get('x-real-ip')
  
  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  
  if (realIP) {
    return realIP
  }
  
  return 'unknown'
}
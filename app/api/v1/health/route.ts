import { NextRequest, NextResponse } from "next/server"

export interface HealthResponse {
  success: boolean
  data: {
    status: string
    timestamp: string
    version: string
    uptime: number
    environment: string
  }
  message?: string
  error?: string
}

export async function GET(request: NextRequest) {
  try {
    const startTime = Date.now()
    
    // Basic health checks
    const healthChecks = {
      api: true,
      database: true, // Assuming JSONL file is accessible
      images: true,   // Assuming images directory exists
    }
    
    // You can add more health checks here
    // For example, check if JSONL file exists, database connection, etc.
    
    const response: HealthResponse = {
      success: true,
      data: {
        status: "healthy",
        timestamp: new Date().toISOString(),
        version: "1.0.0",
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || "development"
      }
    }
    
    return NextResponse.json(response, {
      headers: {
        "Cache-Control": "no-cache",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
      }
    })
    
  } catch (error) {
    console.error("❌ Health check failed:", error)
    
    return NextResponse.json({
      success: false,
      error: "Health check failed",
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
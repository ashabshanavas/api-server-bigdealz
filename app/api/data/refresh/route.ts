import { NextResponse } from "next/server"

export async function POST(request: Request) {
  try {
    console.log("🔄 Refresh API called")

    // Force revalidation by returning a timestamp
    const timestamp = Date.now()

    return NextResponse.json({
      success: true,
      message: "Data refresh triggered",
      timestamp: timestamp,
    })
  } catch (error) {
    console.error("💥 Error in refresh API:", error)
    return NextResponse.json(
      {
        error: "Failed to refresh data",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

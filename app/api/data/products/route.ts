import { NextResponse } from "next/server"
import fs from "fs"
import path from "path"

export async function GET() {
  try {
    // Read from the actual JSONL file
    const filePath = path.join(process.cwd(), "public", "data", "products.jsonl")
    
    if (!fs.existsSync(filePath)) {
      console.log("❌ JSONL file not found, returning empty data")
      return new NextResponse("", {
        status: 200,
        headers: {
          "Content-Type": "text/plain",
          "Cache-Control": "no-cache",
        },
      })
    }

    const fileContent = fs.readFileSync(filePath, "utf8")
    console.log(`✅ Read ${fileContent.length} bytes from JSONL file`)
    
    // Return the JSONL data as plain text
    return new NextResponse(fileContent, {
      status: 200,
      headers: {
        "Content-Type": "text/plain",
        "Cache-Control": "no-cache",
      },
    })
  } catch (error) {
    console.error("Error serving JSONL data:", error)
    return new NextResponse("Error loading data", { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const newProduct = await request.json()

    // In a real application, you would append to a file or database
    // For now, we'll just log it and return success
    console.log("New product to append:", newProduct)

    // Here you would normally append to the JSONL file
    // For demo purposes, we'll just return success
    return NextResponse.json({
      success: true,
      message: "Product added successfully (demo mode)",
    })
  } catch (error) {
    console.error("Error appending to JSONL:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to add product",
      },
      { status: 500 },
    )
  }
}

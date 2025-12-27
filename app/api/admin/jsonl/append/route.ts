import { NextResponse } from "next/server"
import fs from "fs"
import path from "path"

export async function POST(request: Request) {
  try {
    console.log("🔥 JSONL APPEND API CALLED")

    const productData = await request.json()
    console.log("📦 Received product data:", JSON.stringify(productData, null, 2))

    // Validate the product data
    if (!productData.product_name) {
      console.error("❌ Missing product name")
      return NextResponse.json({ error: "Product name is required" }, { status: 400 })
    }

    if (!productData.models || !Array.isArray(productData.models) || productData.models.length === 0) {
      console.error("❌ Missing or invalid models")
      return NextResponse.json({ error: "At least one model is required" }, { status: 400 })
    }

    // Ensure search terms exist
    if (!productData.search || !Array.isArray(productData.search) || productData.search.length === 0) {
      productData.search = [productData.product_name.toLowerCase()]
    }

    // Ensure image path exists
    if (!productData.image_path) {
      productData.image_path = `/placeholder.svg?height=300&width=400&text=${encodeURIComponent(productData.product_name)}`
    }

    // EXACT PATH AS REQUESTED: public/data/products.jsonl
    const filePath = path.join(process.cwd(), "public", "data", "products.jsonl")
    console.log("📁 EXACT File path:", filePath)

    // Ensure the directory exists
    const dirPath = path.dirname(filePath)
    if (!fs.existsSync(dirPath)) {
      console.log("📂 Creating directory:", dirPath)
      fs.mkdirSync(dirPath, { recursive: true })
    }

    // Convert the product data to JSONL format (single line JSON)
    const jsonlLine = JSON.stringify(productData)
    console.log("📝 JSONL line to append:", jsonlLine)

    // APPEND to the file (not overwrite)
    console.log("✍️ APPENDING to file...")
    fs.appendFileSync(filePath, jsonlLine + "\n", "utf8")

    // Verify the file was written by reading it back
    console.log("🔍 Verifying file write...")
    const fileContent = fs.readFileSync(filePath, "utf8")
    const lines = fileContent.split("\n").filter((line) => line.trim())

    console.log("✅ File updated successfully!")
    console.log("📊 Total lines in file:", lines.length)
    console.log("🔍 Last line added:", lines[lines.length - 1])
    console.log("📄 File size:", fileContent.length, "bytes")

    // Return success response
    return NextResponse.json({
      success: true,
      message: "Product added successfully to JSONL file",
      filePath: filePath,
      totalLines: lines.length,
      lastLine: lines[lines.length - 1],
      fileSize: fileContent.length,
    })
  } catch (error) {
    console.error("💥 Error appending to JSONL file:", error)
    return NextResponse.json(
      {
        error: "Failed to append to JSONL file",
        details: error instanceof Error ? error.message : "Unknown error",
        stack: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 },
    )
  }
}

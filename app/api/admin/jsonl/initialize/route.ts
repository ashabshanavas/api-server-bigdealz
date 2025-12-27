import { NextResponse } from "next/server"
import fs from "fs"
import path from "path"

export async function POST(request: Request) {
  try {
    console.log("🔧 Initializing JSONL file...")

    // Define the path to the JSONL file
    const filePath = path.join(process.cwd(), "public", "data", "products.jsonl")
    console.log("📁 File path:", filePath)

    // Ensure the directory exists
    const dirPath = path.dirname(filePath)
    if (!fs.existsSync(dirPath)) {
      console.log("📂 Creating directory:", dirPath)
      fs.mkdirSync(dirPath, { recursive: true })
    }

    // Check if file already exists and has content
    if (fs.existsSync(filePath)) {
      const existingContent = fs.readFileSync(filePath, "utf8")
      if (existingContent.trim()) {
        console.log("✅ JSONL file already exists with content")
        const lines = existingContent.split("\n").filter((line) => line.trim())
        return NextResponse.json({
          success: true,
          message: "JSONL file already exists",
          totalLines: lines.length,
          fileSize: existingContent.length,
        })
      }
    }

    // Sample data to initialize the file
    const sampleData = [
      {
        product_name: "LAMB CARCASS (HALF / WHOLE)",
        search: ["Lamb", "Lamb Carcass", "Half Lamb", "Whole Lamb"],
        models: [
          {
            before_price: null,
            offer_price: 49.75,
            capacity: "Half/Whole",
            model_number: "",
          },
        ],
        image_path:
          "C:/Users/zackr/OneDrive/Desktop/D4D/D4D/download/d4d_images_webp/Al Meera/Ain Khaled Anniversary/cropped_items/2025-06-04_page_1_item_5.webp",
      },
      {
        product_name: "SAMSUNG 65 UHD 4K SMART TV",
        search: ["Samsung", "TV", "Smart TV", "4K", "65 inch"],
        models: [
          {
            before_price: 2499,
            offer_price: 1599,
            capacity: '65"',
            model_number: "UA65DU7000UXZN",
          },
        ],
        image_path:
          "C:/Users/zackr/OneDrive/Desktop/D4D/D4D/download/d4d_images_webp/Carrefour/Electronics Sale/cropped_items/samsung_tv.webp",
      },
      {
        product_name: "FRESH MILK",
        search: ["Milk", "Fresh Milk", "Dairy"],
        models: [
          {
            before_price: 3.5,
            offer_price: 2.8,
            capacity: "1L",
            model_number: "FM001",
          },
        ],
        image_path:
          "C:/Users/zackr/OneDrive/Desktop/D4D/D4D/download/d4d_images_webp/SPAR/Dairy Sale/cropped_items/fresh_milk.webp",
      },
    ]

    // Convert to JSONL format
    const jsonlContent = sampleData.map((item) => JSON.stringify(item)).join("\n") + "\n"

    // Write the file
    fs.writeFileSync(filePath, jsonlContent, "utf8")

    console.log("✅ JSONL file initialized successfully")
    console.log("📊 Total lines:", sampleData.length)
    console.log("📄 File size:", jsonlContent.length, "bytes")

    return NextResponse.json({
      success: true,
      message: "JSONL file initialized successfully",
      totalLines: sampleData.length,
      fileSize: jsonlContent.length,
    })
  } catch (error) {
    console.error("💥 Error initializing JSONL file:", error)
    return NextResponse.json(
      {
        error: "Failed to initialize JSONL file",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

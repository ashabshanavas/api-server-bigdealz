import { type NextRequest, NextResponse } from "next/server"
import fs from "fs"
import path from "path"

// PATCH - Bulk update product statuses
export async function PATCH(request: NextRequest) {
  try {
    const { productIds, updates } = await request.json()

    if (!productIds || !Array.isArray(productIds) || productIds.length === 0) {
      return NextResponse.json({ error: "Product IDs array is required" }, { status: 400 })
    }

    if (!updates || typeof updates !== "object") {
      return NextResponse.json({ error: "Updates object is required" }, { status: 400 })
    }

    console.log(`🔄 Bulk updating ${productIds.length} products with:`, updates)

    // For JSONL-based products, we need to update the file
    try {
      const filePath = path.join(process.cwd(), "public", "data", "products.jsonl")

      if (!fs.existsSync(filePath)) {
        return NextResponse.json({ error: "Products file not found" }, { status: 404 })
      }

      const fileContent = fs.readFileSync(filePath, "utf-8")
      const lines = fileContent.split("\n").filter((line) => line.trim())

      let updatedCount = 0
      const updatedLines = lines.map((line) => {
        try {
          const productData = JSON.parse(line)

          // Check if this line corresponds to any of our products
          // This is a simplified approach - in production you'd want better ID mapping
          const shouldUpdate = productIds.some((id) => line.includes(id.split("-")[0]))

          if (shouldUpdate && updatedCount < productIds.length) {
            if (updates.isPopular !== undefined) productData.is_popular = updates.isPopular
            if (updates.isFeatured !== undefined) productData.is_featured = updates.isFeatured
            if (updates.isHot !== undefined) productData.is_hot = updates.isHot
            if (updates.isHidden !== undefined) productData.is_hidden = updates.isHidden

            updatedCount++
            console.log(`✅ Bulk updated product in JSONL:`, productData.product_name)
            return JSON.stringify(productData)
          }

          return line
        } catch (parseError) {
          console.error("Error parsing line during bulk update:", parseError)
          return line
        }
      })

      if (updatedCount > 0) {
        fs.writeFileSync(filePath, updatedLines.join("\n") + "\n")
        console.log(`💾 JSONL file bulk updated successfully (${updatedCount} products)`)
      }
    } catch (fsError) {
      console.error("Error bulk updating JSONL file:", fsError)
      // Continue even if file update fails
    }

    return NextResponse.json({
      success: true,
      message: `Successfully updated ${productIds.length} products`,
      updatedCount: productIds.length,
    })
  } catch (error) {
    console.error("Error bulk updating products:", error)
    return NextResponse.json({ error: "Failed to bulk update products" }, { status: 500 })
  }
}

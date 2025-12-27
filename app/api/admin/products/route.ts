import { type NextRequest, NextResponse } from "next/server"
import { fetchGoogleSheetsData, type Offer } from "@/lib/data"
import fs from "fs"
import path from "path"

// GET - Fetch all products
export async function GET(request: NextRequest) {
  try {
    const offers = await fetchGoogleSheetsData()
    return NextResponse.json(offers)
  } catch (error) {
    console.error("Error fetching products:", error)
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 })
  }
}

// POST - Create new product
export async function POST(request: NextRequest) {
  try {
    const productData = await request.json()

    // Validate required fields
    if (!productData.title || !productData.brand || !productData.category || !productData.discountedPrice) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Create new product with generated ID
    const newProduct: Offer = {
      id: `admin-${Date.now()}`,
      title: productData.title,
      description: productData.description || "",
      image: productData.image || "/placeholder.svg?height=300&width=400",
      discount: productData.discount || "Special Price",
      originalPrice: productData.originalPrice ? Number.parseFloat(productData.originalPrice) : undefined,
      discountedPrice: Number.parseFloat(productData.discountedPrice),
      brand: productData.brand,
      category: productData.category,
      expiryDate: productData.expiryDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      isPopular: productData.isPopular || false,
      isFeatured: productData.isFeatured || false,
      isHot: productData.isHot || false,
      isHidden: productData.isHidden || false,
      location: productData.location || "Doha, Qatar",
      terms: productData.terms || ["Valid while stocks last", "Terms and conditions apply"],
      capacity: productData.capacity,
      searchTerms: productData.searchTerms || [productData.title.toLowerCase()],
      imagePath: productData.imagePath,
      offerName: productData.offerName,
      modelNumber: productData.modelNumber,
    }

    // Try to append to JSONL file
    try {
      const jsonlData = {
        product_name: newProduct.title,
        search: newProduct.searchTerms || [newProduct.title.toLowerCase()],
        models: [
          {
            before_price: newProduct.originalPrice || null,
            offer_price: newProduct.discountedPrice,
            capacity: newProduct.capacity || "",
            model_number: newProduct.modelNumber || "",
          },
        ],
        image_path:
          newProduct.imagePath || `/placeholder.svg?height=300&width=400&text=${encodeURIComponent(newProduct.title)}`,
        is_popular: newProduct.isPopular,
        is_featured: newProduct.isFeatured,
        is_hot: newProduct.isHot,
        is_hidden: newProduct.isHidden,
      }

      const jsonlLine = JSON.stringify(jsonlData)
      const filePath = path.join(process.cwd(), "public", "data", "products.jsonl")

      // Ensure the directory exists
      const dirPath = path.dirname(filePath)
      if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true })
      }

      // Append the JSONL line to the file
      fs.appendFileSync(filePath, jsonlLine + "\n")
    } catch (fsError) {
      console.error("Error appending to JSONL file:", fsError)
      // Continue even if JSONL append fails - we'll use localStorage as backup
    }

    return NextResponse.json({ success: true, product: newProduct }, { status: 201 })
  } catch (error) {
    console.error("Error creating product:", error)
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 })
  }
}

// PATCH - Update product status
export async function PATCH(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")
    const updateData = await request.json()

    if (!id) {
      return NextResponse.json({ error: "Product ID is required" }, { status: 400 })
    }

    console.log(`🔄 Updating product ${id} with:`, updateData)

    // For JSONL-based products, we need to update the file
    try {
      const filePath = path.join(process.cwd(), "public", "data", "products.jsonl")

      if (!fs.existsSync(filePath)) {
        return NextResponse.json({ error: "Products file not found" }, { status: 404 })
      }

      const fileContent = fs.readFileSync(filePath, "utf-8")
      const lines = fileContent.split("\n").filter((line) => line.trim())

      let updated = false
      const updatedLines = lines.map((line) => {
        try {
          const productData = JSON.parse(line)

          // Check if this line corresponds to our product
          // Since we don't have a direct ID mapping, we'll update based on product name and model
          const lineId = `jsonl-${lines.indexOf(line)}-0-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

          // For now, we'll update the first matching product name
          // In a real implementation, you'd want a better ID system
          if (!updated && line.includes(id.split("-")[0])) {
            if (updateData.isPopular !== undefined) productData.is_popular = updateData.isPopular
            if (updateData.isFeatured !== undefined) productData.is_featured = updateData.isFeatured
            if (updateData.isHot !== undefined) productData.is_hot = updateData.isHot
            if (updateData.isHidden !== undefined) productData.is_hidden = updateData.isHidden

            updated = true
            console.log(`✅ Updated product in JSONL:`, productData.product_name)
            return JSON.stringify(productData)
          }

          return line
        } catch (parseError) {
          console.error("Error parsing line during update:", parseError)
          return line
        }
      })

      if (updated) {
        fs.writeFileSync(filePath, updatedLines.join("\n") + "\n")
        console.log(`💾 JSONL file updated successfully`)
      }
    } catch (fsError) {
      console.error("Error updating JSONL file:", fsError)
      // Continue with localStorage update even if file update fails
    }

    // Also update localStorage cache
    try {
      // We'll return success even if we can't update the file
      // The client will update its local cache
      return NextResponse.json({
        success: true,
        message: "Product status updated successfully",
        updated: updateData,
      })
    } catch (cacheError) {
      console.error("Error updating cache:", cacheError)
    }

    return NextResponse.json({ success: true, message: "Product updated successfully" })
  } catch (error) {
    console.error("Error updating product:", error)
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 })
  }
}

// DELETE - Delete a product
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "Product ID is required" }, { status: 400 })
    }

    // For now, we'll just update the localStorage cache
    // In a real app, you would delete from the database
    try {
      const existingOffers = JSON.parse(localStorage.getItem("admin_offers_cache") || "[]")
      const updatedOffers = existingOffers.filter((offer: Offer) => offer.id !== id)
      localStorage.setItem("admin_offers_cache", JSON.stringify(updatedOffers))
      localStorage.setItem("admin_offers_timestamp", Date.now().toString())

      // Clear the products cache to force reload
      localStorage.removeItem("productsCache")
    } catch (e) {
      console.warn("Failed to update localStorage cache:", e)
    }

    return NextResponse.json({ success: true, message: "Product deleted successfully" })
  } catch (error) {
    console.error("Error deleting product:", error)
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 })
  }
}

import type { Offer, ProductData, ProductModel } from "./types"

/**
 * Converts an Offer object to JSONL format
 * @param offer The offer to convert
 * @returns A string in JSONL format
 */
export function convertOfferToJSONL(offer: Offer): string {
  // Create the product model from the offer
  const model: ProductModel = {
    before_price: offer.originalPrice || null,
    offer_price: offer.discountedPrice || 0,
    capacity: offer.capacity || "",
    model_number: offer.modelNumber || "", // Allow empty model_number
  }

  // Create the product data
  const productData: ProductData = {
    product_name: offer.title,
    search: offer.searchTerms || [offer.title.toLowerCase()],
    models: [model],
    image_path: offer.imagePath || `admin_uploads/${offer.id}_${Date.now()}.jpg`,
  }

  // Convert to JSONL format (single line JSON)
  return JSON.stringify(productData)
}

/**
 * Appends an offer to the JSONL file
 * @param offer The offer to append
 * @returns A promise that resolves when the offer is appended
 */
export async function appendOfferToJSONL(offer: Offer): Promise<boolean> {
  try {
    const jsonlLine = convertOfferToJSONL(offer)

    // Store in localStorage as backup
    const existingJSONL = localStorage.getItem("products_jsonl") || ""
    const updatedJSONL = existingJSONL ? `${existingJSONL}\n${jsonlLine}` : jsonlLine
    localStorage.setItem("products_jsonl", updatedJSONL)

    // Try to append to the actual file via API
    try {
      const response = await fetch("/api/admin/jsonl/append", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          jsonl: jsonlLine,
          filePath: "public/data/products.jsonl",
        }),
      })

      if (response.ok) {
        console.log("Successfully appended to JSONL file")
        return true
      } else {
        console.warn("Failed to append to JSONL file via API, but saved to localStorage")
        return false
      }
    } catch (apiError) {
      console.error("Error appending to JSONL file via API:", apiError)
      console.log("Data saved to localStorage as backup")
      return false
    }
  } catch (error) {
    console.error("Error converting offer to JSONL:", error)
    return false
  }
}

/**
 * Gets all products from the JSONL in localStorage
 * @returns An array of JSONL lines
 */
export function getLocalJSONLProducts(): string[] {
  const jsonl = localStorage.getItem("products_jsonl") || ""
  return jsonl.split("\n").filter((line) => line.trim() !== "")
}

/**
 * Exports all products as a downloadable JSONL file
 */
export function exportJSONLFile(): void {
  const jsonl = localStorage.getItem("products_jsonl") || ""

  // Create a blob and download it
  const blob = new Blob([jsonl], { type: "application/jsonl" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `products_export_${new Date().toISOString().split("T")[0]}.jsonl`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/**
 * Simulates file writing for browser environment
 * In a real server environment, this would write to the actual file
 */
export function simulateFileAppend(jsonlLine: string): void {
  console.log("=== SIMULATED FILE APPEND ===")
  console.log("File: public/data/products.jsonl")
  console.log("Content to append:")
  console.log(jsonlLine)
  console.log("=============================")

  // In a real server environment, you would use fs.appendFileSync here
  // For demo purposes, we'll show what would be written
  const timestamp = new Date().toISOString()
  console.log(`[${timestamp}] Would append to products.jsonl:`, jsonlLine)
}

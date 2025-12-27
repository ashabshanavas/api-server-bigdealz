import { NextResponse } from "next/server"
import fs from "fs"
import path from "path"

export async function GET() {
  try {
    const filePath = path.join(process.cwd(), "public", "data", "products.jsonl")

    if (!fs.existsSync(filePath)) {
      return NextResponse.json({
        exists: false,
        message: "JSONL file does not exist",
        path: filePath,
      })
    }

    const fileContent = fs.readFileSync(filePath, "utf8")
    const lines = fileContent.split("\n").filter((line) => line.trim())

    return NextResponse.json({
      exists: true,
      path: filePath,
      totalLines: lines.length,
      fileSize: fileContent.length,
      lastFewLines: lines.slice(-3), // Show last 3 lines
      message: `File exists with ${lines.length} products`,
    })
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to check file status",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

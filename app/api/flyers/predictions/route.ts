import { NextRequest, NextResponse } from "next/server"
import fs from "fs"
import path from "path"

function normalize(str: string) {
  return str
    .replace(/\\/g, "/") // backslashes to slashes
    .replace(/^\/+|\/+$/g, "") // trim leading/trailing slashes
    .replace(/\s+/g, " ") // collapse whitespace
    .trim()
    .toLowerCase();
}

function extractRelativePath(fullPath: string) {
  const match = fullPath.replace(/\\/g, "/").match(/d4d_images_webp\/(.+)$/i);
  return match ? match[1] : null;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const shopParam = searchParams.get("shop")
  const offerParam = searchParams.get("offer")
  const fileParam = searchParams.get("file")
  if (!shopParam || !offerParam || !fileParam) {
    return NextResponse.json({ success: false, error: "Missing shop, offer, or file parameter" }, { status: 400 })
  }

  const predictionsPath = path.join(process.cwd(), "public", "data", "prediction.json")
  let predictions = []
  try {
    const fileContent = fs.readFileSync(predictionsPath, "utf8")
    predictions = JSON.parse(fileContent)
  } catch (e) {
    return NextResponse.json({ success: false, error: "Could not read predictions.json" }, { status: 500 })
  }

  // Build the relative path for this flyer page
  // e.g. Al Meera/Filipino Products/2025-06-18_page_1.webp
  const relPath = normalize(`${shopParam}/${offerParam}/${fileParam}`)

  let objects = []
  for (const pred of predictions) {
    const predRelPath = extractRelativePath(pred.path || pred.item_path || "")
    if (!predRelPath) continue;
    if (normalize(predRelPath) === relPath) {
      if (Array.isArray(pred.objects)) {
        objects.push(...pred.objects)
      } else {
        objects.push(pred)
      }
    }
  }

  return NextResponse.json({ success: true, shop: shopParam, offer: offerParam, file: fileParam, objects })
}
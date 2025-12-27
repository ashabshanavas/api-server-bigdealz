import { openai } from "@ai-sdk/openai"
import { generateText } from "ai"
import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { itemName, keywords, offers } = await request.json()

    if (!itemName || !Array.isArray(keywords) || !Array.isArray(offers)) {
      return NextResponse.json({ error: "Invalid request data" }, { status: 400 })
    }

    const offerTexts = offers
      .slice(0, 20) // Limit for API efficiency
      .map((offer: any, index: number) => `${index}: ${offer.title} - ${offer.description} - ${offer.brand}`)
      .join("\n")

    const { text } = await generateText({
      model: openai("gpt-4o-mini"),
      system: `You are a smart shopping assistant that matches user items with store offers. 
Analyze the offers and determine which ones best match the user's item.

Consider:
- Exact product matches
- Brand matches
- Category matches  
- Similar products
- Seasonal relevance

Return a JSON array of matches with scores 0-100 and brief reasoning:
[
  {
    "offerIndex": 0,
    "relevanceScore": 95,
    "reasoning": "Exact product match"
  }
]

Only include matches with score > 30. Sort by relevance score descending.`,
      prompt: `User is looking for: "${itemName}"
Keywords: ${keywords.join(", ")}

Available offers:
${offerTexts}

Find the best matches and explain why they match.`,
    })

    const matches = JSON.parse(text) as { offerIndex: number; relevanceScore: number; reasoning: string }[]

    const results = matches
      .filter((match) => match.offerIndex < offers.length)
      .map((match) => ({
        offer: offers[match.offerIndex],
        relevanceScore: match.relevanceScore,
        reasoning: match.reasoning,
      }))
      .sort((a, b) => b.relevanceScore - a.relevanceScore)

    return NextResponse.json(results)
  } catch (error) {
    console.error("Error matching offers:", error)
    return NextResponse.json([])
  }
}

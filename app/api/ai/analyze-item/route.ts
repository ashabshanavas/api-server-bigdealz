import { openai } from "@ai-sdk/openai"
import { generateText } from "ai"
import { type NextRequest, NextResponse } from "next/server"

interface ItemSuggestion {
  item: string
  category: string
  description: string
  confidence: number
  keywords: string[]
}

interface AnalysisResult {
  suggestions: ItemSuggestion[]
  isAmbiguous: boolean
  originalQuery: string
}

export async function POST(request: NextRequest) {
  try {
    const { query } = await request.json()

    if (!query || typeof query !== "string") {
      return NextResponse.json({ error: "Query is required" }, { status: 400 })
    }

    const { text } = await generateText({
      model: openai("gpt-4o-mini"),
      system: `You are a smart shopping assistant that helps categorize shopping items. When a user enters an item, analyze it and provide suggestions.

For ambiguous items (like "apple" which could be fruit or iPhone), provide multiple interpretations.
For clear items (like "milk" or "iPhone 15"), provide one clear suggestion.

Categories should be one of: Electronics, Groceries, Fashion, Beauty, Health, Home, Sports, Books, Toys, Automotive, Other

Return a JSON object with this structure:
{
  "suggestions": [
    {
      "item": "specific item name",
      "category": "category name", 
      "description": "brief description",
      "confidence": 0.95,
      "keywords": ["keyword1", "keyword2", "keyword3"]
    }
  ],
  "isAmbiguous": true/false,
  "originalQuery": "user input"
}

If ambiguous, provide 2-4 most likely interpretations.
If clear, provide 1 suggestion with high confidence.
Keywords should help match with store offers.`,
      prompt: `Analyze this shopping item: "${query}"

Consider context clues and provide the most likely interpretations. For example:
- "apple" could be fruit OR Apple iPhone/MacBook
- "milk" is clearly dairy product
- "samsung" could be phone, TV, or other electronics
- "bread" is clearly food item

Provide helpful keywords that would match store flyers and offers.`,
    })

    const result = JSON.parse(text) as AnalysisResult
    return NextResponse.json({
      ...result,
      originalQuery: query,
    })
  } catch (error) {
    console.error("Error analyzing item:", error)

    // Fallback response
    const fallback: AnalysisResult = {
      suggestions: [
        {
          item: request.body ? JSON.parse(await request.text()).query : "Unknown item",
          category: "Other",
          description: "Basic item analysis",
          confidence: 0.5,
          keywords: [request.body ? JSON.parse(await request.text()).query?.toLowerCase() : "unknown"],
        },
      ],
      isAmbiguous: false,
      originalQuery: request.body ? JSON.parse(await request.text()).query : "Unknown",
    }

    return NextResponse.json(fallback)
  }
}

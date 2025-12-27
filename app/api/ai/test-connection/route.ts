import { openai } from "@ai-sdk/openai"
import { generateText } from "ai"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    const { text } = await generateText({
      model: openai("gpt-4o-mini"),
      prompt: "Say 'AI connection successful' if you can read this.",
    })

    console.log("AI Test Response:", text)
    const isSuccessful = text.toLowerCase().includes("successful")

    return NextResponse.json({
      success: isSuccessful,
      message: text,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error("AI Connection Test Failed:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    )
  }
}

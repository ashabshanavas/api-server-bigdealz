"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { fetchLocalJSONLData } from "@/lib/data"

export function DebugPanel() {
  const [isVisible, setIsVisible] = useState(false)
  const [debugData, setDebugData] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  const testJSONLFile = async () => {
    setLoading(true)
    try {
      // Test JSONL file loading
      const offers = await fetchLocalJSONLData()

      setDebugData({
        offersCount: offers.length,
        firstOffer: offers[0] || null,
        brands: Array.from(new Set(offers.map((offer) => offer.brand))),
        categories: Array.from(new Set(offers.map((offer) => offer.category))),
        timestamp: new Date().toISOString(),
      })
    } catch (error) {
      setDebugData({
        error: error.message,
        timestamp: new Date().toISOString(),
      })
    }
    setLoading(false)
  }

  if (!isVisible) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <Button onClick={() => setIsVisible(true)} variant="outline" size="sm">
          Debug JSONL
        </Button>
      </div>
    )
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-96">
      <Card className="modern-card">
        <CardHeader>
          <CardTitle className="flex justify-between items-center text-gray-900 dark:text-gray-100">
            JSONL File Debug
            <Button onClick={() => setIsVisible(false)} variant="ghost" size="sm">
              ×
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={testJSONLFile} disabled={loading} className="w-full modern-button-primary">
            {loading ? "Testing..." : "Test JSONL File"}
          </Button>

          {debugData && (
            <div className="text-xs space-y-2 max-h-96 overflow-auto">
              {debugData.error ? (
                <div className="text-red-500">Error: {debugData.error}</div>
              ) : (
                <>
                  <div>
                    <strong>Offers Found:</strong> {debugData.offersCount}
                  </div>
                  <div>
                    <strong>Timestamp:</strong> {debugData.timestamp}
                  </div>

                  {debugData.brands && (
                    <div>
                      <strong>Brands Found:</strong>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {debugData.brands.map((brand, index) => (
                          <span key={index} className="bg-blue-100 dark:bg-blue-900 px-2 py-1 rounded text-xs">
                            {brand}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {debugData.categories && (
                    <div>
                      <strong>Categories Found:</strong>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {debugData.categories.map((category, index) => (
                          <span key={index} className="bg-green-100 dark:bg-green-900 px-2 py-1 rounded text-xs">
                            {category}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {debugData.firstOffer && (
                    <>
                      <div>
                        <strong>First Offer:</strong>
                      </div>
                      <pre className="bg-gray-100 dark:bg-gray-800 p-2 rounded text-xs overflow-auto max-h-32">
                        {JSON.stringify(debugData.firstOffer, null, 2)}
                      </pre>
                    </>
                  )}
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

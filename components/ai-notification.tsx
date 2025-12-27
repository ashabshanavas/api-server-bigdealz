"use client"

import { useState, useEffect } from "react"
import { X, Sparkles, ShoppingCart, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import Link from "next/link"

export function AINotification() {
  const [isVisible, setIsVisible] = useState(false)
  const [isClosing, setIsClosing] = useState(false)

  useEffect(() => {
    const hasSeenNotification = localStorage.getItem("ai-shopping-notification-seen")

    if (!hasSeenNotification) {
      const timer = setTimeout(() => {
        setIsVisible(true)
      }, 3000)

      return () => clearTimeout(timer)
    }
  }, [])

  const handleClose = () => {
    setIsClosing(true)
    setTimeout(() => {
      setIsVisible(false)
      localStorage.setItem("ai-shopping-notification-seen", "true")
    }, 300)
  }

  const handleTryNow = () => {
    localStorage.setItem("ai-shopping-notification-seen", "true")
    setIsClosing(true)
    setTimeout(() => {
      setIsVisible(false)
    }, 300)
  }

  if (!isVisible) return null

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-sm">
      <Card className={`modern-notification ${isClosing ? "animate-out" : ""}`}>
        <CardContent className="p-0">
          {/* Blue Header */}
          <div className="bg-accent p-4 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm">AI Shopping Assistant</h3>
                  <p className="text-xs opacity-90">New feature available</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleClose}
                className="h-6 w-6 text-white/80 hover:text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Content */}
          <div className="p-4 space-y-4">
            <div>
              <h4 className="font-semibold text-sm text-gray-900 dark:text-gray-100 mb-2">Smart Shopping Lists</h4>
              <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                Let AI analyze your shopping list and find the best deals across all stores in Doha.
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
              <ShoppingCart className="h-3 w-3" />
              <span>Compare prices • Find deals • Save money</span>
            </div>

            <div className="flex gap-2">
              <Link href="/shopping-list" className="flex-1" onClick={handleTryNow}>
                <Button className="w-full modern-button-primary text-xs h-8 flex items-center justify-center gap-1">
                  Try now
                  <ArrowRight className="h-3 w-3" />
                </Button>
              </Link>
              <Button variant="outline" onClick={handleClose} className="modern-button-secondary text-xs h-8 px-3">
                Later
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

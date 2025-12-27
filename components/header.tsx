"use client"

import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { Search, MapPin, Menu, Bell, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { useLanguage } from "@/components/language-provider"
import { cities } from "@/lib/data"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { useRouter, usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

export function Header() {
  const { language, setLanguage, t } = useLanguage()
  const [selectedCity, setSelectedCity] = useState("Doha")
  const [searchQuery, setSearchQuery] = useState("")
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [suggestedTags] = useState([
    "Fresh Milk",
    "Chocolate",
    "Bread",
    "Eggs",
    "Chicken",
    "Rice",
    "Butter",
    "Cheese",
    "Coffee",
    "Tea",
  ])

  const router = useRouter()
  const pathname = usePathname()

  const handleSearch = (query: string) => {
    if (query.trim()) {
      // Search functionality can be implemented later
      console.log("Search:", query.trim())
    }
  }

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-gray-900/95 backdrop-blur-lg border-b border-blue-500/20">
      <div className="container mx-auto px-4">
        <div className="flex h-20 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center hover:opacity-80 transition-opacity">
            <div className="relative h-12 w-48 sm:w-56 md:w-64 flex-shrink-0">
              <Image
                src="/images/big-dealz-logo-dark.png"
                alt="Big Dealz Logo"
                fill
                className="object-contain object-left"
                priority
              />
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-8">
            <Link
              href="/"
              className={cn(
                "text-sm font-medium transition-colors",
                pathname === "/" ? "text-blue-400 font-semibold" : "text-gray-300 hover:text-blue-400",
              )}
            >
              {t("nav.home")}
            </Link>
            <Link
              href="/flyers"
              className={cn(
                "text-sm font-medium transition-colors",
                pathname === "/flyers" || pathname.startsWith("/flyers")
                  ? "text-blue-400 font-semibold"
                  : "text-gray-300 hover:text-blue-400",
              )}
            >
              Flyers
            </Link>
          </nav>

          {/* Search Bar - Desktop */}
          <div className="hidden xl:flex items-center flex-1 max-w-md mx-6 relative">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder={t("search.placeholder")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleSearch(searchQuery)
                  }
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                className="pl-10 h-10 bg-gray-800/50 border-gray-700 text-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50"
              />

              {/* Suggested Tags */}
              {showSuggestions && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-gray-800 border border-gray-700 rounded-lg p-3 shadow-xl z-50">
                  <div className="text-sm text-gray-400 mb-2">Popular searches:</div>
                  <div className="flex flex-wrap gap-2">
                    {suggestedTags.map((tag) => (
                      <button
                        key={tag}
                        onClick={() => {
                          handleSearch(tag)
                          setShowSuggestions(false)
                        }}
                        className="px-3 py-1 text-sm bg-gray-700 hover:bg-blue-600 hover:text-white text-gray-300 rounded-md transition-colors"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center space-x-3">
            {/* Notifications */}
            <Button variant="ghost" size="icon" className="text-gray-400 hover:text-blue-400 relative h-10 w-10">
              <Bell className="h-5 w-5" />
              <div className="absolute -top-1 -right-1 w-2 h-2 bg-blue-500 rounded-full"></div>
            </Button>


            {/* City Selector */}
            <Select value={selectedCity} onValueChange={setSelectedCity}>
              <SelectTrigger className="w-auto border-gray-700 text-gray-300 bg-gray-800/50 hover:border-blue-500 text-sm h-10">
                <div className="flex items-center space-x-2">
                  <MapPin className="h-4 w-4" />
                  <SelectValue />
                </div>
              </SelectTrigger>
              <SelectContent className="bg-gray-800 border-gray-700">
                {cities.map((city) => (
                  <SelectItem key={city} value={city} className="text-gray-200 focus:bg-blue-600">
                    {city}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Beta Version Button */}
            <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white hidden sm:inline-flex px-4 h-10 text-sm font-medium shadow-lg shadow-blue-500/25">
              <Sparkles className="h-3.5 w-3.5 mr-1.5 animate-pulse" />
              Beta Version
            </Button>

            {/* Mobile Menu */}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden text-gray-400 hover:text-blue-400 h-10 w-10">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[280px] bg-gray-900 border-gray-700">
                <nav className="flex flex-col space-y-4 mt-6">
                  <Link
                    href="/"
                    className={cn(
                      "text-base font-medium transition-colors",
                      pathname === "/" ? "text-blue-400 font-semibold" : "text-gray-300 hover:text-blue-400",
                    )}
                  >
                    {t("nav.home")}
                  </Link>
                  <Link
                    href="/flyers"
                    className={cn(
                      "text-base font-medium transition-colors",
                      pathname === "/flyers" || pathname.startsWith("/flyers")
                        ? "text-blue-400 font-semibold"
                        : "text-gray-300 hover:text-blue-400",
                    )}
                  >
                    Flyers
                  </Link>

                  <div className="pt-4 border-t border-gray-700">
                    <div className="space-y-4">
                      <Button className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white h-10 font-medium shadow-lg shadow-blue-500/25">
                        <Sparkles className="h-3.5 w-3.5 mr-1.5 animate-pulse" />
                        Beta Version
                      </Button>
                    </div>
                  </div>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="xl:hidden pb-3 relative">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder={t("search.placeholder")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleSearch(searchQuery)
                }
              }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
              className="pl-10 h-10 bg-gray-800/50 border-gray-700 text-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50"
            />

            {/* Suggested Tags - Mobile */}
            {showSuggestions && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-gray-800 border border-gray-700 rounded-lg p-3 shadow-xl z-50">
                <div className="text-sm text-gray-400 mb-2">Popular searches:</div>
                <div className="flex flex-wrap gap-2">
                  {suggestedTags.map((tag) => (
                    <button
                      key={tag}
                      onClick={() => {
                        handleSearch(tag)
                        setShowSuggestions(false)
                      }}
                      className="px-3 py-1 text-sm bg-gray-700 hover:bg-blue-600 hover:text-white text-gray-300 rounded-md transition-colors"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

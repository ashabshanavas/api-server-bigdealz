"use client"

import type React from "react"

import { useState } from "react"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
} from "@/components/ui/pagination"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react"

interface CustomPaginationProps {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  className?: string
  showPageInput?: boolean
}

export function CustomPagination({
  currentPage,
  totalPages,
  onPageChange,
  className = "",
  showPageInput = true,
}: CustomPaginationProps) {
  const [pageInputValue, setPageInputValue] = useState<string>(currentPage.toString())
  const [inputError, setInputError] = useState<boolean>(false)

  if (totalPages <= 1) return null

  const getVisiblePages = () => {
    const delta = 1 // Show fewer page numbers on mobile
    const range = []
    const rangeWithDots = []

    for (let i = Math.max(2, currentPage - delta); i <= Math.min(totalPages - 1, currentPage + delta); i++) {
      range.push(i)
    }

    if (currentPage - delta > 2) {
      rangeWithDots.push(1, "...")
    } else {
      rangeWithDots.push(1)
    }

    rangeWithDots.push(...range)

    if (currentPage + delta < totalPages - 1) {
      rangeWithDots.push("...", totalPages)
    } else if (totalPages > 1) {
      rangeWithDots.push(totalPages)
    }

    return rangeWithDots
  }

  const handlePageInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPageInputValue(e.target.value)
    setInputError(false)
  }

  const handlePageInputSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const pageNumber = Number.parseInt(pageInputValue, 10)

    if (isNaN(pageNumber) || pageNumber < 1 || pageNumber > totalPages) {
      setInputError(true)
      return
    }

    onPageChange(pageNumber)
  }

  const handleFirstPage = () => {
    onPageChange(1)
    setPageInputValue("1")
  }

  const handleLastPage = () => {
    onPageChange(totalPages)
    setPageInputValue(totalPages.toString())
  }

  const visiblePages = getVisiblePages()

  return (
    <div className={`flex flex-col sm:flex-row items-center justify-between gap-4 ${className}`}>
      <Pagination className="flex-1">
        <PaginationContent className="flex flex-wrap justify-center gap-1">
          <PaginationItem className="hidden sm:inline-block">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={handleFirstPage}
              disabled={currentPage <= 1}
            >
              <ChevronsLeft className="h-4 w-4" />
              <span className="sr-only">First page</span>
            </Button>
          </PaginationItem>

          <PaginationItem>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => {
                if (currentPage > 1) {
                  onPageChange(currentPage - 1)
                  setPageInputValue((currentPage - 1).toString())
                }
              }}
              disabled={currentPage <= 1}
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="sr-only">Previous page</span>
            </Button>
          </PaginationItem>

          {visiblePages.map((page, index) => (
            <PaginationItem key={index} className="hidden sm:inline-block">
              {page === "..." ? (
                <PaginationEllipsis />
              ) : (
                <PaginationLink
                  onClick={() => {
                    onPageChange(page as number)
                    setPageInputValue((page as number).toString())
                  }}
                  isActive={currentPage === page}
                  className="cursor-pointer h-8 w-8 p-0 flex items-center justify-center"
                >
                  {page}
                </PaginationLink>
              )}
            </PaginationItem>
          ))}

          <PaginationItem>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => {
                if (currentPage < totalPages) {
                  onPageChange(currentPage + 1)
                  setPageInputValue((currentPage + 1).toString())
                }
              }}
              disabled={currentPage >= totalPages}
            >
              <ChevronRight className="h-4 w-4" />
              <span className="sr-only">Next page</span>
            </Button>
          </PaginationItem>

          <PaginationItem className="hidden sm:inline-block">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={handleLastPage}
              disabled={currentPage >= totalPages}
            >
              <ChevronsRight className="h-4 w-4" />
              <span className="sr-only">Last page</span>
            </Button>
          </PaginationItem>
        </PaginationContent>
      </Pagination>

      {showPageInput && (
        <form onSubmit={handlePageInputSubmit} className="flex items-center gap-2">
          <div className="text-sm text-gray-400 whitespace-nowrap">
            Page {currentPage} of {totalPages}
          </div>
          <div className="relative">
            <Input
              type="text"
              value={pageInputValue}
              onChange={handlePageInputChange}
              className={`w-16 h-8 px-2 text-center fresh-input ${inputError ? "border-red-500" : ""}`}
              aria-label="Go to page"
            />
            {inputError && (
              <div className="absolute -bottom-6 left-0 text-xs text-red-500 whitespace-nowrap">
                Enter a valid page (1-{totalPages})
              </div>
            )}
          </div>
          <Button type="submit" variant="outline" size="sm" className="h-8 fresh-button-secondary">
            Go
          </Button>
        </form>
      )}
    </div>
  )
}

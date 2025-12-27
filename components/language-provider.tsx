"use client"

import type React from "react"
import { createContext, useContext, useState } from "react"

type Language = "en" | "ar"

interface LanguageContextType {
  language: Language
  setLanguage: (lang: Language) => void
  t: (key: string) => string
}

const translations = {
  en: {
    "nav.home": "Home",
    "nav.categories": "Categories",
    "nav.offers": "Offers",
    "nav.saved": "Saved",
    "nav.account": "Account",
    "hero.title": "Discover Amazing Deals in Doha",
    "hero.subtitle": "Find the best offers from top brands and save money on everything you love",
    "search.placeholder": "Search for brands, categories, or keywords...",
    "city.select": "Select City",
    "categories.featured": "Featured Categories",
    "brands.top": "Top Brands",
    "offers.latest": "Latest Offers",
    "offers.popular": "Popular Offers",
    "offers.view_details": "View Flyer",
    "offers.get_offer": "Get Offer",
    "filter.all": "All",
    "filter.category": "Category",
    "filter.brand": "Brand",
    "filter.discount": "Discount",
    "sort.newest": "Newest",
    "sort.popular": "Most Popular",
    "sort.ending_soon": "Ending Soon",
  },
  ar: {
    "nav.home": "الرئيسية",
    "nav.categories": "الفئات",
    "nav.offers": "العروض",
    "nav.saved": "المحفوظة",
    "nav.account": "الحساب",
    "hero.title": "اكتشف عروض مذهلة في الدوحة",
    "hero.subtitle": "اعثر على أفضل العروض من أفضل العلامات التجارية ووفر المال على كل ما تحبه",
    "search.placeholder": "البحث عن العلامات التجارية أو الفئات أو الكلمات المفتاحية...",
    "city.select": "اختر المدينة",
    "categories.featured": "الفئات المميزة",
    "brands.top": "أفضل العلامات التجارية",
    "offers.latest": "أحدث العروض",
    "offers.popular": "العروض الشائعة",
    "offers.view_details": "عرض المنشور",
    "offers.get_offer": "احصل على العرض",
    "filter.all": "الكل",
    "filter.category": "الفئة",
    "filter.brand": "العلامة التجارية",
    "filter.discount": "الخصم",
    "sort.newest": "الأحدث",
    "sort.popular": "الأكثر شعبية",
    "sort.ending_soon": "ينتهي قريباً",
  },
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>("en")

  const t = (key: string): string => {
    return translations[language][key as keyof (typeof translations)["en"]] || key
  }

  return <LanguageContext.Provider value={{ language, setLanguage, t }}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider")
  }
  return context
}

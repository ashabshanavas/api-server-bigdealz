import { HeroSection } from "@/components/hero-section"
import { OffersGrid } from "@/components/offers-grid"
import { NewsletterSection } from "@/components/newsletter-section"
import { Footer } from "@/components/footer"
import { MobileNav } from "@/components/mobile-nav"
import { DebugPanel } from "@/components/debug-panel"
import { AINotification } from "@/components/ai-notification"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background transition-colors duration-300">
      <main className="-mt-24 md:-mt-20 pt-24 md:pt-20">
        <HeroSection />
        <section id="offers-section">
          <OffersGrid showPagination={true} itemsPerPage={12} />
        </section>
        <NewsletterSection />
      </main>
      <Footer />
      <MobileNav />
      <DebugPanel />
      <AINotification />
    </div>
  )
}

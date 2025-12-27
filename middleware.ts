import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/**
 * Middleware to redirect /images/* requests to Supabase Storage
 * 
 * This maintains backward compatibility with existing image URLs:
 * /images/{shop}/{offer}/{file} → Supabase Storage URL
 */
export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  
  // Only handle /images/* paths
  if (pathname.startsWith('/images/')) {
    // Extract the image path after /images/
    const imagePath = pathname.replace('/images/', '')
    
    // Supabase configuration
    const supabaseUrl = 'https://api.bigdealz.org'
    const bucketName = 'flyers'
    
    // Construct Supabase Storage URL
    // URL decode the path to handle spaces and special characters
    const decodedPath = decodeURIComponent(imagePath)
    const supabaseStorageUrl = `${supabaseUrl}/storage/v1/object/public/${bucketName}/${decodedPath}`
    
    // Redirect to Supabase Storage (301 = permanent redirect)
    return NextResponse.redirect(supabaseStorageUrl, 301)
  }
  
  return NextResponse.next()
}

export const config = {
  matcher: '/images/:path*'
}


# Plan: Storing Flyer Images in Supabase Storage - Static Next.js App

## Overview
**Goal**: Move ALL flyer images from local filesystem (`public/images/`) to Supabase Storage buckets, enabling a fully static Next.js deployment with no filesystem dependencies.

**Key Points**:
- ✅ All images stored in Supabase Storage (no local files)
- ✅ Next.js app becomes fully static (can use `next export`)
- ✅ No filesystem reads at runtime
- ✅ All image URLs point to Supabase Storage
- ✅ API routes fetch from Supabase database (which stores storage URLs)

---

## 1. Supabase Storage Setup

### 1.1 Create Storage Bucket
- **Bucket Name**: `flyers` (or `flyer-images`)
- **Public Access**: Yes (for public image URLs)
- **File Size Limit**: Configure based on image sizes (e.g., 10MB per file)
- **Allowed MIME Types**: `image/webp`, `image/jpeg`, `image/jpg`, `image/png`

### 1.2 Storage Structure
```
flyers/
  ├── {shop-name}/
  │   ├── {offer-name}/
  │   │   ├── page_1.webp
  │   │   ├── page_2.webp
  │   │   ├── ...
  │   │   └── cropped_items/  (optional, if needed)
  │   │       ├── item_1.webp
  │   │       └── ...
```

**Alternative Structure** (flatter):
```
flyers/
  ├── {shop-name}-{offer-name}-page-1.webp
  ├── {shop-name}-{offer-name}-page-2.webp
  └── ...
```

**Recommended**: First structure (nested) - easier to manage and matches current filesystem structure.

---

## 2. Database Schema Updates

### 2.1 Update `flyer_pages` Table
Add storage-related fields:

```sql
ALTER TABLE flyer_pages ADD COLUMN IF NOT EXISTS storage_path TEXT;
ALTER TABLE flyer_pages ADD COLUMN IF NOT EXISTS storage_bucket TEXT DEFAULT 'flyers';
ALTER TABLE flyer_pages ADD COLUMN IF NOT EXISTS file_size INTEGER;
ALTER TABLE flyer_pages ADD COLUMN IF NOT EXISTS mime_type TEXT;
```

### 2.2 Storage Path Format
- **Format**: `{shop-name}/{offer-name}/{filename}`
- **Example**: `al-meera/anniversary/2025-06-04_page_1.webp`
- **Full URL**: `https://{project-ref}.supabase.co/storage/v1/object/public/flyers/{shop-name}/{offer-name}/{filename}`

---

## 3. Migration Strategy (One-Time Process)

### 3.1 Pre-Migration: Upload All Images to Supabase
**This is a one-time migration script** (run locally before deploying static site):

1. **Scan local filesystem** (`public/images/`) - **ONLY DURING MIGRATION**
2. **For each image file**:
   - Read file from local filesystem
   - Upload to Supabase Storage bucket
   - Store storage path in database
   - Store Supabase Storage URL in `page_url` column
3. **After migration**: Remove `public/images/` directory (or keep as backup)

### 3.2 Post-Migration: Static Deployment
- ✅ No more filesystem access needed
- ✅ All images served from Supabase Storage
- ✅ Next.js can be built as static site (`next export`)
- ✅ Deploy to any static hosting (Vercel, Netlify, GitHub Pages, etc.)

### 3.2 Migration Script Flow (Run Once, Before Static Deployment)
```
ONE-TIME MIGRATION SCRIPT (run locally):

For each shop directory in public/images/:
  For each offer directory:
    For each page image:
      1. Read file from public/images/{shop}/{offer}/{file}
      2. Upload to Supabase Storage: flyers/{shop}/{offer}/{file}
      3. Get public URL: https://{project}.supabase.co/storage/v1/object/public/flyers/{shop}/{offer}/{file}
      4. Insert/Update in flyer_pages table:
         - page_url = Full Supabase Storage URL (absolute)
         - storage_path = {shop}/{offer}/{file}
         - storage_bucket = 'flyers'
         - file_size = file size
         - mime_type = image/webp (or detected)
      5. Also update flyers table:
         - thumbnail_url = Supabase Storage URL of first page

After migration completes:
  - Verify all images accessible via Supabase URLs
  - Remove public/images/ directory (or archive)
  - Build Next.js as static site
  - Deploy static site
```

### 3.3 URL Format
- **Current**: `/images/{shop}/{offer}/{file}` (relative path)
- **New**: `https://{project-ref}.supabase.co/storage/v1/object/public/flyers/{shop}/{offer}/{file}` (absolute URL)

---

## 4. API Response Format

### 4.1 API Response Format (Fully Static)
The API will ONLY return Supabase Storage URLs (absolute URLs):

**Before (Local Filesystem)**:
```json
{
  "pages": [
    "/images/al-meera/anniversary/page_1.webp"  // Relative path
  ]
}
```

**After (Supabase Storage)**:
```json
{
  "pages": [
    "https://xyz.supabase.co/storage/v1/object/public/flyers/al-meera/anniversary/page_1.webp"  // Absolute URL
  ]
}
```

**Important**: 
- ✅ All URLs are absolute (full Supabase Storage URLs)
- ✅ No relative paths
- ✅ Works in static deployment
- ✅ Images load from Supabase CDN

### 4.2 URL Generation
- **Option A**: Store full URL in database (`page_url` column)
- **Option B**: Store path only, generate URL in API
  - Formula: `https://{SUPABASE_URL}/storage/v1/object/public/{bucket}/{storage_path}`

**Recommended**: Option B (store path, generate URL) - more flexible if Supabase URL changes.

---

## 5. Upload Process (New Flyers) - Admin Only

**Note**: Since the app is static, new flyer uploads must be done via:
- Admin API endpoint (server-side)
- Or Supabase Dashboard directly
- Or separate admin service (not part of static site)

### 5.1 Admin Upload Flow
1. Admin uploads flyer images via admin panel
2. Images uploaded to Supabase Storage bucket
3. Metadata saved to database:
   - Flyer record in `flyers` table
   - Page records in `flyer_pages` table with storage paths

### 5.2 Upload Options (Since App is Static)

**Option A: Separate Admin Service**
- Deploy a separate Next.js API route (not static)
- Or use a serverless function (Vercel, Netlify Functions)
- Handles file uploads to Supabase Storage

**Option B: Supabase Dashboard**
- Admin uploads directly via Supabase Storage UI
- Then runs script to update database

**Option C: Admin API Endpoint (Serverless Function)**
```
POST /api/admin/flyers/upload
Content-Type: multipart/form-data

Body:
  - shop_name: string
  - offer_name: string
  - expiry_date: date (optional)
  - files: File[] (multiple image files)
```

**Upload Steps**:
1. Validate files (size, type, count)
2. Upload each file to Supabase Storage
3. Get public URLs
4. Create/update flyer record in Supabase database
5. Create flyer_pages records
6. Return success with flyer data
7. Trigger static site rebuild (if using ISR/SSG)

---

## 6. Supabase Storage Configuration

### 6.1 Bucket Policies (RLS)
```sql
-- Allow public read access
CREATE POLICY "Public read access for flyers bucket"
ON storage.objects FOR SELECT
USING (bucket_id = 'flyers');

-- Allow authenticated uploads (for admin)
CREATE POLICY "Authenticated uploads"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'flyers' 
  AND auth.role() = 'authenticated'
);

-- Allow authenticated updates/deletes
CREATE POLICY "Authenticated updates"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'flyers' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Authenticated deletes"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'flyers' 
  AND auth.role() = 'authenticated'
);
```

### 6.2 Service Role Key
- Use **service role key** for server-side uploads (bypasses RLS)
- Use **anon key** for public reads
- Never expose service role key in client-side code

---

## 7. Migration Script Structure (One-Time, Run Locally)

### 7.1 Script Flow
```typescript
ONE-TIME MIGRATION SCRIPT (run before static deployment):

1. Initialize Supabase client (with service role key)
2. Ensure bucket exists (create if not)
3. Scan public/images directory (LAST TIME - before removing it)
4. For each image:
   a. Read file buffer from local filesystem
   b. Upload to Supabase Storage bucket
   c. Get public URL from Supabase
   d. Store in database (flyer_pages table)
   e. Log progress
5. Verify all uploads successful
6. Generate migration report
7. Remove public/images/ directory (optional - keep as backup initially)
8. Build Next.js as static site
9. Deploy static site
```

### 7.2 Important Notes
- ⚠️ **Run this script ONCE** before making the app static
- ⚠️ **After migration**: No more filesystem access needed
- ⚠️ **All future images**: Upload directly to Supabase Storage
- ✅ **Static deployment**: Can use `next export` or static hosting

### 7.2 Error Handling
- **File not found**: Skip and log
- **Upload failure**: Retry (3 attempts)
- **Database update failure**: Rollback upload
- **Large files**: Chunk upload if needed

### 7.3 Progress Tracking
- Log progress: "Uploading {shop}/{offer}/{file}..."
- Show percentage complete
- Summary: Total files, successful, failed

---

## 8. Benefits of Supabase Storage

### 8.1 Advantages
✅ **CDN**: Supabase Storage uses CDN for fast global delivery
✅ **Scalability**: No filesystem size limits
✅ **Backup**: Automatic backups with Supabase
✅ **Versioning**: Can enable file versioning
✅ **Access Control**: Fine-grained RLS policies
✅ **Direct Upload**: Can upload directly from client (with proper auth)
✅ **Image Transformations**: Can use Supabase Image Transformations API

### 8.2 Cost Considerations
- **Storage**: Pay per GB stored
- **Bandwidth**: Pay per GB transferred
- **Requests**: Usually included in plan
- **Free Tier**: Limited storage/bandwidth

---

## 9. Implementation Steps (Static Deployment)

### Phase 1: Setup Supabase Storage
1. Create Supabase Storage bucket (`flyers`)
2. Configure bucket policies (public read, authenticated write)
3. Update database schema (add storage columns to `flyer_pages`)

### Phase 2: One-Time Migration (Run Locally)
1. Create migration script
2. Test with small subset of images (1-2 shops)
3. Run full migration (all images)
4. Verify all images accessible via Supabase URLs
5. **Remove `public/images/` directory** (or archive it)

### Phase 3: Update API Routes (Remove Filesystem Code)
1. Remove all `fs` imports and filesystem scanning code
2. Update API to fetch from Supabase database only
3. API returns Supabase Storage URLs (absolute URLs)
4. Test API responses match expected format
5. Frontend should work with absolute URLs (no changes needed)

### Phase 4: Make Next.js Static
1. Update `next.config.js` for static export:
   ```js
   output: 'export'
   ```
2. Remove any server-side filesystem code
3. Build static site: `npm run build`
4. Verify static build works
5. Test all images load from Supabase Storage

### Phase 5: Deploy Static Site
1. Deploy to static hosting (Vercel, Netlify, GitHub Pages, etc.)
2. Verify all images load correctly
3. Test API routes (if using API routes, they'll be serverless functions)
4. Monitor Supabase Storage usage

### Phase 6: Admin Upload Setup (Optional)
1. Create separate admin service or serverless function for uploads
2. Or use Supabase Dashboard for manual uploads
3. Document upload process

---

## 10. URL Generation Helper

### 10.1 Helper Function
```typescript
function getSupabaseImageUrl(storagePath: string, bucket: string = 'flyers'): string {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://api.bigdealz.org'
  return `${supabaseUrl}/storage/v1/object/public/${bucket}/${storagePath}`
}
```

### 10.2 Usage in API
```typescript
// In API response transformation
pages: flyer.flyer_pages.map(page => 
  page.page_url || getSupabaseImageUrl(page.storage_path)
)
```

---

## 11. Environment Variables

### 11.1 Required Variables
```env
# Supabase Configuration
SUPABASE_URL=https://api.bigdealz.org
SUPABASE_KEY=your-service-role-key
NEXT_PUBLIC_SUPABASE_URL=https://api.bigdealz.org
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# Storage Configuration
SUPABASE_STORAGE_BUCKET=flyers
```

---

## 12. Testing Checklist

### 12.1 Migration Testing
- [ ] All images upload successfully
- [ ] All URLs are accessible
- [ ] Database records updated correctly
- [ ] No broken image links

### 12.2 API Testing
- [ ] API returns Supabase Storage URLs
- [ ] Response format matches existing format
- [ ] Images load correctly in frontend
- [ ] Filters and pagination work

### 12.3 Upload Testing
- [ ] Admin can upload new flyers
- [ ] Files validate correctly
- [ ] Database updates on upload
- [ ] Error handling works

---

## 13. Rollback Plan

### 13.1 If Migration Fails
1. **Keep local filesystem intact** during migration
2. Don't delete `public/images/` until verified
3. Database can store both URLs temporarily
4. API can check Supabase URL first, fallback to local if needed

### 13.2 Verification Before Going Static
- ✅ All images accessible via Supabase URLs
- ✅ API returns correct Supabase URLs
- ✅ Frontend displays images correctly
- ✅ No broken image links
- ✅ Test with multiple browsers/devices

### 13.3 After Going Static
- Once static, can't easily rollback to filesystem
- Keep `public/images/` as backup archive (don't deploy it)
- If issues arise, re-upload missing images to Supabase

---

## 14. File Organization Best Practices

### 14.1 Naming Convention
- **Shop names**: Lowercase, hyphenated (e.g., `al-meera`)
- **Offer names**: Lowercase, hyphenated (e.g., `anniversary-sale`)
- **Page files**: Include date prefix (e.g., `2025-06-04_page_1.webp`)

### 14.2 File Optimization
- **Format**: WebP preferred (smaller file size)
- **Compression**: Optimize images before upload
- **Dimensions**: Standardize page dimensions if possible

---

## 15. Monitoring & Maintenance

### 15.1 Monitoring
- Track storage usage
- Monitor bandwidth usage
- Check for broken image links
- Monitor upload success rate

### 15.2 Maintenance Tasks
- Regular cleanup of expired flyers
- Archive old flyers to cheaper storage
- Optimize images periodically
- Review and update bucket policies

---

## 16. URL Compatibility & Image Proxy/Redirect

### 16.1 Problem
Existing URLs like:
```
http://bigdealz.org/images/al-meera-hypermarket/Weekly%20Offers_2025-11-25/2025-12-21_page_1.jpg
```

Need to still work, but serve images from Supabase Storage instead of local filesystem.

### 16.2 Solution Options

#### Option A: Next.js Rewrite (Recommended for Static)
Use `next.config.js` rewrites to redirect `/images/*` to Supabase Storage:

```js
// next.config.js
module.exports = {
  async rewrites() {
    return [
      {
        source: '/images/:shop/:offer/:file',
        destination: 'https://{project-ref}.supabase.co/storage/v1/object/public/flyers/:shop/:offer/:file'
      }
    ]
  }
}
```

**Pros**: Simple, works with static export
**Cons**: Requires exact path matching, no database lookup

#### Option B: API Route with Database Lookup (More Flexible)
Create API route that looks up image in database and redirects:

```typescript
// app/api/images/[...path]/route.ts
export async function GET(request: NextRequest, { params }: { params: { path: string[] } }) {
  const imagePath = params.path.join('/')
  // Parse: al-meera-hypermarket/Weekly Offers_2025-11-25/2025-12-21_page_1.jpg
  
  // Look up in Supabase database
  const { data } = await supabase
    .from('flyer_pages')
    .select('page_url, storage_path')
    .ilike('storage_path', `%${imagePath}%`)
    .single()
  
  if (data?.page_url) {
    return NextResponse.redirect(data.page_url, 301) // Permanent redirect
  }
  
  // Fallback: construct Supabase Storage URL
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const constructedUrl = `${supabaseUrl}/storage/v1/object/public/flyers/${imagePath}`
  return NextResponse.redirect(constructedUrl, 301)
}
```

**Pros**: Can lookup in database, handle path variations
**Cons**: Requires serverless function (not fully static)

#### Option C: Middleware Redirect (Best for Static)
Use Next.js middleware to intercept and redirect:

```typescript
// middleware.ts
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/images/')) {
    const imagePath = request.nextUrl.pathname.replace('/images/', '')
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://api.bigdealz.org'
    const supabaseStorageUrl = `${supabaseUrl}/storage/v1/object/public/flyers/${imagePath}`
    
    return NextResponse.redirect(supabaseStorageUrl, 301)
  }
  
  return NextResponse.next()
}

export const config = {
  matcher: '/images/:path*'
}
```

**Pros**: Works with static export, simple
**Cons**: No database lookup, requires exact path match

### 16.3 Recommended Approach: Hybrid

**For Static Deployment**:
1. Use **Option C (Middleware)** for simple path-based redirects
2. Store images in Supabase Storage with same path structure: `flyers/{shop}/{offer}/{file}`
3. Middleware redirects `/images/*` → Supabase Storage URL

**Path Structure Mapping**:
- **Old**: `/images/al-meera-hypermarket/Weekly Offers_2025-11-25/2025-12-21_page_1.jpg`
- **Supabase Storage**: `flyers/al-meera-hypermarket/Weekly Offers_2025-11-25/2025-12-21_page_1.jpg`
- **Redirect**: `https://{project}.supabase.co/storage/v1/object/public/flyers/al-meera-hypermarket/Weekly Offers_2025-11-25/2025-12-21_page_1.jpg`

### 16.4 Implementation Steps

1. **During Migration**: Upload images to Supabase Storage maintaining same path structure
   - Local: `public/images/{shop}/{offer}/{file}`
   - Supabase: `flyers/{shop}/{offer}/{file}` (same structure)

2. **Create Middleware**: Add `middleware.ts` to redirect `/images/*` requests

3. **Test Redirects**: Verify old URLs still work and redirect correctly

4. **Update Database**: Store both old path and Supabase Storage URL for reference

### 16.5 URL Encoding Handling

The middleware needs to handle URL encoding:
- `Weekly%20Offers_2025-11-25` → `Weekly Offers_2025-11-25`
- Decode URL-encoded paths before redirecting

### 16.6 Fallback Strategy

If image not found in Supabase Storage:
- Return 404
- Or redirect to placeholder image
- Or log missing images for manual upload

---

## Summary

This plan enables a **fully static Next.js deployment** by:

1. ✅ **Moving ALL images to Supabase Storage** (no local files)
2. ✅ **Removing filesystem dependencies** (no `fs` reads at runtime)
3. ✅ **Making Next.js fully static** (can use `next export`)
4. ✅ **API returns Supabase Storage URLs** (absolute URLs)
5. ✅ **Deployable to any static hosting** (Vercel, Netlify, GitHub Pages, etc.)

### Key Changes:
- **Before**: Images in `public/images/`, API scans filesystem
- **After**: Images in Supabase Storage, API reads from database
- **Result**: Fully static Next.js app, no server-side filesystem needed
- **URL Compatibility**: Old `/images/*` URLs redirect to Supabase Storage via middleware

### Migration Flow:
1. **One-time migration**: Upload all images to Supabase Storage (maintain same path structure)
2. **Update database**: Store Supabase Storage URLs
3. **Update API**: Remove filesystem code, fetch from database
4. **Create middleware**: Add redirect for `/images/*` → Supabase Storage URLs
5. **Remove local images**: Delete `public/images/` directory
6. **Build static**: Use `next export` or static build
7. **Deploy**: Deploy to any static hosting platform

### URL Compatibility:
- ✅ Old URLs like `/images/{shop}/{offer}/{file}` still work
- ✅ Middleware redirects to Supabase Storage URLs
- ✅ No broken links, seamless transition
- ✅ Images served from Supabase CDN

The app becomes **completely static** with all images served from Supabase Storage CDN, while maintaining backward compatibility with existing image URLs.


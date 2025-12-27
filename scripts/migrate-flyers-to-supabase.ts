/**
 * Migration Script: Filesystem Flyers → Supabase Storage
 * 
 * This script:
 * 1. Scans public/images/ directory
 * 2. Uploads all images to Supabase Storage
 * 3. Stores metadata in Supabase database
 * 
 * Usage:
 *   npx tsx scripts/migrate-flyers-to-supabase.ts
 * 
 * Prerequisites:
 * - Supabase bucket 'flyers' created and public
 * - Database tables created (run supabase-flyers-schema.sql)
 * - Environment variables set in .env.local
 */

import { createClient } from '@supabase/supabase-js'
import { promises as fs } from 'fs'
import path from 'path'

// Supabase configuration
const supabaseUrl = 'https://api.bigdealz.org'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU'
const bucketName = 'flyers'

const supabase = createClient(supabaseUrl, supabaseKey)

interface FlyerData {
  shop_name: string
  offer_name: string
  expiry_date: string | null
  thumbnail_url: string
  total_pages: number
  birthtime: string | null
  pages: Array<{ page_number: number; page_url: string; storage_path: string; file_size: number; mime_type: string }>
}

async function scanDirectory(dirPath: string): Promise<string[]> {
  try {
    const entries = await fs.readdir(dirPath, { withFileTypes: true })
    return entries
      .filter((entry) => entry.isFile() && entry.name.match(/\.(webp|jpg|jpeg|png)$/i))
      .map((entry) => entry.name)
      .sort()
  } catch (error) {
    console.error(`Error reading directory ${dirPath}:`, error)
    return []
  }
}

function getMimeType(filename: string): string {
  const ext = filename.toLowerCase().split('.').pop()
  switch (ext) {
    case 'webp': return 'image/webp'
    case 'jpg':
    case 'jpeg': return 'image/jpeg'
    case 'png': return 'image/png'
    default: return 'image/jpeg'
  }
}

function getSupabaseStorageUrl(storagePath: string): string {
  // Remove leading slash if present
  const cleanPath = storagePath.startsWith('/') ? storagePath.slice(1) : storagePath
  return `${supabaseUrl}/storage/v1/object/public/${bucketName}/${cleanPath}`
}

async function uploadFileToSupabase(localPath: string, storagePath: string): Promise<{ url: string; size: number } | null> {
  try {
    // Read file
    const fileBuffer = await fs.readFile(localPath)
    const fileName = path.basename(localPath)
    const mimeType = getMimeType(fileName)
    
    // Normalize storage path - ensure forward slashes and handle special characters
    const normalizedPath = storagePath.replace(/\\/g, '/')
    
    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from(bucketName)
      .upload(normalizedPath, fileBuffer, {
        contentType: mimeType,
        upsert: true, // Overwrite if exists
        cacheControl: '3600'
      })
    
    if (error) {
      console.error(`❌ Upload failed for ${normalizedPath}:`, error.message)
      if (error.message.includes('signature')) {
        console.error(`   ⚠️  Signature verification failed - check Supabase credentials`)
      }
      return null
    }
    
    // Get public URL
    const { data: urlData } = supabase.storage
      .from(bucketName)
      .getPublicUrl(normalizedPath)
    
    return {
      url: urlData.publicUrl,
      size: fileBuffer.length
    }
  } catch (error: any) {
    console.error(`❌ Error uploading ${storagePath}:`, error?.message || error)
    return null
  }
}

async function migrateFlyers() {
  console.log('🚀 Starting flyer migration to Supabase Storage...\n')
  console.log(`📦 Supabase URL: ${supabaseUrl}`)
  console.log(`🪣 Bucket: ${bucketName}\n`)
  
  const imagesPath = path.join(process.cwd(), 'public', 'images')
  
  try {
    await fs.access(imagesPath)
  } catch (error) {
    console.error('❌ Images directory not found:', imagesPath)
    process.exit(1)
  }
  
  const shopDirs = await fs.readdir(imagesPath, { withFileTypes: true })
  const shopDirectories = shopDirs.filter(d => d.isDirectory())
  
  console.log(`📁 Found ${shopDirectories.length} shop directories\n`)
  
  let totalFlyers = 0
  let totalPages = 0
  let uploadedFiles = 0
  let errors = 0
  
  for (const shopDir of shopDirectories) {
    const shopPath = path.join(imagesPath, shopDir.name)
    
    try {
      const offerDirs = await fs.readdir(shopPath, { withFileTypes: true })
      const offerDirectories = offerDirs.filter(d => d.isDirectory())
      
      for (const offerDir of offerDirectories) {
        const offerPath = path.join(shopPath, offerDir.name)
        const files = await fs.readdir(offerPath)
        
        // Filter out cropped_items and get only image files
        const pageFiles = files
          .filter(f => !f.includes('cropped_items'))
          .filter(f => /\.(webp|jpg|jpeg|png)$/i.test(f))
          .sort()
        
        if (pageFiles.length === 0) continue
        
        console.log(`\n📦 Processing: ${shopDir.name}/${offerDir.name} (${pageFiles.length} pages)`)
        
        // Extract expiry date from first page filename
        const firstPageFile = pageFiles[0]
        const dateMatch = firstPageFile.match(/(\d{4}-\d{2}-\d{2})/)
        const expiryDate = dateMatch ? dateMatch[1] : null
        
        // Get birthtime
        let birthtime: string | null = null
        try {
          const stats = await fs.stat(path.join(offerPath, firstPageFile))
          birthtime = stats.birthtime.toISOString().split('T')[0]
        } catch (e) {
          // Ignore birthtime errors
        }
        
        // Upload all pages to Supabase Storage
        const pages: FlyerData['pages'] = []
        
        for (let i = 0; i < pageFiles.length; i++) {
          const fileName = pageFiles[i]
          const localFilePath = path.join(offerPath, fileName)
          const storagePath = `${shopDir.name}/${offerDir.name}/${fileName}`
          
          console.log(`  📤 Uploading: ${storagePath}...`)
          
          const uploadResult = await uploadFileToSupabase(localFilePath, storagePath)
          
          if (uploadResult) {
            pages.push({
              page_number: i + 1,
              page_url: uploadResult.url,
              storage_path: storagePath,
              file_size: uploadResult.size,
              mime_type: getMimeType(fileName)
            })
            uploadedFiles++
            console.log(`  ✅ Uploaded: ${fileName}`)
          } else {
            errors++
            console.log(`  ❌ Failed: ${fileName}`)
          }
        }
        
        if (pages.length === 0) {
          console.log(`  ⚠️  No pages uploaded, skipping database entry`)
          continue
        }
        
        // Insert or update flyer in database
        try {
          const { data: flyer, error: flyerError } = await supabase
            .from('flyers')
            .upsert({
              shop_name: shopDir.name,
              offer_name: offerDir.name,
              expiry_date: expiryDate,
              thumbnail_url: pages[0].page_url,
              total_pages: pages.length,
              birthtime: birthtime
            }, {
              onConflict: 'shop_name,offer_name'
            })
            .select()
            .single()
          
          if (flyerError) {
            console.error(`  ❌ Error inserting flyer:`, flyerError.message)
            errors++
            continue
          }
          
          // Delete existing pages for this flyer (in case of update)
          await supabase
            .from('flyer_pages')
            .delete()
            .eq('flyer_id', flyer.id)
          
          // Insert pages
          const pagesToInsert = pages.map(page => ({
            flyer_id: flyer.id,
            page_number: page.page_number,
            page_url: page.page_url,
            storage_path: page.storage_path,
            storage_bucket: bucketName,
            file_size: page.file_size,
            mime_type: page.mime_type
          }))
          
          const { error: pagesError } = await supabase
            .from('flyer_pages')
            .insert(pagesToInsert)
          
          if (pagesError) {
            console.error(`  ❌ Error inserting pages:`, pagesError.message)
            errors++
          } else {
            console.log(`  ✅ Database updated: ${pages.length} pages`)
            totalFlyers++
            totalPages += pages.length
          }
        } catch (error) {
          console.error(`  ❌ Error processing database:`, error)
          errors++
        }
      }
    } catch (error) {
      console.error(`❌ Error scanning shop directory ${shopDir.name}:`, error)
      errors++
    }
  }
  
  console.log('\n' + '='.repeat(60))
  console.log('📊 Migration Summary:')
  console.log(`   ✅ Flyers migrated: ${totalFlyers}`)
  console.log(`   📄 Total pages: ${totalPages}`)
  console.log(`   📤 Files uploaded: ${uploadedFiles}`)
  console.log(`   ❌ Errors: ${errors}`)
  console.log('='.repeat(60))
  
  if (errors === 0) {
    console.log('\n✨ Migration completed successfully!')
    console.log('💡 Next steps:')
    console.log('   1. Verify images are accessible in Supabase Storage')
    console.log('   2. Test API endpoints')
    console.log('   3. Build static site: npm run build')
  } else {
    console.log('\n⚠️  Migration completed with errors. Please review above.')
  }
}

// Run migration
migrateFlyers()
  .then(() => {
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n💥 Migration failed:', error)
    process.exit(1)
  })


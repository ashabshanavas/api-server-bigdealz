# Supabase Setup Steps

Follow these steps to set up Supabase Storage for flyer images:

## Step 1: Create Storage Bucket

1. Go to your Supabase Dashboard: https://supabase.com/dashboard
2. Select your project
3. Navigate to **Storage** in the left sidebar
4. Click **"New bucket"**
5. Configure:
   - **Name**: `flyers`
   - **Public bucket**: ✅ **Enable** (check this box - images need to be publicly accessible)
   - **File size limit**: 10 MB (or adjust based on your image sizes)
   - **Allowed MIME types**: `image/webp,image/jpeg,image/jpg,image/png`
6. Click **"Create bucket"**

## Step 2: Set Up Bucket Policies (RLS)

1. In the Storage section, click on the `flyers` bucket
2. Go to **"Policies"** tab
3. Click **"New policy"**

### Policy 1: Public Read Access
- **Policy name**: "Public read access for flyers"
- **Allowed operation**: SELECT
- **Policy definition**: 
```sql
bucket_id = 'flyers'
```
- Click **"Save policy"**

### Policy 2: Authenticated Upload (Optional - for admin uploads)
- **Policy name**: "Authenticated uploads"
- **Allowed operation**: INSERT
- **Policy definition**:
```sql
bucket_id = 'flyers' AND auth.role() = 'authenticated'
```
- Click **"Save policy"**

## Step 3: Run Database Schema SQL

1. Go to **SQL Editor** in Supabase Dashboard
2. Click **"New query"**
3. Copy and paste the SQL from `supabase-flyers-schema.sql` file
4. Click **"Run"** to execute
5. Verify tables are created:
   - Check **Table Editor** → You should see `flyers` and `flyer_pages` tables

## Step 4: Verify Setup

**Note**: Credentials are already hardcoded in the code (using `https://api.bigdealz.org`), so no `.env.local` setup needed.

1. ✅ Bucket `flyers` is created and public
2. ✅ RLS policies are set up
3. ✅ Database tables (`flyers` and `flyer_pages`) are created

## Next Steps

Once Supabase is set up, run the migration script:
```bash
npx tsx scripts/migrate-flyers-to-supabase.ts
```

This will upload all your images from `public/images/` to Supabase Storage.


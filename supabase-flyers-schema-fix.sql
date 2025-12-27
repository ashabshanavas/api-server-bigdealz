-- Fix for Supabase Flyers Schema
-- Run this AFTER the main schema to fix foreign key relationship

-- Ensure foreign key constraint exists
DO $$ 
BEGIN
  -- Drop existing constraint if it exists with wrong name
  IF EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'flyer_pages_flyer_id_fkey'
  ) THEN
    ALTER TABLE flyer_pages DROP CONSTRAINT flyer_pages_flyer_id_fkey;
  END IF;
  
  -- Add foreign key constraint if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'fk_flyer_pages_flyer_id'
  ) THEN
    ALTER TABLE flyer_pages 
    ADD CONSTRAINT fk_flyer_pages_flyer_id 
    FOREIGN KEY (flyer_id) REFERENCES flyers(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Refresh PostgREST schema cache (this might require a restart)
-- You may need to restart your Supabase project or wait a few minutes


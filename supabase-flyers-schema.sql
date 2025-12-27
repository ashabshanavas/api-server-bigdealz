-- Supabase Flyers Schema
-- Run this in your Supabase SQL Editor

-- Main flyers table
CREATE TABLE IF NOT EXISTS flyers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_name TEXT NOT NULL,
  offer_name TEXT NOT NULL,
  expiry_date DATE,
  is_active BOOLEAN GENERATED ALWAYS AS (
    expiry_date IS NULL OR expiry_date > CURRENT_DATE
  ) STORED,
  thumbnail_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  total_pages INTEGER DEFAULT 0,
  birthtime DATE,
  
  -- Ensure unique shop/offer combinations
  CONSTRAINT unique_shop_offer UNIQUE(shop_name, offer_name)
);

-- Flyer pages table
CREATE TABLE IF NOT EXISTS flyer_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  flyer_id UUID NOT NULL,
  page_number INTEGER NOT NULL,
  page_url TEXT NOT NULL,
  storage_path TEXT,
  storage_bucket TEXT DEFAULT 'flyers',
  file_size INTEGER,
  mime_type TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Ensure unique page numbers per flyer
  CONSTRAINT unique_flyer_page UNIQUE(flyer_id, page_number),
  
  -- Foreign key constraint (add explicitly if not exists)
  CONSTRAINT fk_flyer_pages_flyer_id FOREIGN KEY (flyer_id) REFERENCES flyers(id) ON DELETE CASCADE
);

-- Ensure foreign key exists (in case table was created without it)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'fk_flyer_pages_flyer_id'
  ) THEN
    ALTER TABLE flyer_pages 
    ADD CONSTRAINT fk_flyer_pages_flyer_id 
    FOREIGN KEY (flyer_id) REFERENCES flyers(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_flyers_shop_name ON flyers(shop_name);
CREATE INDEX IF NOT EXISTS idx_flyers_is_active ON flyers(is_active);
CREATE INDEX IF NOT EXISTS idx_flyers_expiry_date ON flyers(expiry_date);
CREATE INDEX IF NOT EXISTS idx_flyers_created_at ON flyers(created_at);
CREATE INDEX IF NOT EXISTS idx_flyer_pages_flyer_id ON flyer_pages(flyer_id);
CREATE INDEX IF NOT EXISTS idx_flyer_pages_page_number ON flyer_pages(page_number);
CREATE INDEX IF NOT EXISTS idx_flyer_pages_storage_path ON flyer_pages(storage_path);

-- Enable Row Level Security
ALTER TABLE flyers ENABLE ROW LEVEL SECURITY;
ALTER TABLE flyer_pages ENABLE ROW LEVEL SECURITY;

-- Public read access policies
CREATE POLICY "Public read access for flyers"
  ON flyers FOR SELECT
  USING (true);

CREATE POLICY "Public read access for flyer_pages"
  ON flyer_pages FOR SELECT
  USING (true);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update updated_at
DROP TRIGGER IF EXISTS update_flyers_updated_at ON flyers;
CREATE TRIGGER update_flyers_updated_at
  BEFORE UPDATE ON flyers
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();


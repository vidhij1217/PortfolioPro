-- ============================================
-- MIGRATION: Add Analytics Columns & Bookmarks Table
-- ============================================
-- This migration adds missing columns and tables needed for the frontend
-- Run this in your Supabase SQL Editor after the main schema

-- ============================================
-- 1. ADD MISSING COLUMNS TO user_portfolios
-- ============================================
-- Add views column if not exists
ALTER TABLE user_portfolios 
ADD COLUMN IF NOT EXISTS views INTEGER DEFAULT 0;

-- Add kudos column if not exists
ALTER TABLE user_portfolios 
ADD COLUMN IF NOT EXISTS kudos INTEGER DEFAULT 0;

-- Add bookmarks column if not exists
ALTER TABLE user_portfolios 
ADD COLUMN IF NOT EXISTS bookmarks INTEGER DEFAULT 0;

-- Add downloads column if not exists
ALTER TABLE user_portfolios 
ADD COLUMN IF NOT EXISTS downloads INTEGER DEFAULT 0;

-- ============================================
-- 2. CREATE BOOKMARKS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS user_bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  portfolio_id UUID NOT NULL REFERENCES user_portfolios(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, portfolio_id)
);

-- Indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_user_bookmarks_user_id ON user_bookmarks(user_id);
CREATE INDEX IF NOT EXISTS idx_user_bookmarks_portfolio_id ON user_bookmarks(portfolio_id);

-- Enable Row Level Security
ALTER TABLE user_bookmarks ENABLE ROW LEVEL SECURITY;

-- Users can view their own bookmarks
DROP POLICY IF EXISTS "Users can view own bookmarks" ON user_bookmarks;
CREATE POLICY "Users can view own bookmarks"
  ON user_bookmarks FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert their own bookmarks
DROP POLICY IF EXISTS "Users can insert own bookmarks" ON user_bookmarks;
CREATE POLICY "Users can insert own bookmarks"
  ON user_bookmarks FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can delete their own bookmarks
DROP POLICY IF EXISTS "Users can delete own bookmarks" ON user_bookmarks;
CREATE POLICY "Users can delete own bookmarks"
  ON user_bookmarks FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================
-- 3. CREATE PORTFOLIO LIKES TABLE (optional)
-- ============================================
CREATE TABLE IF NOT EXISTS portfolio_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  portfolio_id UUID NOT NULL REFERENCES user_portfolios(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, portfolio_id)
);

-- Indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_portfolio_likes_user_id ON portfolio_likes(user_id);
CREATE INDEX IF NOT EXISTS idx_portfolio_likes_portfolio_id ON portfolio_likes(portfolio_id);

-- Enable Row Level Security
ALTER TABLE portfolio_likes ENABLE ROW LEVEL SECURITY;

-- Users can view all likes
DROP POLICY IF EXISTS "Users can view all likes" ON portfolio_likes;
CREATE POLICY "Users can view all likes"
  ON portfolio_likes FOR SELECT
  USING (true);

-- Users can insert their own likes
DROP POLICY IF EXISTS "Users can insert own likes" ON portfolio_likes;
CREATE POLICY "Users can insert own likes"
  ON portfolio_likes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can delete their own likes
DROP POLICY IF EXISTS "Users can delete own likes" ON portfolio_likes;
CREATE POLICY "Users can delete own likes"
  ON portfolio_likes FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================
-- 4. CREATE PORTFOLIO VIEWS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS portfolio_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  portfolio_id UUID NOT NULL REFERENCES user_portfolios(id) ON DELETE CASCADE,
  viewer_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_portfolio_views_portfolio_id ON portfolio_views(portfolio_id);
CREATE INDEX IF NOT EXISTS idx_portfolio_views_viewer_id ON portfolio_views(viewer_user_id);
CREATE INDEX IF NOT EXISTS idx_portfolio_views_created ON portfolio_views(created_at DESC);

-- Enable Row Level Security
ALTER TABLE portfolio_views ENABLE ROW LEVEL SECURITY;

-- Allow anyone to insert views (for public portfolios)
DROP POLICY IF EXISTS "Anyone can log portfolio views" ON portfolio_views;
CREATE POLICY "Anyone can log portfolio views"
  ON portfolio_views FOR INSERT
  WITH CHECK (true);

-- Only portfolio owner can view their portfolio analytics
DROP POLICY IF EXISTS "Owners can view their portfolio views" ON portfolio_views;
CREATE POLICY "Owners can view their portfolio views"
  ON portfolio_views FOR SELECT
  USING (
    portfolio_id IN (
      SELECT id FROM user_portfolios WHERE user_id = auth.uid()
    )
  );

-- ============================================
-- 5. ADD INDEXES TO user_portfolios
-- ============================================
CREATE INDEX IF NOT EXISTS idx_user_portfolios_is_public ON user_portfolios(is_public);
CREATE INDEX IF NOT EXISTS idx_user_portfolios_updated ON user_portfolios(updated_at DESC);

-- ============================================
-- 6. VERIFICATION QUERY
-- ============================================
-- Run this to verify all columns are present:
/*
SELECT 
  column_name, 
  data_type, 
  is_nullable 
FROM information_schema.columns 
WHERE table_name = 'user_portfolios'
ORDER BY ordinal_position;
*/

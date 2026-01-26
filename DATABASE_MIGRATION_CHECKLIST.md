# Backend & Database Checklist - "My Public Portfolios" Feature

## Status
❌ **Not yet visible** - Database schema needs to be updated

## What Needs to Be Done

### Step 1: Database Migration (REQUIRED)
- [ ] **Action**: Run the SQL migration file
  - **File**: `/migrations/001_add_analytics_columns.sql`
  - **Location**: Supabase Dashboard → SQL Editor
  - **What it does**: Adds missing columns and tables to support analytics

- [ ] **Columns Added to `user_portfolios`**:
  - `views` (INTEGER, DEFAULT 0)
  - `kudos` (INTEGER, DEFAULT 0)  
  - `bookmarks` (INTEGER, DEFAULT 0)
  - `downloads` (INTEGER, DEFAULT 0)

- [ ] **New Tables Created**:
  - `user_bookmarks` - Track user bookmarks
  - `portfolio_likes` - Track portfolio likes
  - `portfolio_views` - Log portfolio views with metadata

- [ ] **RLS (Row Level Security) Policies Applied**:
  - Public portfolios readable by everyone
  - Private portfolios only visible to owner
  - User data protected appropriately

### Step 2: Verify Database Changes
- [ ] Run verification query in Supabase SQL Editor:
```sql
SELECT column_name, data_type FROM information_schema.columns 
WHERE table_name = 'user_portfolios' 
ORDER BY ordinal_position;
```
- [ ] Confirm these columns exist: `views`, `kudos`, `bookmarks`, `downloads`

### Step 3: Verify Portfolio Data
- [ ] Check that at least one portfolio exists with:
  - `is_public = true`
  - Valid `title` in `data` (JSON)
  - `user_id` matching logged-in user
  - `slug` is populated

**Query to check**:
```sql
SELECT id, user_id, slug, is_public, data->>'name' as title 
FROM user_portfolios 
WHERE is_public = true 
LIMIT 5;
```

### Step 4: Frontend Already Configured ✅
The following components are already implemented:
- ✅ `MyPublicPortfolios.jsx` page created
- ✅ Route `/my-public-portfolios` added to App.jsx
- ✅ Sidebar navigation link added
- ✅ Sorting functionality (Latest, Most Viewed, Most Liked, A-Z)
- ✅ Real-time subscription to database updates
- ✅ RLS policy checks for public/private

### Step 5: Test the Feature
After database migration:
- [ ] Navigate to sidebar → "My Public Portfolios"
- [ ] Should display all public portfolios
- [ ] Test sorting options
- [ ] Click "View Insights" to see analytics dashboard
- [ ] Make a portfolio private and verify it disappears from the list
- [ ] Make it public again and verify it reappears

## Potential Issues & Fixes

### Issue: "My Public Portfolios" page shows empty
**Solutions**:
1. Run the migration file (Step 1)
2. Verify at least one portfolio has `is_public = true`
3. Check portfolio has valid data (title, description)
4. Clear browser cache and refresh

### Issue: Portfolio exists but doesn't show title/description
**Solution**: The `data` JSONB field needs to have `name` or `title` property set during portfolio creation

### Issue: Database connection error after migration
**Solution**: 
- Check Supabase connection string
- Verify you're using correct project credentials
- Try running migration again, line by line

### Issue: Analytics not showing (views, likes, etc.)
**Expected behavior**: New columns start at 0. Stats increment when:
- Portfolio is viewed (increments `views`)
- User likes it (increments `kudos`)
- User bookmarks it (increments `bookmarks`)
- User downloads it (increments `downloads`)

## Files Related to This Feature

### Frontend Files:
- `src/pages/MyPublicPortfolios.jsx` - Main component (✅ CREATED)
- `src/components/Sidebar.jsx` - Navigation (✅ UPDATED)
- `src/App.jsx` - Routing (✅ UPDATED)
- `src/pages/ViewInsights.jsx` - Analytics page
- `src/pages/Dashboard.jsx` - User's all portfolios

### Backend/Database Files:
- `/migrations/001_add_analytics_columns.sql` - Migration script (⚠️ NEEDS TO BE RUN)
- `supabase_schema.sql` - Original schema (reference only)

### Utility Files:
- `src/utils/slugGenerator.js` - Helper for URL slugs (✅ CREATED)

## Environment Requirements
- ✅ Supabase project with authentication enabled
- ✅ `user_portfolios` table created (from main schema)
- ⚠️ **MISSING**: Analytics columns (need migration)

## Summary

**Quick Fix**:
1. Copy SQL from `/migrations/001_add_analytics_columns.sql`
2. Paste into Supabase SQL Editor
3. Click Run
4. Refresh your app
5. Portfolios should now be visible!

**Estimated Time**: 2-3 minutes

**Risk Level**: ⬆️ **VERY LOW** - Migration only adds new columns, doesn't modify existing data

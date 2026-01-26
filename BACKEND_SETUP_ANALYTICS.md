# Backend Setup Guide - Portfolio Public Display

## Issue
Portfolios are not appearing in the "My Public Portfolios" section because the Supabase schema is missing critical columns and tables needed by the frontend.

## What's Missing

### 1. **Analytics Columns in `user_portfolios` Table**
The `user_portfolios` table needs the following columns:
- `views` (INTEGER) - Track total views
- `kudos` (INTEGER) - Track likes/kudos  
- `bookmarks` (INTEGER) - Track bookmarks
- `downloads` (INTEGER) - Track downloads

### 2. **Tracking Tables**
- `user_bookmarks` - Track which users bookmarked which portfolios
- `portfolio_likes` - Track which users liked which portfolios
- `portfolio_views` - Log each view with metadata (user, IP, timestamp)

### 3. **RLS Policies**
Row-level security policies need to be configured for the new tables to ensure:
- Users can only access their own bookmarks/likes
- Public portfolios are viewable by everyone
- Analytics are only visible to portfolio owners

## How to Apply the Migration

### Option 1: Manual SQL Execution (Recommended)
1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Create a new query
4. Copy and paste the contents of `/migrations/001_add_analytics_columns.sql`
5. Click **Run**
6. Verify the schema updated successfully

### Option 2: Using Supabase CLI
```bash
# If you have Supabase CLI installed
supabase db push --db-only
```

## Verification

After running the migration, verify the changes by running this query in Supabase SQL Editor:

```sql
-- Check user_portfolios columns
SELECT 
  column_name, 
  data_type, 
  is_nullable 
FROM information_schema.columns 
WHERE table_name = 'user_portfolios'
ORDER BY ordinal_position;

-- Should show: id, user_id, username, template_id, data, html_output, 
--             public_url, slug, is_public, created_at, updated_at,
--             views, kudos, bookmarks, downloads
```

## Frontend Impact

Once the backend is updated:
- ✅ "My Public Portfolios" page will display all public portfolios
- ✅ "My Public Portfolios" section will show sorting options (Latest, Most Viewed, Most Liked, A-Z)
- ✅ ViewInsights page will track views, likes, bookmarks, and downloads
- ✅ Real-time statistics will update in the insights dashboard

## Important Notes

1. **Default Values**: All new columns default to 0, so existing portfolios won't show stats until users interact with them

2. **Public Visibility**: Only portfolios with `is_public = true` will appear in the "My Public Portfolios" section

3. **RLS Policies**: The migration includes proper Row-Level Security policies to ensure:
   - Private portfolios are only visible to their owners
   - Analytics are protected
   - Public portfolios can be viewed by anyone

4. **Slug Field**: Make sure each portfolio has a unique `slug` value for the public URL route (`/u/{slug}`)

## Troubleshooting

### "My Public Portfolios" section still empty after migration?
1. Verify columns were added: Check the verification query above
2. Check that portfolios have `is_public = true`
3. Verify the portfolio has valid data (title, description, etc.)
4. Check browser console for API errors

### Portfolio not showing with slug-based URL?
1. Ensure the `slug` column is populated with unique values
2. Try accessing `/u/your-slug` to test the route

### Statistics not updating?
1. The new columns track interactions going forward
2. Existing views/likes won't be backfilled
3. New interactions will increment the counters automatically

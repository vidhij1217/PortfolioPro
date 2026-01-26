# 🚀 Quick Fix: Make Public Portfolios Visible

## Problem
Portfolios aren't showing in "My Public Portfolios" section even after marking them public.

## Solution
**Run 1 SQL migration** (takes ~2 minutes)

## Steps

### 1️⃣ Copy the SQL
- File: `/migrations/001_add_analytics_columns.sql`
- Copy all contents

### 2️⃣ Run in Supabase
- Go to: https://app.supabase.com
- Select your project
- Click: **SQL Editor** → **New Query**
- Paste the SQL
- Click: **Run**

### 3️⃣ Done! 
- Refresh app
- Go to **Sidebar** → **My Public Portfolios**
- Your public portfolios should now appear! ✅

## What This Does
Adds missing database columns:
- `views` - Track page views
- `kudos` - Track likes
- `bookmarks` - Track saves
- `downloads` - Track downloads

Plus supporting tables for tracking user interactions.

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Still empty | Verify portfolio has `is_public = true` in ViewInsights |
| Error running SQL | Run line by line instead of all at once |
| Need rollback | Drop new columns in Supabase SQL Editor |

## Questions?
See: `WHY_PORTFOLIOS_NOT_VISIBLE.md` for detailed explanation

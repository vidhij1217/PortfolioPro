# 🚀 PortfolioPro — Template-Based Portfolio Builder

PortfolioPro is a modern, template-driven portfolio builder that allows users to create, customize, and publish professional portfolios without writing code. Users can select a template, edit content using a universal editor, preview changes live, and manage multiple portfolios from a personal dashboard.

The project is built with **React + Vite** on the frontend and **Supabase** as the backend (Auth, Database, Storage).

---

## ✨ Features

- 🔐 **Authentication**
  - Secure login & signup using Supabase Auth
  - User-specific portfolios with ownership checks

- 🎨 **Template-Based Portfolios**
  - Templates loaded dynamically from Supabase
  - No templates stored locally
  - JSX templates compiled at runtime

- ✏️ **Universal Editor**
  - Config-driven editor sidebar
  - Supports text, images, repeaters (skills, projects, experience, gallery)
  - Unlimited items (no hard limits)

- 💾 **Create → Edit → Save Flow**
  - Each portfolio stored in `edited_portfolios`
  - Auto timestamps (`created_at`, `updated_at`)
  - Clean separation between template data and portfolio metadata

- 📊 **Portfolio Insights**
  - Per-portfolio analytics (views, likes, bookmarks, downloads)
  - Visibility control (public / private)
  - Owner-only insights dashboard

- 📁 **Dashboard**
  - View all created portfolios
  - Live updates via Supabase realtime
  - Sort & filter portfolios
  - Quick access to editor & insights

- ☁️ **Supabase Storage**
  - Template assets & CSS
  - Image uploads (planned / extendable)

---

## 🧱 Tech Stack

### Frontend

- React
- Vite
- React Router
- Framer Motion
- CSS (custom styling)

### Backend (BaaS)

- Supabase
  - PostgreSQL
  - Authentication
  - Row Level Security (RLS)
  - Realtime
  - Storage

---

## 🗂️ Project Architecture

### Core Tables

#### `portfolio_templates` (read-only)

Stores template metadata and remote assets.

- `id`
- `name`
- `category`
- `preview_url`
- `component_url`
- `config_url`
- `data_url`
- `css_url`

#### `edited_portfolios` (main user table)

Stores user-created and edited portfolios.

- `id`
- `user_id`
- `title`
- `template_id`
- `data` (JSONB)
- `created_at`
- `updated_at`
- `views`, `kudos`, `bookmarks`, `downloads`
- `is_public`

> Templates are never edited directly.  
> User changes are always saved in `edited_portfolios`.

---

## 🧠 Key Design Decisions

- ✅ Universal editor driven by template config
- ✅ Clean separation of:
  - **Portfolio metadata** (title, visibility)
  - **Template content** (JSON data)
- ✅ No backend server required (Supabase handles everything)
- ❌ No section reordering (by design)
- ❌ No service_role keys used in frontend (security-first)

---

## ⚙️ Environment Variables

Create a `.env` file **locally only** (never commit it):

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_key

```

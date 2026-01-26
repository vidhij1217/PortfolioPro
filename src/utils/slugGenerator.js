/**
 * Slug generation utilities for portfolios
 */

/**
 * Generate a URL-friendly slug from a title
 * @param {string} title - The portfolio title
 * @param {string} userId - The user ID for uniqueness
 * @returns {string} - A unique, URL-friendly slug
 */
export function generateSlug(title, userId) {
  if (!title || !userId) {
    return `portfolio-${userId}-${Date.now()}`;
  }

  // Convert to lowercase, remove special characters, replace spaces with hyphens
  const baseSlug = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
    .substring(0, 50); // Limit to 50 characters

  // Add uniqueness with timestamp
  return `${baseSlug}-${Date.now().toString(36)}`.substring(0, 64);
}

/**
 * Check if a slug is already taken
 * @param {string} slug - The slug to check
 * @param {object} supabase - Supabase client
 * @returns {Promise<boolean>} - True if slug is taken, false otherwise
 */
export async function isSlugTaken(slug, supabase) {
  const { data, error } = await supabase
    .from("user_portfolios")
    .select("id")
    .eq("slug", slug)
    .single();

  if (error && error.code !== "PGRST116") {
    console.error("Error checking slug:", error);
    return true; // Assume taken on error for safety
  }

  return !!data; // Returns true if data exists (slug is taken)
}

/**
 * Generate a unique slug ensuring it's not already in use
 * @param {string} title - The portfolio title
 * @param {string} userId - The user ID
 * @param {object} supabase - Supabase client
 * @returns {Promise<string>} - A unique, available slug
 */
export async function generateUniqueSlug(title, userId, supabase) {
  let slug = generateSlug(title, userId);
  let attempt = 0;
  const maxAttempts = 10;

  while ((await isSlugTaken(slug, supabase)) && attempt < maxAttempts) {
    slug = `${slug}-${attempt}`;
    attempt++;
  }

  if (attempt === maxAttempts) {
    // Fall back to timestamp-based slug
    slug = `portfolio-${userId}-${Date.now()}`;
  }

  return slug;
}

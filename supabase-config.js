// Supabase connection settings for The Barista's Oven site and admin page.
//
// Get both values from your Supabase project:
//   Project Settings -> API -> Project URL
//   Project Settings -> API -> Project API keys -> publishable (or anon public)
//
// The publishable key is safe to keep in this file. Row Level Security controls what it can do:
//  - Anyone can READ the site content and gallery.
//  - Only signed-in users can WRITE. Keep "Allow new users to sign up" turned OFF in
//    Supabase (Authentication -> Sign In / Providers) so only Ann can sign in.
window.SUPABASE_CONFIG = {
  url: "https://jkspstlxuigujazbtaay.supabase.co",
  anonKey: "sb_publishable_7BOesJOsOckZkKtELhffuQ_3OuOviLD",
};

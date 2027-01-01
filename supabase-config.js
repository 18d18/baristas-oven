// Supabase connection settings for The Barista's Oven site and admin page.
//
// Get both values from your Supabase project:
//   Project Settings -> API -> Project URL
//   Project Settings -> API -> Project API keys -> anon public
//
// The anon key is safe to keep in this file. Row Level Security controls what it can do:
//  - Anyone can READ the site content and gallery.
//  - Only signed-in users can WRITE. Keep "Allow new users to sign up" turned OFF in
//    Supabase (Authentication -> Sign In / Providers) so only Ann can sign in.
window.SUPABASE_CONFIG = {
  url: "https://jkspstlxuigujazbtaay.supabase.co",
  anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imprc3BzdGx4dWlndWphemJ0YWF5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg3OTUyODAsImV4cCI6MjExNDM3MTI4MH0.f5yqgOyhGxShWfxembdFm6k2TG6Q4U1JgY9AtoBsoGY",
};

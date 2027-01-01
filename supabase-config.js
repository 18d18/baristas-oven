// Supabase connection settings for The Barista's Oven site and admin page.
//
// Get both values from your Supabase project:
//   Project Settings -> API -> Project URL
//   Project Settings -> API -> Project API keys -> anon public
//
// The anon key is safe to keep in this file. Row Level Security controls what it can do:
//  - Anyone can READ the site content and gallery.
//  - Only signed-in users can WRITE. Keep "Allow new users to sign up" turned OFF in
//    Supabase (Authentication -> Providers -> Email) so only Ann can sign in.
window.SUPABASE_CONFIG = {
  url: "https://lvefffhjbdihpcfhiyav.supabase.co",
  anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx2ZWZmZmhqYmRpaHBjZmhpeWF2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1NjAxNTEsImV4cCI6MjExMjEzNjE1MX0.jvfrQgHMridlXUZ9WCisCpUSJmylhC3cJxDcon2sRnE",
};

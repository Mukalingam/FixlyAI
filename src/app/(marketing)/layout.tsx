import { Navbar } from "@/components/landing/navbar";
import { Footer } from "@/components/landing/footer";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export default async function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <div className="min-h-screen bg-white">
      <Navbar isLoggedIn={!!user} />
      {children}
      <Footer />
    </div>
  );
}

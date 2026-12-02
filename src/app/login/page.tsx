import { redirect } from "next/navigation";
import { supabaseConfigured } from "@/lib/supabase";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default function LoginPage() {
  if (!supabaseConfigured()) redirect("/");
  return (
    <main
      className="grid min-h-dvh place-items-center px-4"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/hauz-logo.svg" alt="Hauz" className="mx-auto h-8 w-auto" />
          <p className="mt-2 text-[13px] font-medium uppercase tracking-[0.14em] text-muted">Maintenance</p>
        </div>
        <div className="card p-6">
          <LoginForm />
        </div>
        <p className="mt-4 text-center text-xs text-muted">Staff only. Ask an admin if you need an account.</p>
      </div>
    </main>
  );
}

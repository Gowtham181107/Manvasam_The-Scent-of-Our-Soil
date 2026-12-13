import { RegisterForm } from "@/features/auth/AuthForms";
import { isSupabaseConfigured } from "@/lib/env";

export default function RegisterPage() {
  const configured = isSupabaseConfigured();

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-14">
      <RegisterForm supabaseConfigured={configured} />
    </main>
  );
}

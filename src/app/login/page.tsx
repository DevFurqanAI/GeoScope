import { Suspense } from "react";
import { LoginForm } from "@/components/layout/LoginForm";

export default function LoginPage() {
  return (
    <main className="auth-stage">
      <Suspense fallback={<p className="auth-sheet">Loading sign in…</p>}>
        <LoginForm />
      </Suspense>
    </main>
  );
}

"use client";
import { useActionState } from "react";
import { signIn } from "@/app/actions/auth";
import { FormError } from "@/components/modal";

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, null);
  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="field-label">Email</span>
        <input name="email" type="email" required autoComplete="email" className="input" />
      </label>
      <label className="block">
        <span className="field-label">Password</span>
        <input name="password" type="password" required autoComplete="current-password" className="input" />
      </label>
      <FormError error={state?.error} />
      <button className="btn w-full" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

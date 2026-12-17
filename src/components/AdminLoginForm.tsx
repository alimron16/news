"use client";

import { useActionState } from "react";
import { loginAdminAction, type LoginState } from "@/actions/auth.actions";
import { UiIcon } from "@/components/UiIcon";

interface AdminLoginFormProps {
  callbackUrl: string;
}

const initialState: LoginState = {};

export function AdminLoginForm({ callbackUrl }: AdminLoginFormProps) {
  const [state, formAction, pending] = useActionState(
    loginAdminAction,
    initialState
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="callbackUrl" value={callbackUrl} />

      {state.error && (
        <div className="font-mono-nb flex items-center gap-2 rounded-lg border-[2.5px] border-[#121212] bg-[#FF5CA8] p-3 text-xs font-bold text-[#121212] shadow-[3px_3px_0px_#121212]">
          <UiIcon name="alert" className="h-4 w-4" />
          <span>{state.error}</span>
        </div>
      )}

      <div>
        <label htmlFor="email" className="nb-label">
          Email Admin
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="superadmin@newsportal.local"
          className="nb-input"
        />
      </div>

      <div>
        <label htmlFor="password" className="nb-label">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="••••••••"
          className="nb-input"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="nb-btn nb-btn-lime w-full py-3 text-sm"
      >
        {pending ? "MEMVERIFIKASI..." : "MASUK KE PANEL ADMIN →"}
      </button>
    </form>
  );
}

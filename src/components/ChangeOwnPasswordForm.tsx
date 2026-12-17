"use client";

import { useRef, useState, useTransition } from "react";
import { changeOwnPasswordAction } from "@/actions/admin.actions";
import { UiIcon } from "@/components/UiIcon";

export function ChangeOwnPasswordForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setFeedback(null);

    startTransition(async () => {
      const res = await changeOwnPasswordAction(formData);
      if (res.ok) {
        formRef.current?.reset();
        setFeedback({
          type: "success",
          text: res.message || "Password berhasil diperbarui.",
        });
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Gagal mengubah password.",
        });
      }
    });
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="nb-card space-y-5 p-6"
    >
      {feedback && (
        <div
          className={`font-mono-nb flex items-center gap-2 rounded-xl border-[3px] border-[#121212] p-3.5 text-xs font-bold shadow-[4px_4px_0px_#121212] ${
            feedback.type === "success" ? "bg-[#B8F227]" : "bg-[#FF5CA8]"
          }`}
        >
          <UiIcon
            name={feedback.type === "success" ? "check" : "alert"}
            className="h-4 w-4"
          />
          <span>{feedback.text}</span>
        </div>
      )}

      <div>
        <label htmlFor="currentPassword" className="nb-label">
          Password Saat Ini *
        </label>
        <input
          id="currentPassword"
          name="currentPassword"
          type="password"
          required
          autoComplete="current-password"
          placeholder="Masukkan password Anda saat ini"
          className="nb-input"
        />
      </div>

      <div>
        <label htmlFor="newPassword" className="nb-label">
          Password Baru (Min. 8 Karakter) *
        </label>
        <input
          id="newPassword"
          name="newPassword"
          type="password"
          required
          minLength={8}
          maxLength={100}
          autoComplete="new-password"
          placeholder="Minimal 8 karakter"
          className="nb-input"
        />
      </div>

      <div>
        <label htmlFor="confirmPassword" className="nb-label">
          Konfirmasi Password Baru *
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          required
          minLength={8}
          maxLength={100}
          autoComplete="new-password"
          placeholder="Ulangi password baru"
          className="nb-input"
        />
      </div>

      <div className="flex justify-end pt-1">
        <button
          type="submit"
          disabled={isPending}
          className="nb-btn nb-btn-lime w-full py-2.5 sm:w-auto sm:px-6"
        >
          {isPending ? "MEMPROSES..." : "SIMPAN PASSWORD BARU →"}
        </button>
      </div>
    </form>
  );
}

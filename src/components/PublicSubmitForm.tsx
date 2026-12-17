"use client";

import Script from "next/script";
import { useRef, useState } from "react";
import { UiIcon } from "@/components/UiIcon";
import { ARTICLE_CATEGORIES } from "@/lib/article-meta";
import { SOCIAL_PLATFORMS } from "@/lib/social";

interface PublicSubmitFormProps {
  turnstileSiteKey: string;
}

interface SubmitResponse {
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
}

export function PublicSubmitForm({ turnstileSiteKey }: PublicSubmitFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [senderName, setSenderName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string[] | undefined>
  >({});
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    setSuccessMessage(null);

    try {
      const formData = new FormData(event.currentTarget);

      const response = await fetch("/api/articles/submit", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as SubmitResponse;

      if (!response.ok) {
        setError(payload.error || "Gagal mengirim berita.");
        if (payload.fieldErrors) {
          setFieldErrors(payload.fieldErrors);
        }
        return;
      }

      setSuccessMessage(
        payload.message ||
          "Berita berhasil dikirim dan sedang menunggu moderasi."
      );
      setIsAnonymous(false);
      setSenderName("");
      formRef.current?.reset();
    } catch {
      setError("Terjadi kesalahan jaringan. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {turnstileSiteKey && (
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js"
          async
          defer
        />
      )}

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className="nb-card space-y-5 p-6"
      >
        {error && (
          <div className="font-mono-nb flex items-center gap-2 rounded-lg border-[2.5px] border-[#121212] bg-[#FF5CA8] p-3 text-xs font-bold text-[#121212] shadow-[3px_3px_0px_#121212]">
            <UiIcon name="alert" className="h-4 w-4" />
            <span>{error}</span>
          </div>
        )}

        {successMessage && (
          <div className="font-mono-nb flex items-center gap-2 rounded-lg border-[2.5px] border-[#121212] bg-[#B8F227] p-3 text-xs font-bold text-[#121212] shadow-[3px_3px_0px_#121212]">
            <UiIcon name="check" className="h-4 w-4" />
            <span>{successMessage}</span>
          </div>
        )}

        <div>
          <label htmlFor="title" className="nb-label">
            Judul Berita *
          </label>
          <input
            id="title"
            name="title"
            type="text"
            required
            minLength={10}
            maxLength={200}
            placeholder="Contoh: Warga RT 05 Pakai Alarm Kentongan Digital (min. 10 karakter)"
            className="nb-input"
          />
          {fieldErrors.title?.[0] && (
            <p className="font-mono-nb mt-1 text-xs font-bold text-[#c81e6a]">
              {fieldErrors.title[0]}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="category" className="nb-label">
            Kategori Berita *
          </label>
          <select
            id="category"
            name="category"
            defaultValue="UMUM"
            className="nb-input"
          >
            {ARTICLE_CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="content" className="nb-label">
            Isi Berita *
          </label>
          <textarea
            id="content"
            name="content"
            rows={9}
            required
            minLength={50}
            placeholder="Tulis cerita lengkapnya di sini (minimal 50 karakter). Pisahkan paragraf dengan baris kosong."
            className="nb-input resize-y"
          />
          {fieldErrors.content?.[0] && (
            <p className="font-mono-nb mt-1 text-xs font-bold text-[#c81e6a]">
              {fieldErrors.content[0]}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="coverImage" className="nb-label">
            Gambar Sampul (Opsional · JPG/PNG/WEBP · Maks. 2 MB)
          </label>
          <input
            id="coverImage"
            name="coverImage"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="nb-input file:font-mono-nb file:mr-3 file:rounded-md file:border-2 file:border-[#121212] file:bg-[#FFC837] file:px-3 file:py-1 file:text-xs file:font-bold"
          />
        </div>

        <div>
          <label htmlFor="youtubeUrl" className="nb-label">
            Link Video YouTube (Opsional)
          </label>
          <input
            id="youtubeUrl"
            name="youtubeUrl"
            type="url"
            placeholder="https://www.youtube.com/watch?v=... atau https://youtu.be/..."
            className="nb-input"
          />
          {fieldErrors.youtubeUrl?.[0] && (
            <p className="font-mono-nb mt-1 text-xs font-bold text-[#c81e6a]">
              {fieldErrors.youtubeUrl[0]}
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="senderName" className="nb-label">
              Nama Pengirim {isAnonymous ? "(Anonim)" : "*"}
            </label>
            <input
              id="senderName"
              name="senderName"
              type="text"
              required={!isAnonymous}
              readOnly={isAnonymous}
              value={isAnonymous ? "Anonim" : senderName}
              onChange={(e) => setSenderName(e.target.value)}
              minLength={2}
              maxLength={100}
              placeholder="Nama lengkap"
              className={`nb-input ${isAnonymous ? "opacity-70" : ""}`}
            />
            <label className="mt-2 flex cursor-pointer items-center gap-2 text-xs font-bold text-[#121212]">
              <input
                type="checkbox"
                name="isAnonymous"
                value="true"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="h-4 w-4 accent-[#121212]"
              />
              Kirim sebagai Anonim (sembunyikan nama)
            </label>
            {fieldErrors.senderName?.[0] && (
              <p className="font-mono-nb mt-1 text-xs font-bold text-[#c81e6a]">
                {fieldErrors.senderName[0]}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="senderEmail" className="nb-label">
              Email Pengirim (Opsional)
            </label>
            <input
              id="senderEmail"
              name="senderEmail"
              type="email"
              placeholder="nama@email.com (opsional)"
              className="nb-input"
            />
            {fieldErrors.senderEmail?.[0] && (
              <p className="font-mono-nb mt-1 text-xs font-bold text-[#c81e6a]">
                {fieldErrors.senderEmail[0]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="senderSocialPlatform" className="nb-label">
              Sosial Media (Opsional)
            </label>
            <select
              id="senderSocialPlatform"
              name="senderSocialPlatform"
              defaultValue=""
              className="nb-input"
            >
              <option value="">-- Tidak ditampilkan --</option>
              {SOCIAL_PLATFORMS.map((sp) => (
                <option key={sp.value} value={sp.value}>
                  {sp.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="senderSocialHandle" className="nb-label">
              Username Sosmed (Opsional)
            </label>
            <input
              id="senderSocialHandle"
              name="senderSocialHandle"
              type="text"
              maxLength={120}
              placeholder="Contoh: budisantoso atau @budisantoso"
              className="nb-input"
            />
            {fieldErrors.senderSocialHandle?.[0] && (
              <p className="font-mono-nb mt-1 text-xs font-bold text-[#c81e6a]">
                {fieldErrors.senderSocialHandle[0]}
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="senderPhone" className="nb-label">
            Nomor Telepon / WhatsApp (Opsional)
          </label>
          <input
            id="senderPhone"
            name="senderPhone"
            type="tel"
            maxLength={30}
            placeholder="08xxxxxxxxxx"
            className="nb-input"
          />
        </div>

        {turnstileSiteKey && (
          <div className="cf-turnstile" data-sitekey={turnstileSiteKey} />
        )}

        <button
          type="submit"
          disabled={submitting}
          className="nb-btn nb-btn-lime w-full py-3 text-sm"
        >
          {submitting ? "MENGIRIM KE REDAKSI..." : "KIRIM BERITA KE REDAKSI →"}
        </button>
      </form>
    </>
  );
}

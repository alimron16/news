"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateArticleAction } from "@/actions/article.actions";
import { UiIcon } from "@/components/UiIcon";
import {
  ARTICLE_CATEGORIES,
  ARTICLE_PLACEMENTS,
  type ArticleCategoryValue,
  type ArticlePlacementValue,
} from "@/lib/article-meta";
import { SOCIAL_PLATFORMS, type SocialPlatformValue } from "@/lib/social";

interface EditArticleFormProps {
  article: {
    id: string;
    title: string;
    slug: string;
    content: string;
    coverImage: string | null;
    youtubeUrl: string | null;
    category: ArticleCategoryValue;
    placement: ArticlePlacementValue;
    senderName: string;
    senderEmail: string | null;
    senderPhone: string | null;
    senderSocialPlatform: SocialPlatformValue | null;
    senderSocialHandle: string | null;
    status: string;
  };
}

export function EditArticleForm({ article }: EditArticleFormProps) {
  const router = useRouter();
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
      const res = await updateArticleAction(formData);
      if (res.ok) {
        setFeedback({
          type: "success",
          text: res.message || "Perubahan berhasil disimpan.",
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Gagal menyimpan perubahan.",
        });
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="nb-card space-y-5 p-6">
      <input type="hidden" name="id" value={article.id} />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-dashed border-[#121212] pb-4">
        <div>
          <span className="nb-tag mb-2 bg-[#2CEAA3]">{article.status}</span>
          <h1 className="font-display text-2xl font-black text-[#121212]">
            Edit Artikel
          </h1>
          <p className="font-mono-nb mt-1 text-xs text-neutral-700">
            SLUG: <code>{article.slug}</code>
          </p>
        </div>
        <Link
          href={`/admin?status=${article.status}`}
          className="nb-btn nb-btn-card"
        >
          ← KEMBALI KE DASHBOARD
        </Link>
      </div>

      {feedback && (
        <div
          className={`font-mono-nb flex items-center gap-2 rounded-lg border-[2.5px] border-[#121212] p-3 text-xs font-bold shadow-[3px_3px_0px_#121212] ${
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
        <label className="nb-label">Judul Berita *</label>
        <input
          name="title"
          type="text"
          required
          minLength={10}
          maxLength={200}
          defaultValue={article.title}
          className="nb-input"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="nb-label">Kategori Berita *</label>
          <select
            name="category"
            defaultValue={article.category}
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
          <label className="nb-label">Posisi Card di Beranda *</label>
          <select
            name="placement"
            defaultValue={article.placement}
            className="nb-input"
          >
            {ARTICLE_PLACEMENTS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="nb-label">Link Video YouTube (Opsional)</label>
        <input
          name="youtubeUrl"
          type="url"
          defaultValue={article.youtubeUrl ?? ""}
          placeholder="https://www.youtube.com/watch?v=... atau https://youtu.be/..."
          className="nb-input"
        />
      </div>

      <div>
        <label className="nb-label">Isi Berita (HTML aman / teks) *</label>
        <textarea
          name="content"
          rows={12}
          required
          minLength={50}
          defaultValue={article.content}
          className="nb-input font-mono-nb resize-y text-xs"
        />
      </div>

      <div className="space-y-3 rounded-xl border-[2.5px] border-[#121212] bg-[#F6F1E3] p-4">
        <div className="nb-label mb-0">Gambar Sampul</div>
        {article.coverImage && (
          <div className="space-y-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={article.coverImage}
              alt={article.title}
              className="max-h-52 rounded-lg border-[2.5px] border-[#121212] object-cover"
            />
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold">
              <input
                type="checkbox"
                name="removeCoverImage"
                value="true"
                className="h-4 w-4 accent-[#121212]"
              />
              Hapus gambar sampul saat ini
            </label>
          </div>
        )}
        <div>
          <label className="nb-label">
            Ganti gambar sampul (JPG/PNG/WEBP · maks. 2 MB)
          </label>
          <input
            name="coverImage"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="nb-input bg-[#FFFDF7] file:font-mono-nb file:mr-2 file:rounded file:border-2 file:border-[#121212] file:bg-[#FFC837] file:px-2.5 file:py-1 file:text-xs file:font-bold"
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <label className="nb-label">Nama Pengirim *</label>
          <input
            name="senderName"
            type="text"
            required
            defaultValue={article.senderName}
            className="nb-input"
          />
        </div>
        <div>
          <label className="nb-label">Email Pengirim (Opsional)</label>
          <input
            name="senderEmail"
            type="email"
            defaultValue={article.senderEmail ?? ""}
            className="nb-input"
          />
        </div>
        <div>
          <label className="nb-label">Telepon Pengirim</label>
          <input
            name="senderPhone"
            type="tel"
            defaultValue={article.senderPhone ?? ""}
            className="nb-input"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="nb-label">Sosial Media Pengirim (Opsional)</label>
          <select
            name="senderSocialPlatform"
            defaultValue={article.senderSocialPlatform ?? ""}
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
          <label className="nb-label">Username Sosmed (Opsional)</label>
          <input
            name="senderSocialHandle"
            type="text"
            defaultValue={article.senderSocialHandle ?? ""}
            placeholder="Contoh: budisantoso"
            className="nb-input"
          />
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <Link
          href={`/admin?status=${article.status}`}
          className="nb-btn nb-btn-card"
        >
          BATAL
        </Link>
        <button
          type="submit"
          disabled={isPending}
          className="nb-btn nb-btn-lime"
        >
          {isPending ? "MENYIMPAN..." : "SIMPAN PERUBAHAN →"}
        </button>
      </div>
    </form>
  );
}

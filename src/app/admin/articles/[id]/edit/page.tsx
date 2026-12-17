import { notFound } from "next/navigation";
import { AdminNav } from "@/components/AdminNav";
import { EditArticleForm } from "@/components/EditArticleForm";
import { requirePagePermission } from "@/lib/authorization";
import { articleRepository } from "@/repositories/article.repository";

interface EditArticlePageProps {
  params: Promise<{ id: string }>;
}

export default async function EditArticlePage({
  params,
}: EditArticlePageProps) {
  const admin = await requirePagePermission("article:edit");
  const { id } = await params;

  const article = await articleRepository.findById(id);
  if (!article) {
    notFound();
  }

  return (
    <div className="min-h-screen">
      <AdminNav admin={admin} activePath="/admin" />
      <main className="mx-auto max-w-4xl px-4 pt-7 pb-16">
        <EditArticleForm article={article} />
      </main>
    </div>
  );
}

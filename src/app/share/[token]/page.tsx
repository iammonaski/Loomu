import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDb } from "@/server/db";
import { getPageByShareToken } from "@/server/db/pages-repository";
import { SharePageClient } from "./share-client";

interface SharePageProps {
  params: Promise<{ token: string }>;
}

export async function generateMetadata({
  params,
}: SharePageProps): Promise<Metadata> {
  const { token } = await params;
  const page = await getPageByShareToken(getDb(), token);
  if (!page) {
    return { title: "Page not found · Loomu" };
  }

  const title = page.icon ? `${page.icon} ${page.title}` : page.title;
  return {
    title: `${title} · Loomu`,
    description: "Published view-only page on Loomu.",
    openGraph: {
      title,
      description: "Published view-only page on Loomu.",
      type: "article",
    },
  };
}

async function SharePageContent({ params }: SharePageProps) {
  const { token } = await params;
  const page = await getPageByShareToken(getDb(), token);
  if (!page) {
    notFound();
  }

  return (
    <SharePageClient
      page={{
        id: page.id,
        title: page.title,
        icon: page.icon,
        updatedAt: page.updatedAt.toISOString(),
      }}
    />
  );
}

export default function SharePage({ params }: SharePageProps) {
  return (
    <Suspense fallback={null}>
      <SharePageContent params={params} />
    </Suspense>
  );
}

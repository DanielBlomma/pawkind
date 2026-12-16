import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

/** The metadata of a page: its name from the Nav messages. The layout adds " – PawKind demo". */
export async function pageMetadata(
  params: Promise<{ locale: string }>,
  page: "discover" | "shelters" | "sponsors" | "settings" | "help",
): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Nav" });
  return { title: t(page) };
}

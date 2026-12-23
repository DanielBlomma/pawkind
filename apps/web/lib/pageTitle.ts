import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

/**
 * The metadata of a page: its name from the Nav messages and the app name, for example "Help – PawKind demo".
 * The page makes the full title, because a title template of the layout does not apply to the home page.
 */
export async function pageMetadata(
  params: Promise<{ locale: string }>,
  page: "discover" | "shelters" | "sponsors" | "settings" | "help" | "myAnimals",
): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return { title: `${t(`Nav.${page}`)} – ${t("Metadata.title")}` };
}

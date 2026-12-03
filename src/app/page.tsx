import { getTranslations } from "next-intl/server";

export default async function HomePage() {
  const t = await getTranslations("common");

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col items-center justify-center p-6 text-center">
      <h1 className="text-2xl font-semibold">{t("appName")}</h1>
      <p className="text-text-muted mt-2 text-sm">{t("stubNote")}</p>
    </main>
  );
}

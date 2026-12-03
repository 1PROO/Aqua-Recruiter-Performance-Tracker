import { getTranslations } from "next-intl/server";

export default async function LoginPage() {
  const t = await getTranslations("auth");

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center p-6 text-center">
      <h1 className="text-2xl font-semibold">{t("loginTitle")}</h1>
      <p className="text-text-muted mt-2 text-sm">{t("loginSubtitle")}</p>
      <p className="text-text-muted mt-4 text-xs">{t("loginStubNote")}</p>
    </main>
  );
}

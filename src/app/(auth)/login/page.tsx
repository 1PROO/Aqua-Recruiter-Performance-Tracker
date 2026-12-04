import Image from "next/image";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { LoginForm } from "@/components/features/auth/login-form";
import { LocaleSwitcher } from "@/components/features/shell/locale-switcher";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { getHomeRouteForRole } from "@/lib/permissions";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role, is_active")
        .eq("id", user.id)
        .maybeSingle();

      if (profile?.is_active) {
        redirect(getHomeRouteForRole(profile.role));
      }
    }
  }

  const [tAuth, tCommon] = await Promise.all([getTranslations("auth"), getTranslations("common")]);

  return (
    <main className="bg-bg text-text flex min-h-dvh flex-col items-center justify-center px-4 py-6 sm:px-6">
      <div className="flex w-full max-w-md min-w-0 flex-col gap-4">
        <Card className="w-full">
          <CardHeader className="items-center text-center">
            <Image
              src="/brand/aqua-logo.png"
              alt={tCommon("companyName")}
              width={276}
              height={100}
              priority
              className="mb-2 h-12 w-auto object-contain"
            />
            <CardTitle className="text-xl font-semibold">{tAuth("loginTitle")}</CardTitle>
            <CardDescription>{tAuth("loginSubtitle")}</CardDescription>
          </CardHeader>

          <CardContent>
            <LoginForm />
          </CardContent>

          <CardFooter className="border-border justify-center border-t pt-3 pb-3">
            <LocaleSwitcher variant="ghost" className="text-text-muted text-xs" />
          </CardFooter>
        </Card>

        <p className="text-text-muted text-center text-xs">{tAuth("loginBrandTagline")}</p>
      </div>
    </main>
  );
}

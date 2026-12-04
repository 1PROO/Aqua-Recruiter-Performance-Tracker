import { PreferencesView } from "@/components/features/shell/preferences-view";
import { getServerTheme } from "@/lib/theme/theme-server";

export const dynamic = "force-dynamic";

export default async function PreferencesPage() {
  const theme = await getServerTheme();

  return <PreferencesView initialTheme={theme} />;
}

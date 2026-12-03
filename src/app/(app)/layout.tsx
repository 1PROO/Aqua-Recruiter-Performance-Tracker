import type { ReactNode } from "react";

export default function AuthenticatedAppLayout({ children }: { children: ReactNode }) {
  return <div className="bg-bg text-text min-h-dvh">{children}</div>;
}

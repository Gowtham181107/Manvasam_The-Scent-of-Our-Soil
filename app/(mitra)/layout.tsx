import type { ReactNode } from "react";
import { AppChrome } from "@/components/shared/AppChrome";

export default function MitraLayout({ children }: { children: ReactNode }) {
  return <AppChrome>{children}</AppChrome>;
}

import type { ReactNode } from "react";
import { AppChrome } from "@/components/shared/AppChrome";

export default function FarmerLayout({ children }: { children: ReactNode }) {
  return <AppChrome>{children}</AppChrome>;
}

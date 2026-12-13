import type { ReactNode } from "react";
import { AppChrome } from "@/components/shared/AppChrome";

export default function TouristLayout({ children }: { children: ReactNode }) {
  return <AppChrome>{children}</AppChrome>;
}

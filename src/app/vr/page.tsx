import type { Metadata } from "next";
import { PublicVrView } from "@/components/visualization/public-vr-view";

export const metadata: Metadata = {
  title: "BioScope Mobile VR — Educational Anatomy",
  description:
    "Public unauthenticated stereoscopic human anatomy viewer for optional mobile VR headsets.",
};

export default function VrPage() {
  return <PublicVrView />;
}

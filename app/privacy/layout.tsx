import { buildPageMetadata } from "@/lib/seo-metadata";

export const metadata = buildPageMetadata({
    title: "Privacy Policy",
    description:
        "How MySupportInfo handles your data: details are read in your browser, reports are never stored, analytics are opt-in, and outside services are listed.",
    path: "/privacy",
});

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

import { buildPageMetadata } from "@/lib/seo-metadata";

export const metadata = buildPageMetadata({
    title: "Terms of Use",
    description:
        "Terms of use for MySupportInfo, a free device and network diagnostic tool: permitted use, accuracy limits, disclaimers and how to contact us.",
    path: "/terms",
});

export default function TermsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

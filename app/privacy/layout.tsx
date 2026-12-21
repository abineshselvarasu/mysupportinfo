import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How MySupportInfo handles your data: device details are read in your browser, reports are never stored, analytics are opt-in, and every outside service is listed.",
  keywords: [
    "privacy policy",
    "GDPR compliant",
    "CCPA compliant",
    "no tracking",
    "data privacy",
    "MySupportInfo privacy",
  ],
  alternates: { canonical: "/privacy" },
  openGraph: {
    title: "Privacy Policy | MySupportInfo",
    description:
      "Device details are read in your browser, reports are never stored, analytics are opt-in, and every outside service is listed.",
    url: "/privacy",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "MySupportInfo Privacy Policy" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Privacy Policy | MySupportInfo",
    description:
      "Device details are read in your browser, reports are never stored, analytics are opt-in, and every outside service is listed.",
    images: ["/og-image.png"],
  },
};

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

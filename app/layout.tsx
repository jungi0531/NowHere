import type { Metadata, Viewport } from "next";
import { Gowun_Batang, Noto_Serif_KR } from "next/font/google";
import "@fontsource-variable/pretendard/dynamic-subset.css";
import "@fontsource-variable/pretendard";
import { AuthBridge } from "@/components/auth-provider";
import { PwaRegister } from "@/components/pwa-register";
import "./globals.css";

const gowun = Gowun_Batang({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
  preload: false,
});

const notoSerif = Noto_Serif_KR({
  weight: "300",
  subsets: ["latin"],
  variable: "--font-num",
  display: "swap",
  preload: false,
});

const skyScript = `(function(){
  var dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  var h = new Date().getHours();
  var phase = dark ? "night" : h < 5 || h >= 20 ? "night" : h < 7 ? "dawn" : h < 17 ? "day" : "dusk";
  document.documentElement.dataset.sky = phase;
})();`;

export const metadata: Metadata = {
  title: {
    default: "지금여기",
    template: "%s · 지금여기",
  },
  description: "숨 한 번, 지금 여기",
  applicationName: "지금여기",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "지금여기",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4efe6" },
    { media: "(prefers-color-scheme: dark)", color: "#161311" },
  ],
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" className={`${gowun.variable} ${notoSerif.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: skyScript }} />
        <AuthBridge />
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}

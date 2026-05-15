import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/hooks/useAuth";
import { SWRProvider } from "@/components/providers/SWRProvider";
import { ServiceWorkerRegistration } from "@/components/providers/ServiceWorkerRegistration";
import { ToastProvider } from "@/components/ui/Toast";
import { StatusPillProvider } from "@/components/ui/StatusPill";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#050507",
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "Reps Tracker",
  description: "Track daily reps and yearly fitness goals",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Reps Tracker",
  },
  icons: {
    apple: "/icons/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {/* Mesh gradient background */}
        <div
          className="noise pointer-events-none fixed inset-0 -z-10"
          style={{
            background: `
              radial-gradient(ellipse 80% 60% at 20% 10%, rgba(255,138,60,0.06) 0%, transparent 60%),
              radial-gradient(ellipse 60% 50% at 80% 80%, rgba(168,85,247,0.05) 0%, transparent 60%),
              radial-gradient(ellipse 70% 40% at 50% 50%, rgba(255,77,109,0.04) 0%, transparent 60%),
              var(--background)
            `,
          }}
        />
        <SWRProvider>
          <AuthProvider>
            <StatusPillProvider>
              <ToastProvider>{children}</ToastProvider>
            </StatusPillProvider>
          </AuthProvider>
        </SWRProvider>
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}

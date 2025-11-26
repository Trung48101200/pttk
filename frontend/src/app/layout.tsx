import Link from "next/link";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "react-hot-toast";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Reuse Marketplace",
  description: "Mua bán đồ cũ an toàn với VNPay QR",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} bg-slate-50 antialiased`}>
        <Toaster position="top-right" />
        <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 text-sm font-medium text-slate-600">
            <Link href="/" className="text-lg font-semibold text-indigo-600">
              Reuse Market
            </Link>
            <nav className="flex flex-wrap gap-4 text-slate-600">
              <Link href="/" className="transition hover:text-indigo-600">
                Trang chủ
              </Link>
              <Link href="/sell" className="transition hover:text-indigo-600">
                Đăng bán
              </Link>
              <Link href="/seller" className="transition hover:text-indigo-600">
                Quản lý đơn hàng
              </Link>
              <Link href="/cart" className="transition hover:text-indigo-600">
                Giỏ hàng
              </Link>
              <Link href="/purchases" className="transition hover:text-indigo-600">
                Đã mua
              </Link>
            </nav>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}

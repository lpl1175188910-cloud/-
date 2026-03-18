import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "AI简历 - 智能简历制作平台 | AI简历优化·面试指导",
  description: "专业AI简历制作平台，提供智能简历优化、ATS适配、面试模拟等服务。支持50+行业模板，一键导出PDF，帮你拿到心仪offer。",
  keywords: "AI简历,简历制作,简历优化,面试指导,简历模板,ATS简历,求职",
  openGraph: {
    title: "AI简历 - 智能简历制作平台",
    description: "AI驱动的简历优化平台，帮你写出让HR眼前一亮的简历",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className={inter.className}>
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 3000,
            style: {
              background: '#363636',
              color: '#fff',
            },
          }}
        />
      </body>
    </html>
  );
}

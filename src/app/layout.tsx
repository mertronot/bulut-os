import type { Metadata } from "next";
import "./globals.css";



export const metadata: Metadata = {
  title: "BulutOS — Web İşletim Sistemi",
  description:
    "Tarayıcıda çalışan tam ekran Web İşletim Sistemi: uzak masaüstü, bulut dosya sistemi ve tarayıcı içi uygulamalar.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="tr"
      className={`h-full antialiased`}
    >
      <body className="h-full w-full overflow-hidden select-none bg-[#082f49] text-slate-100">
        {children}
      </body>
    </html>
  );
}

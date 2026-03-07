
import type {Metadata} from 'next';
import './globals.css';
import { SafeToaster } from "@/components/app/safe-toaster"
import { Inter } from 'next/font/google';
import { FirebaseClientProvider } from '@/firebase/client-provider';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'GustoBots - Ẩm thực & Thời trang Việt',
  description: 'Chuyên gia AI nhận diện món ăn chuẩn vị và tư vấn phối đồ tinh tế qua hình ảnh.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`} suppressHydrationWarning>
        <FirebaseClientProvider>
          {children}
          <SafeToaster />
        </FirebaseClientProvider>
      </body>
    </html>
  );
}

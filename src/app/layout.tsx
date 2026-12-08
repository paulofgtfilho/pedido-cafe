import type { Metadata } from 'next';
import { Poppins, Rubik } from 'next/font/google';
import './globals.css';

const rubik = Rubik({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-rubik',
});

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-poppins',
});

export const metadata: Metadata = {
  title: 'king of the fork — pedido semanal de café',
  description: 'Controle semanal de torra e compra de cafés especiais — KOF',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`${rubik.variable} ${poppins.variable}`}>
      <body className="min-h-screen bg-background font-sans text-[14px] text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
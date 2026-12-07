import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Navy Reserve Recruitment System | Serve • Support • Strengthen',
  description: 'Official online application and recruitment management system for the 122ND NAVAL COMBAT SUPPORT SQUADRON RESERVE.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 antialiased font-sans">
        {children}
      </body>
    </html>
  );
}

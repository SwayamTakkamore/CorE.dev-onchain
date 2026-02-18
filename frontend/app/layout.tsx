import type { Metadata } from 'next';
import './globals.css';
import { WalletContextProvider } from '@/contexts/WalletContextProvider';

export const metadata: Metadata = {
  title: 'CorE.dev – Habit Tracker',
  description: 'Track your daily habits and build consistency',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <WalletContextProvider>
          {children}
        </WalletContextProvider>
      </body>
    </html>
  );
}

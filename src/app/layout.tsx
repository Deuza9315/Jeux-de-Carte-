import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Rami Tunisien',
  description: 'Café Rami — jeu de rami tunisien au coin du feu',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;700&family=Inter:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}

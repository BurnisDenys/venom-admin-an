import './globals.css';

export const metadata = {
  title: 'AutoTermin AI – KI-Terminassistent',
  description:
    'AutoTermin AI: KI-Terminassistent für Werkstätten, Praxen, Salons und Restaurants. 24/7 Termine buchen, DSGVO-konform, Server in Frankfurt.',
  icons: {
    icon:
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%230F2A22'/%3E%3Ctext x='32' y='43' font-size='30' font-family='sans-serif' font-weight='700' text-anchor='middle' fill='%23CDF56A'%3EAI%3C/text%3E%3C/svg%3E",
  },
  openGraph: {
    title: 'AutoTermin AI – KI-Terminassistent',
    description: 'Mehr Termine, auch nach Feierabend. DSGVO-konform, Server in Frankfurt.',
    type: 'website',
  },
};

export const viewport = {
  themeColor: '#0F2A22',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }) {
  return (
    <html lang="de" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600&family=Inter:wght@400;500;600&family=Instrument+Serif:ital@0;1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}

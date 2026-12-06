import "./globals.css";
import AppProvider from "@/components/AppProvider";

export const metadata = {
  title: { default: "UVA Events Board", template: "%s · UVA Events Board" },
  description: "Events around UVA, pinned to one board.",
};

// Flyer fonts. Loaded with a plain stylesheet link so the CSS can use the family names directly.
const FONTS =
  "https://fonts.googleapis.com/css2?family=Abril+Fatface&family=Archivo:wght@400;500;600;700;800&family=Archivo+Black&family=Bebas+Neue&family=Caveat:wght@500;700&family=Monoton&family=Permanent+Marker&family=Shrikhand&family=Special+Elite&display=swap";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={FONTS} />
      </head>
      <body>
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}

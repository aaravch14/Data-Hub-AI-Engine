import "@fontsource-variable/inter";
import "./style.css";
export const metadata = {
  title: "DataHub AI Engine",
  description: "Explore your PDFs with page references.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

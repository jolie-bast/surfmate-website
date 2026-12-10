import Header from "../../components/Header";
import Footer from "../../components/Footer";
import YesterdaySessions from "../../components/YesterdaySessions";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata({
  title: "Yesterday’s surf sessions",
  description: "The public surf sessions the Surfmate community logged yesterday.",
  path: "/sessions/",
});

export default function SessionsPage() {
  return (
    <>
      <Header />
      <main className="sm-container" style={{ padding: "72px 24px 104px", display: "flex", flexDirection: "column", gap: 28 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 680 }}>
          <h1 className="sm-heavy" style={{ margin: 0, fontSize: "clamp(40px, 5.4vw, 72px)", lineHeight: 0.92 }}>
            Yesterday in the water.
          </h1>
          <p style={{ margin: 0, fontSize: 17, lineHeight: 1.55, color: "var(--sm-ink)" }}>
            Real sessions, logged by surfers on Surfmate. New every day.
          </p>
          <a href="/#download" className="sm-btn sm-btn-dark" style={{ alignSelf: "flex-start" }}>Log your session</a>
        </div>
        <YesterdaySessions />
      </main>
      <Footer />
    </>
  );
}

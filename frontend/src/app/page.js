import Board from "@/components/Board";

// Home page: the events board. `?view=saved` shows only the signed-in user's saved events.
export default async function Home({ searchParams }) {
  const { view } = await searchParams;
  return <Board view={view === "saved" ? "saved" : undefined} />;
}

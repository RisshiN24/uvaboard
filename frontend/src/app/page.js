import Board from "@/components/Board";
import { EVENTS, MY_INTERESTS } from "@/data/events";
import { withFlyer } from "@/lib/flyers";

// Home page: the events board.
// Event data and flyer template data are kept apart; withFlyer() joins them by event id.
// TODO: load events and the user's interests from the FastAPI backend instead of the mock file.
export default function Home() {
  return <Board events={EVENTS.map(withFlyer)} interests={MY_INTERESTS} />;
}

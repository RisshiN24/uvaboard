import EventFormView from "@/views/EventFormView";

export const metadata = { title: "Edit flyer" };

export default async function EditEventPage({ params }) {
  const { id } = await params;
  return <EventFormView key={id} eventId={id} />;
}

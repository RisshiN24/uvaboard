import EventFormView from "@/views/EventFormView";

export const metadata = { title: "Post a flyer" };

// `?org=<org_id>` preselects a hosting organization for its admins.
export default async function PostPage({ searchParams }) {
  const { org } = await searchParams;
  return <EventFormView initialOrgId={typeof org === "string" ? org : ""} />;
}

import OrgView from "@/views/OrgView";

export const metadata = { title: "Organization" };

export default async function OrgPage({ params }) {
  const { id } = await params;
  return <OrgView key={id} orgId={id} />;
}

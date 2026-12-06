import ProfileView from "@/views/ProfileView";

export const metadata = { title: "Your profile" };

export default async function ProfilePage({ searchParams }) {
  const { tab } = await searchParams;
  return <ProfileView tab={typeof tab === "string" ? tab : undefined} />;
}

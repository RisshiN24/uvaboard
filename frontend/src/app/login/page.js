import { LoginView } from "@/views/AuthViews";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }) {
  const { next } = await searchParams;
  return <LoginView next={typeof next === "string" ? next : undefined} />;
}

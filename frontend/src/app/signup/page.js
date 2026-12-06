import { SignupView } from "@/views/AuthViews";

export const metadata = { title: "Sign up" };

export default async function SignupPage({ searchParams }) {
  const { next } = await searchParams;
  return <SignupView next={typeof next === "string" ? next : undefined} />;
}

import FeedbackView from "@/views/FeedbackView";

export const metadata = { title: "Feedback" };

export default async function FeedbackPage({ searchParams }) {
  const { tab } = await searchParams;
  return <FeedbackView tab={tab} />;
}

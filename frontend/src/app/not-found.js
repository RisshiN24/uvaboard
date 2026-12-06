import Link from "next/link";
import { Page, EmptyNote } from "@/components/ui";

export default function NotFound() {
  return (
    <Page>
      <div className="center-note">
        <EmptyNote title="This flyer fell off the board" color="#fde68a">
          <p>The page you wanted isn&apos;t here.</p>
          <p><Link href="/">Back to the board</Link></p>
        </EmptyNote>
      </div>
    </Page>
  );
}

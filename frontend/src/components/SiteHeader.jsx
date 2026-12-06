"use client";

import Link from "next/link";
import AvatarMenu from "@/components/AvatarMenu";
import { useApp } from "@/components/AppProvider";

// Top row on every page: logo, an optional middle slot (month jumps on the board),
// the nav pinned up as paper tags, and the avatar menu.
// `active` is one of "board", "saved", "orgs", "post" or null.
export default function SiteHeader({ active = null, children }) {
  const { signedIn, ready, savedIds } = useApp();

  return (
    <header>
      <Link href="/" className="logo"><i />UVA Events Board</Link>
      {children ?? <div className="spacer" />}
      <nav aria-label="Main">
        <Link href="/" aria-current={active === "board" ? "page" : undefined} style={{ "--t": "-2deg" }}>Board</Link>
        <Link href="/?view=saved" aria-current={active === "saved" ? "page" : undefined} style={{ "--t": "1.5deg" }}>
          Saved{signedIn ? ` (${savedIds.size})` : ""}
        </Link>
        <Link href="/orgs" aria-current={active === "orgs" ? "page" : undefined} style={{ "--t": "-1deg" }}>Orgs</Link>
        <Link href="/post" className="post" aria-current={active === "post" ? "page" : undefined} style={{ "--t": "1deg" }}>
          + Post a flyer
        </Link>
      </nav>
      {!ready ? (
        <div className="avatar" aria-hidden="true"><span /></div>
      ) : signedIn ? (
        <AvatarMenu />
      ) : (
        <Link href="/login" className="login-tag">Log in</Link>
      )}
    </header>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { initialsOf, useApp } from "@/components/AppProvider";
import { SHOW_DEMO_LABELS } from "@/lib/api";

const LINKS = [
  ["/me", "Your profile"],
  ["/me?tab=flyers", "Your flyers"],
  ["/me?tab=saved", "Saved events"],
  ["/me?tab=interests", "Interests"],
  ["/me?tab=orgs", "Your orgs"],
  ["/me?tab=settings", "Account settings"],
  ["/feedback", "Send feedback"],
];

// The polaroid avatar in the header; opens a small menu card.
export default function AvatarMenu() {
  const { profile, logout, toast } = useApp();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (ev) => !wrapRef.current?.contains(ev.target) && setOpen(false);
    const onKey = (ev) => ev.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="avatar-wrap" ref={wrapRef}>
      <button
        className="avatar"
        aria-label="Your account"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span>{initialsOf(profile)}</span>
      </button>
      {open && (
        <div className="menu" role="menu">
          <div className="menu-who">
            <b>{profile?.name || "Signed in"}</b>
            {profile?.email && <small>{profile.email}</small>}
          </div>
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} role="menuitem" onClick={() => setOpen(false)}>{label}</Link>
          ))}
          <button
            role="menuitem"
            onClick={() => {
              setOpen(false);
              logout();
              toast("Logged out");
              router.push("/");
            }}
          >
            Log out
          </button>
          {process.env.NODE_ENV !== "production" && SHOW_DEMO_LABELS && <p className="menu-note">Demo mode: data is stored in this browser only.</p>}
        </div>
      )}
    </div>
  );
}

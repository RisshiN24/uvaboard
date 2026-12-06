"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import { cacheProfile, clearSession, decodeToken, getCachedProfile, getToken, setToken, tokenExpired } from "@/lib/session";

const AppContext = createContext(null);

// App-wide state: who is signed in, their saved events, interests and orgs, the tag list, and toasts.
export default function AppProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState(null);
  const [profile, setProfile] = useState(null); // { name, email, created }
  const [savedIds, setSavedIds] = useState(() => new Set());
  const [interestIds, setInterestIds] = useState([]);
  const [myOrgs, setMyOrgs] = useState([]);
  const [tags, setTags] = useState(null);
  const [toastMsg, setToastMsg] = useState(null);
  const toastTimer = useRef(null);

  const toast = useCallback((text, kind = "ok") => {
    setToastMsg({ text, kind, key: Date.now() });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), kind === "error" ? 4200 : 2600);
  }, []);

  const resetUser = useCallback(() => {
    setUserId(null);
    setProfile(null);
    setSavedIds(new Set());
    setInterestIds([]);
    setMyOrgs([]);
  }, []);

  // Load everything about the signed-in user. Each part fails on its own so one missing route
  // doesn't blank the rest.
  const refreshUser = useCallback(async () => {
    const [me, saved, interests, orgs] = await Promise.allSettled([
      api.me(),
      api.savedEvents(),
      api.interests(),
      api.myOrgs(),
    ]);
    if (me.status === "fulfilled" && me.value) {
      const p = { name: me.value.name, email: me.value.email, created: me.value.created?.toISOString() ?? null };
      cacheProfile(p);
      setProfile(p);
    }
    if (saved.status === "fulfilled") setSavedIds(new Set(saved.value.map((e) => e.id)));
    if (interests.status === "fulfilled") setInterestIds(interests.value.map((t) => t.id));
    if (orgs.status === "fulfilled") setMyOrgs(orgs.value);
  }, []);

  const startSession = useCallback(
    async (token, profilePatch) => {
      const claims = decodeToken(token);
      if (!claims) throw new Error("The server sent a token this app can't read.");
      setToken(token);
      cacheProfile(profilePatch);
      setProfile(getCachedProfile());
      setUserId(claims.sub);
      await refreshUser();
    },
    [refreshUser]
  );

  const login = useCallback(
    async (email, password) => startSession(await api.login({ email, password }), { email }),
    [startSession]
  );

  const signup = useCallback(
    async ({ name, email, password, tagIds }) =>
      startSession(await api.signup({ name, email, password, tagIds }), { name, email }),
    [startSession]
  );

  const logout = useCallback(() => {
    clearSession();
    resetUser();
  }, [resetUser]);

  // Restore the session from localStorage on first load.
  useEffect(() => {
    const token = getToken();
    const claims = token && decodeToken(token);
    if (claims && !tokenExpired(claims)) {
      setUserId(claims.sub);
      setProfile(getCachedProfile());
      refreshUser().finally(() => setReady(true));
    } else {
      if (token) clearSession();
      setReady(true);
    }
  }, [refreshUser]);

  // Any 401 from the API (expired or bad token) signs the user out.
  useEffect(() => {
    const onUnauthorized = () => {
      if (!getToken()) return;
      clearSession();
      resetUser();
      toast("Your session ended. Please log in again.", "error");
    };
    window.addEventListener("uvaboard:unauthorized", onUnauthorized);
    return () => window.removeEventListener("uvaboard:unauthorized", onUnauthorized);
  }, [resetUser, toast]);

  // Sign out when the token's 30 minutes run out, even if no request is made.
  useEffect(() => {
    if (!userId) return;
    const claims = decodeToken(getToken() || "");
    if (!claims?.exp) return;
    const ms = claims.exp * 1000 - Date.now();
    if (ms > 2 ** 31 - 1) return;
    const t = setTimeout(() => window.dispatchEvent(new Event("uvaboard:unauthorized")), Math.max(0, ms));
    return () => clearTimeout(t);
  }, [userId]);

  const loadTags = useCallback(async () => {
    try {
      const list = await api.tags();
      setTags(list);
      return list;
    } catch (err) {
      setTags((t) => t ?? []);
      throw err;
    }
  }, []);

  useEffect(() => {
    loadTags().catch(() => {});
  }, [loadTags]);

  // Save or unsave one event, updating the UI first and rolling back if the server says no.
  const toggleSave = useCallback(
    async (eventId) => {
      const wasSaved = savedIds.has(eventId);
      const next = new Set(savedIds);
      wasSaved ? next.delete(eventId) : next.add(eventId);
      setSavedIds(next);
      try {
        await (wasSaved ? api.unsaveEvents([eventId]) : api.saveEvents([eventId]));
        toast(wasSaved ? "Removed from saved" : "Saved to your board");
      } catch (err) {
        setSavedIds((cur) => {
          const back = new Set(cur);
          wasSaved ? back.add(eventId) : back.delete(eventId);
          return back;
        });
        toast(err.message, "error");
      }
    },
    [savedIds, toast]
  );

  // Replace the user's interests with `ids`, sending only what changed.
  const saveInterests = useCallback(
    async (ids) => {
      const want = new Set(ids);
      const have = new Set(interestIds);
      const add = [...want].filter((id) => !have.has(id));
      const remove = [...have].filter((id) => !want.has(id));
      if (add.length) await api.addInterests(add);
      if (remove.length) await api.removeInterests(remove);
      setInterestIds([...want]);
    },
    [interestIds]
  );

  const value = useMemo(
    () => ({
      ready,
      userId,
      signedIn: !!userId,
      profile,
      setProfile: (p) => {
        cacheProfile(p);
        setProfile((cur) => ({ ...cur, ...p }));
      },
      login,
      signup,
      logout,
      refreshUser,
      savedIds,
      toggleSave,
      interestIds,
      saveInterests,
      myOrgs,
      setMyOrgs,
      tags,
      loadTags,
      toast,
    }),
    [ready, userId, profile, login, signup, logout, refreshUser, savedIds, toggleSave, interestIds, saveInterests, myOrgs, tags, loadTags, toast]
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      {toastMsg && (
        <div key={toastMsg.key} className={`toast ${toastMsg.kind === "error" ? "err" : ""}`} role="status" aria-live="polite">
          {toastMsg.text}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}

// Initials for the avatar: "Jamie Hoo" -> "JH"; falls back to the email.
export function initialsOf(profile) {
  const name = profile?.name?.trim();
  if (name) {
    const parts = name.split(/\s+/);
    return ((parts[0][0] || "") + (parts.length > 1 ? parts.at(-1)[0] : "")).toUpperCase();
  }
  return (profile?.email?.[0] || "?").toUpperCase();
}

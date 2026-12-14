"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function signOut() {
    setBusy(true);
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }
  return <button className="nav-icon" aria-label="Đăng xuất" title="Đăng xuất" disabled={busy} onClick={signOut}><LogOut size={18} /></button>;
}

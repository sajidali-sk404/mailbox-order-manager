"use client";

import { useRouter } from "next/navigation";

export default function SignOut() {
  const router = useRouter();
  const handleClick = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  };
  return (
    <button
      onClick={handleClick}
      className="text-sm text-red-600 hover:text-red-800 underline"
    >
      Sign out
    </button>
  );
}

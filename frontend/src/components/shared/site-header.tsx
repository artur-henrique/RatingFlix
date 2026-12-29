"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/features/auth/auth-context";
import { FormError } from "@/components/shared/form-error";
import { Button } from "@/components/ui/button";

export function SiteHeader() {
  const { user, status, logout } = useAuth();
  const [signOutFailed, setSignOutFailed] = useState(false);

  async function signOut() {
    setSignOutFailed(false);
    try {
      await logout();
    } catch {
      setSignOutFailed(true);
    }
  }

  return (
    <header className="border-b">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 p-4">
        <Link href="/" className="text-lg font-semibold">
          RatingFlix
        </Link>
        <nav className="flex flex-wrap items-center gap-2">
          {status === "authenticated" && (
            <>
              <Button
                variant="ghost"
                size="sm"
                render={<Link href="/feed">Feed</Link>}
                nativeButton={false}
              />
              <Button
                variant="ghost"
                size="sm"
                render={<Link href={`/profiles/${user?.username}`}>Perfil</Link>}
                nativeButton={false}
              />
              <Button variant="outline" size="sm" onClick={signOut}>
                Sair
              </Button>
              {signOutFailed && <FormError message="Não foi possível sair. Tente de novo." />}
            </>
          )}
          {status === "unauthenticated" && (
            <>
              <Button
                variant="ghost"
                size="sm"
                render={<Link href="/login">Entrar</Link>}
                nativeButton={false}
              />
              <Button size="sm" render={<Link href="/register">Criar conta</Link>} nativeButton={false} />
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

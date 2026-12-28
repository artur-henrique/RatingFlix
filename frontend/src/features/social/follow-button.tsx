"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormError } from "@/components/shared/form-error";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-context";
import { requireToken } from "@/features/auth/require-token";
import { getUserProfile } from "@/features/profile/api";
import { ApiError } from "@/lib/api-client";
import { getErrorMessage } from "@/lib/error-messages";
import { toggleFollow } from "./api";

interface FollowButtonProps {
  profileUserId: string;
  profileUsername: string;
}

export function FollowButton({ profileUserId, profileUsername }: FollowButtonProps) {
  const { user, token, status } = useAuth();
  const queryClient = useQueryClient();

  const isOwnProfile = user?.id === profileUserId;
  const followQueryKey = ["profile-follow-status", user?.id, profileUsername] as const;

  // A página de perfil é um Server Component (ADR-003) e o token só existe
  // no localStorage do navegador (ADR-002) — o SSR nunca sabe quem está
  // olhando, então `profile.isFollowing` sempre chega null nele. Só depois
  // de hidratar, com o token em mãos, dá pra saber o estado real — daí essa
  // segunda busca, só quando faz sentido (tem alguém logado, e não é o
  // próprio dono do perfil).
  const followQuery = useQuery({
    queryKey: followQueryKey,
    queryFn: async () => {
      const { profile } = await getUserProfile(profileUsername, 1, token);
      // Numa rota pública, o backend trata um token recusado como visitante e
      // responde sem dizer se ele segue: é o mesmo que um 401.
      if (profile.isFollowing === null) {
        throw new ApiError(401, "Sessão recusada.", { code: "UNAUTHORIZED" });
      }
      return profile.isFollowing;
    },
    enabled: status === "authenticated" && !isOwnProfile,
  });

  const mutation = useMutation({
    mutationFn: async () => toggleFollow(profileUserId, requireToken(token)),
    onSuccess: (result) => {
      queryClient.setQueryData(followQueryKey, result.following);
    },
  });

  if (status !== "authenticated" || isOwnProfile) {
    return null;
  }

  // A ação alterna o estado: sem saber qual é o atual, um clique em "Seguir"
  // poderia deixar de seguir.
  if (followQuery.isError) {
    return (
      <Button variant="outline" onClick={() => followQuery.refetch()}>
        Recarregar
      </Button>
    );
  }

  const isFollowing = followQuery.data;
  const isUnknown = isFollowing === undefined;

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        variant={isFollowing ? "outline" : "default"}
        disabled={isUnknown || mutation.isPending}
        onClick={() => mutation.mutate()}
      >
        {isFollowing ? "Deixar de seguir" : "Seguir"}
      </Button>
      {mutation.isError && (
        <FormError message={getErrorMessage(mutation.error, "Não foi possível concluir. Tente de novo.")} />
      )}
    </div>
  );
}

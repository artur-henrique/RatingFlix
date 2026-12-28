import type { Review } from "@/features/reviews/types";
import type { Paginated } from "@/lib/types";

export interface Badge {
  id: string;
  name: string;
  description: string;
  iconUrl: string;
}

export interface Profile {
  id: string;
  username: string;
  avatarUrl: string | null;
  createdAt: string;
  score: number;
  badges: Badge[];
  // null = ninguém autenticado pediu o perfil (a chamada SSR nunca manda
  // token — ver FollowButton para como o estado real é obtido no cliente)
  isFollowing: boolean | null;
}

export interface ProfileResponse {
  profile: Profile;
  reviews: Paginated<Review>;
}

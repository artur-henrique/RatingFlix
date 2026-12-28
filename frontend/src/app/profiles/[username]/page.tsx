import { notFound, redirect } from "next/navigation";
import { getUserProfile } from "@/features/profile/api";
import { ApiError } from "@/lib/api-client";
import { ProfileReviewItem } from "@/features/profile/profile-review-item";
import { FollowButton } from "@/features/social/follow-button";
import { Pagination } from "@/components/shared/pagination";
import { getTotalPages } from "@/lib/pagination";
import { parsePage, type SearchParam } from "@/lib/search-params";
import { visitorHeaders } from "@/lib/visitor-headers";

interface ProfilePageProps {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ page?: SearchParam }>;
}

export default async function ProfilePage({ params, searchParams }: ProfilePageProps) {
  const { username } = await params;
  const page = parsePage((await searchParams).page);

  const { profile, reviews } = await getUserProfile(username, page, null, await visitorHeaders()).catch((err) => {
    if (err instanceof ApiError && err.status === 404) {
      notFound();
    }
    throw err;
  });

  const totalPages = getTotalPages(reviews);
  if (page > totalPages) {
    redirect(`/profiles/${encodeURIComponent(username)}?page=${totalPages}`);
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-8">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold">{profile.username}</h1>
          <p className="text-sm text-muted-foreground">Score de reputação: {profile.score}</p>
        </div>
        <FollowButton profileUserId={profile.id} profileUsername={profile.username} />
      </div>

      {profile.badges.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {profile.badges.map((badge) => (
            <span
              key={badge.id}
              title={badge.description}
              className="rounded-full bg-secondary px-3 py-1 text-xs text-secondary-foreground"
            >
              {badge.name}
            </span>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Críticas ({reviews.total})</h2>

        {reviews.items.length === 0 && (
          <p className="text-muted-foreground">{profile.username} ainda não avaliou nada.</p>
        )}

        {reviews.items.map((review) => (
          <ProfileReviewItem key={review.id} review={review} />
        ))}
      </div>

      <Pagination page={page} totalPages={totalPages} getHref={(target) => `?page=${target}`} />
    </main>
  );
}

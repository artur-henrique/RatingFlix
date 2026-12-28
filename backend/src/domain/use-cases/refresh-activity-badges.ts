import { ReviewsRepository } from "../repositories/reviews-repository.js";
import { UserBadgesRepository } from "../repositories/user-badges-repository.js";
import { BADGE_RULES, RecalculateUserGamificationUseCase } from "./recalculate-user-gamification.js";

const BATCH_SIZE = 100;

// Rotina diária. O recálculo normal só acontece quando alguém publica ou vota:
// não alcança quem parou de publicar, nem conserta um badge que falhou ou que
// duas contas simultâneas retiraram por engano.
export class RefreshActivityBadgesUseCase {
  constructor(
    private reviewsRepository: ReviewsRepository,
    private userBadgesRepository: UserBadgesRepository,
    private recalculateUserGamificationUseCase: RecalculateUserGamificationUseCase,
    private batchSize = BATCH_SIZE
  ) {}

  async execute(): Promise<void> {
    const done = new Set<string>();
    let after: string | undefined;

    do {
      const authorIds = await this.reviewsRepository.findAuthorIds(this.batchSize, after);
      for (const userId of authorIds) {
        await this.recalculateUserGamificationUseCase.refresh(userId);
        done.add(userId);
      }
      after = authorIds.length === this.batchSize ? authorIds.at(-1) : undefined;
    } while (after);

    // Quem excluiu todas as críticas e ainda tem badge não aparece acima.
    const holderIds = await this.userBadgesRepository.findUserIdsByBadgeNames(BADGE_RULES.map(({ name }) => name));
    for (const userId of holderIds) {
      if (!done.has(userId)) await this.recalculateUserGamificationUseCase.refresh(userId);
    }
  }
}

/**
 * Calculates level completion scores, bonuses, and 1-3 star ratings
 * directly from actual gameplay performance.
 */
export class ScoringManager {
  /**
   * Computes breakdown and total score for a completed level.
   * @param {object} params
   * @returns {{ baseScore: number, purityBonus: number, actionBonus: number, noOverheatBonus: number, noResinBonus: number, noHintBonus: number, timeBonus: number, hintPenalty: number, bonusPoints: number, totalScore: number, stars: number }}
   */
  static calculate({
    purity = 100,
    minPurity = 70,
    actions = 0,
    parActions = 10,
    overheatedEver = false,
    resinContaminated = false,
    hintsUsed = 0,
    freeHints = 1,
    timeSeconds = 0,
    targetTime = 120,
  }) {
    const baseScore = 500;
    const purityAbove = Math.max(0, Math.floor(purity - minPurity));
    const purityBonus = purityAbove * 10;

    const actionsSaved = Math.max(0, parActions - actions);
    const actionBonus = Math.min(300, actionsSaved * 30);

    const noOverheatBonus = overheatedEver ? 0 : 200;
    const noResinBonus = resinContaminated ? 0 : 150;
    const noHintBonus = hintsUsed === 0 ? 100 : 0;
    const timeBonus = timeSeconds <= targetTime ? 100 : 0;

    const paidHints = Math.max(0, hintsUsed - freeHints);
    const hintPenalty = paidHints * 40;

    const bonusPoints = Math.max(
      0,
      purityBonus + actionBonus + noOverheatBonus + noResinBonus + noHintBonus + timeBonus - hintPenalty
    );
    const totalScore = baseScore + bonusPoints;

    // 1 Star: Completed level
    // 2 Stars: Good purity (>= min + 5) and controlled temperature (!overheatedEver)
    // 3 Stars: High purity (>= min + 12), efficient actions (<= par + 3), no overheat, no contamination
    let stars = 1;
    if (purity >= minPurity + 5 && !overheatedEver) {
      stars = 2;
    }
    if (
      purity >= Math.min(99, minPurity + 12) &&
      actions <= parActions + 3 &&
      !overheatedEver &&
      !resinContaminated
    ) {
      stars = 3;
    }

    return {
      baseScore,
      purityBonus,
      actionBonus,
      noOverheatBonus,
      noResinBonus,
      noHintBonus,
      timeBonus,
      hintPenalty,
      bonusPoints,
      totalScore,
      stars,
    };
  }
}

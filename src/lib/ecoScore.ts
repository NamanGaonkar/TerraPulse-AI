/**
 * Calculate an Eco-Score from 1–100 (higher = healthier).
 * Based on inverse scaling of PM2.5 (ideal < 12 µg/m³) and UV Index thresholds.
 */
export function calculateEcoScore(
  pm25: number | null,
  uvIndex: number | null
): number {
  let score = 100;

  // Penalise PM2.5  (EPA: 12 µg/m³ annual mean is the standard)
  if (pm25 !== null && pm25 > 0) {
    if (pm25 <= 12) {
      score -= (pm25 / 12) * 10;           // 0–10 point deduction
    } else if (pm25 <= 35) {
      score -= 10 + ((pm25 - 12) / 23) * 25; // 10–35 deduction
    } else if (pm25 <= 55) {
      score -= 35 + ((pm25 - 35) / 20) * 20; // 35–55 deduction
    } else {
      score -= 55 + Math.min((pm25 - 55) / 45 * 20, 20); // up to 75 deduction
    }
  }

  // Penalise UV Index (WHO: 0–2 low, 3–5 moderate, 6+ high)
  if (uvIndex !== null && uvIndex > 2) {
    if (uvIndex <= 5) {
      score -= ((uvIndex - 2) / 3) * 10;       // 0–10 deduction
    } else if (uvIndex <= 8) {
      score -= 10 + ((uvIndex - 5) / 3) * 10;  // 10–20 deduction
    } else {
      score -= 20 + Math.min((uvIndex - 8) / 3 * 5, 5); // up to 25 deduction
    }
  }

  return Math.max(1, Math.min(100, Math.round(score)));
}

/**
 * Return a label for the eco-score band.
 */
export function ecoScoreLabel(score: number): string {
  if (score >= 80) return 'excellent';
  if (score >= 60) return 'good';
  if (score >= 40) return 'moderate';
  if (score >= 20) return 'poor';
  return 'critical';
}


export function calculateMetrics(results) {
  const {
    truePositives = 0,
    falsePositives = 0,
    falseNegatives = 0
  } = results;

  const precisionDenominator =
    truePositives + falsePositives;

  const recallDenominator =
    truePositives + falseNegatives;

  const precision = precisionDenominator
    ? truePositives / precisionDenominator
    : 0;

  const recall = recallDenominator
    ? truePositives / recallDenominator
    : 0;

  const f1 = precision + recall
    ? (2 * precision * recall) / (precision + recall)
    : 0;

  return {
    precision: Number((precision * 100).toFixed(2)),
    recall: Number((recall * 100).toFixed(2)),
    f1: Number((f1 * 100).toFixed(2))
  };
}

export function evaluateModel(results, minimumRecall = 0.85) {
  const metrics = calculateMetrics(results);

  return {
    metrics,
    passed: metrics.recall >= minimumRecall * 100
  };
}

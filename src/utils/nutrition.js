import { INGREDIENT_MAP } from '../data/ingredients.js';

/**
 * Compute aggregate nutrition totals and price from a { [ingredientId]: amountInGramsOrMl } map.
 */
export function computeBowlTotals(amounts) {
  const totals = {
    calories: 0,
    protein: 0,
    carbs: 0,
    fats: 0,
    fiber: 0,
    price: 0,
    itemCount: 0,
    totalGrams: 0,
    totalLiquidsMl: 0,
  };

  for (const [id, amount] of Object.entries(amounts)) {
    if (!amount || amount <= 0) continue;
    const item = INGREDIENT_MAP[id];
    if (!item) continue;

    const steps = amount / item.stepAmount;
    totals.calories += item.perStep.calories * steps;
    totals.protein += item.perStep.protein * steps;
    totals.carbs += item.perStep.carbs * steps;
    totals.fats += item.perStep.fats * steps;
    totals.fiber += item.perStep.fiber * steps;
    totals.price += item.pricePerStep * steps;
    totals.itemCount += 1;

    if (item.unit === 'ml') {
      totals.totalLiquidsMl += amount;
    } else {
      totals.totalGrams += amount;
    }
  }

  return {
    calories: Math.round(totals.calories),
    protein: Number(totals.protein.toFixed(1)),
    carbs: Number(totals.carbs.toFixed(1)),
    fats: Number(totals.fats.toFixed(1)),
    fiber: Number(totals.fiber.toFixed(1)),
    price: Math.round(totals.price),
    itemCount: totals.itemCount,
    totalGrams: totals.totalGrams,
    totalLiquidsMl: totals.totalLiquidsMl,
  };
}

/**
 * Format ingredient quantity cleanly (e.g., "100g", "150ml", "30g · 1 scoop").
 */
export function formatAmountLabel(item, amount) {
  if (item.stepNote && item.stepNote.includes('scoop')) {
    const scoops = Number(((amount / item.stepAmount) * 0.5).toFixed(1));
    return `${amount}${item.unit} (${scoops} scoop${scoops === 1 ? '' : 's'})`;
  }
  return `${amount}${item.unit}`;
}

export function getActiveItems(amounts) {
  return Object.entries(amounts)
    .filter(([, amount]) => amount > 0)
    .map(([id, amount]) => ({
      ...INGREDIENT_MAP[id],
      amount,
    }))
    .filter(Boolean);
}

export function generateOrderId() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `FB-${num}`;
}

import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, animate } from 'framer-motion';
import { Flame, Dumbbell, Wheat, Droplet, Leaf, Minus, Plus, X, Trash2, ArrowRight, Sparkles } from 'lucide-react';
import { formatAmountLabel } from '../utils/nutrition';
import { IngredientMiniIcon } from './IngredientPieceSvg';

function AnimatedNumber({ value, decimals = 0 }) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const controls = animate(prevRef.current, value, {
      duration: 0.38,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        setDisplay(decimals > 0 ? Number(latest.toFixed(decimals)) : Math.round(latest));
      },
    });
    prevRef.current = value;
    return () => controls.stop();
  }, [value, decimals]);

  return <>{decimals > 0 ? display.toFixed(decimals) : display}</>;
}

export function NutritionHud({
  totals,
  activeItems,
  onStepChange,
  onRemove,
  onClearAll,
  onProceedToOrder,
  isDropping = false,
}) {
  const isEmpty = activeItems.length === 0;

  const pKcal = totals.protein * 4;
  const cKcal = totals.carbs * 4;
  const fKcal = totals.fats * 9;
  const macroKcal = pKcal + cKcal + fKcal;

  const pPct = macroKcal > 0 ? Math.round((pKcal / macroKcal) * 100) : 0;
  const cPct = macroKcal > 0 ? Math.round((cKcal / macroKcal) * 100) : 0;
  const fPct = macroKcal > 0 ? Math.max(0, 100 - pPct - cPct) : 0;

  return (
    <div className="space-y-4">
      {/* Warm Sumi-ink & Parchment Live Macro & Price Card */}
      <div className="relative overflow-hidden rounded-3xl border border-[#E5CEB2]/25 bg-[#1C1714]/80 p-4 sm:p-5 shadow-xl backdrop-blur-xl text-[#F6EDE0]">
        <div className="jp-asanoha-pattern pointer-events-none absolute inset-0 opacity-[0.04]" />
        <div className="relative flex items-center justify-between gap-2 pb-3 border-b border-[#E5CEB2]/20">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#D99B4E]">
              Macro Telemetry
            </p>
            <h2 className="font-serif-display text-xl font-bold text-[#F6EDE0]">
              Nutrition &amp; Price
            </h2>
          </div>

          <div className="text-right">
            <span className="block text-[11px] font-medium text-[#D6C5B2]">Total</span>
            <span
              data-testid="hud-total-price"
              className="font-serif-display text-2xl font-extrabold tracking-tight text-[#F6EDE0] tabular-nums"
            >
              ₹<AnimatedNumber value={totals.price} />
            </span>
          </div>
        </div>

        {/* Macro Tiles */}
        <div className="relative mt-3.5 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {/* Calories */}
          <div className="rounded-2xl bg-[#C84B43]/15 p-3 ring-1 ring-[#C84B43]/35">
            <div className="flex items-center gap-1.5 text-[#E07A72]">
              <Flame className="h-3.5 w-3.5" />
              <span className="text-[11px] font-bold">Calories</span>
            </div>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="font-serif-display text-xl font-extrabold text-[#F6EDE0] tabular-nums">
                <AnimatedNumber value={totals.calories} />
              </span>
              <span className="text-[11px] font-medium text-[#D6C5B2]">kcal</span>
            </div>
          </div>

          {/* Protein */}
          <div className="relative rounded-2xl bg-[#D99B4E]/15 p-3 ring-1 ring-[#D99B4E]/40">
            <span className="absolute -top-2 right-2 rounded-full bg-[#D99B4E] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#1C1714] shadow-xs">
              Protein
            </span>
            <div className="flex items-center gap-1.5 text-[#D99B4E]">
              <Dumbbell className="h-3.5 w-3.5" />
              <span className="text-[11px] font-bold">Protein</span>
            </div>
            <div className="mt-1 flex items-baseline gap-0.5">
              <span className="font-serif-display text-xl font-extrabold text-[#F6EDE0] tabular-nums">
                <AnimatedNumber value={totals.protein} decimals={1} />
              </span>
              <span className="text-[11px] font-medium text-[#D6C5B2]">g</span>
            </div>
          </div>

          {/* Carbs */}
          <div className="rounded-2xl bg-[#E5CEB2]/8 p-3 ring-1 ring-[#E5CEB2]/15">
            <div className="flex items-center gap-1.5 text-[#E5CEB2]">
              <Wheat className="h-3.5 w-3.5" />
              <span className="text-[11px] font-semibold">Carbs</span>
            </div>
            <div className="mt-1 flex items-baseline gap-0.5">
              <span className="font-serif-display text-lg font-bold text-[#F6EDE0] tabular-nums">
                <AnimatedNumber value={totals.carbs} decimals={1} />
              </span>
              <span className="text-[11px] font-medium text-[#D6C5B2]">g</span>
            </div>
          </div>

          {/* Healthy Fats */}
          <div className="rounded-2xl bg-[#E5CEB2]/8 p-3 ring-1 ring-[#E5CEB2]/15">
            <div className="flex items-center gap-1.5 text-[#E07A72]">
              <Droplet className="h-3.5 w-3.5" />
              <span className="text-[11px] font-semibold">Healthy Fats</span>
            </div>
            <div className="mt-1 flex items-baseline gap-0.5">
              <span className="font-serif-display text-lg font-bold text-[#F6EDE0] tabular-nums">
                <AnimatedNumber value={totals.fats} decimals={1} />
              </span>
              <span className="text-[11px] font-medium text-[#D6C5B2]">g</span>
            </div>
          </div>

          {/* Fiber */}
          <div className="col-span-2 sm:col-span-2 rounded-2xl bg-[#E5CEB2]/8 p-3 ring-1 ring-[#E5CEB2]/15 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[#D99B4E]">
              <Leaf className="h-3.5 w-3.5" />
              <span className="text-[11px] font-semibold">Dietary Fiber</span>
            </div>
            <div className="flex items-baseline gap-0.5">
              <span className="font-serif-display text-lg font-bold text-[#F6EDE0] tabular-nums">
                <AnimatedNumber value={totals.fiber} decimals={1} />
              </span>
              <span className="text-[11px] font-medium text-[#D6C5B2]">g</span>
            </div>
          </div>
        </div>

        {/* Energy Split */}
        <div className="relative mt-3.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#D6C5B2] mb-1.5">
            <span>Energy Ratio</span>
            {macroKcal > 0 ? (
              <span className="tabular-nums">
                <span className="text-[#D99B4E] font-bold">P {pPct}%</span> ·{' '}
                <span className="text-[#E5CEB2] font-semibold">C {cPct}%</span> ·{' '}
                <span className="text-[#E07A72] font-semibold">F {fPct}%</span>
              </span>
            ) : (
              <span>Add ingredients to calculate</span>
            )}
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#E5CEB2]/15 flex">
            {macroKcal > 0 && (
              <>
                <motion.div className="h-full bg-[#D99B4E]" animate={{ width: `${pPct}%` }} transition={{ duration: 0.35 }} />
                <motion.div className="h-full bg-[#E5CEB2]" animate={{ width: `${cPct}%` }} transition={{ duration: 0.35 }} />
                <motion.div className="h-full bg-[#C84B43]" animate={{ width: `${fPct}%` }} transition={{ duration: 0.35 }} />
              </>
            )}
          </div>
        </div>
      </div>

      {/* Interactive "Your Bowl Mix" + Proceed CTA */}
      <div className="relative overflow-hidden rounded-3xl border border-[#E5CEB2]/25 bg-[#1C1714]/80 p-4 sm:p-5 shadow-xl backdrop-blur-xl text-[#F6EDE0]">
        <div className="jp-asanoha-pattern pointer-events-none absolute inset-0 opacity-[0.04]" />
        <div className="relative flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#D99B4E]" />
            <h3 className="font-serif-display text-base font-bold text-[#F6EDE0]">
              Your Bowl Mix
            </h3>
            {totals.itemCount > 0 && (
              <span className="rounded-full bg-[#D99B4E]/20 px-2 py-0.5 text-[11px] font-bold text-[#D99B4E] tabular-nums">
                {totals.totalGrams > 0 ? `${totals.totalGrams}g` : ''}
                {totals.totalGrams > 0 && totals.totalLiquidsMl > 0 ? ' + ' : ''}
                {totals.totalLiquidsMl > 0 ? `${totals.totalLiquidsMl}ml` : ''}
              </span>
            )}
          </div>
          {!isEmpty && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-400/15 transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>

        {isEmpty ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-white/5 py-5 px-4 text-center">
            <p className="text-xs font-medium text-zinc-400">
              Empty glass bowl. Tap any pantry item to drop it under studio lights.
            </p>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2 max-h-52 overflow-y-auto pr-1 custom-scrollbar">
            <AnimatePresence initial={false}>
              {activeItems.map((item) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.88 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ duration: 0.2 }}
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 pl-1.5 pr-1.5 py-1 shadow-sm"
                >
                  <IngredientMiniIcon ingredient={item} sizeClass="h-6 w-6" />
                  <span className="text-xs font-semibold text-zinc-100 whitespace-nowrap">
                    {item.name} ·{' '}
                    <span className="text-[#D99B4E] font-bold tabular-nums">
                      {formatAmountLabel(item, item.amount)}
                    </span>
                  </span>

                  <div className="flex items-center rounded-full bg-white/10 px-0.5 py-0.5">
                    <motion.button
                      whileTap={{ scale: 0.85 }}
                      type="button"
                      onClick={() => onStepChange(item.id, -item.stepAmount)}
                      aria-label={`Decrease ${item.name}`}
                      className="flex h-5 w-5 items-center justify-center rounded-full text-zinc-200 hover:bg-white/20 transition cursor-pointer"
                    >
                      <Minus className="h-3 w-3" />
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.85 }}
                      type="button"
                      onClick={() => onStepChange(item.id, item.stepAmount)}
                      aria-label={`Increase ${item.name}`}
                      className="flex h-5 w-5 items-center justify-center rounded-full text-[#D99B4E] hover:bg-white/20 transition cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                    </motion.button>
                  </div>

                  <motion.button
                    whileTap={{ scale: 0.85 }}
                    type="button"
                    onClick={() => onRemove(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="flex h-5 w-5 items-center justify-center rounded-full text-zinc-400 hover:bg-rose-400/20 hover:text-rose-300 transition cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </motion.button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Prominent Proceed to Order CTA */}
        <motion.button
          whileTap={!isEmpty && !isDropping ? { scale: 0.985 } : undefined}
          type="button"
          disabled={isEmpty || isDropping}
          onClick={onProceedToOrder}
          className={`relative mt-4 flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 font-display text-sm font-bold tracking-wide transition-all duration-200 ${
            isEmpty
              ? 'cursor-not-allowed bg-[#E5CEB2]/10 text-[#D6C5B2]/50'
              : isDropping
              ? 'cursor-wait bg-[#D99B4E] text-[#1C1714] shadow-lg shadow-[#D99B4E]/25'
              : 'cursor-pointer bg-[#C84B43] text-[#F6EDE0] shadow-lg shadow-[#C84B43]/30 hover:bg-[#D95C54]'
          }`}
        >
          <span>
            {isEmpty
              ? 'Proceed to Order (Bowl Empty)'
              : isDropping
              ? 'Dropping Ingredients into Bowl...'
              : `Proceed to Order • ₹${totals.price}`}
          </span>
          {!isEmpty && !isDropping && <ArrowRight className="h-4 w-4" />}
        </motion.button>
      </div>
    </div>
  );
}

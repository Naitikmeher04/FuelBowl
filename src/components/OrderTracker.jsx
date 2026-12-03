import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Scale,
  Bike,
  PackageCheck,
  Clock,
  MapPin,
  RotateCcw,
  FastForward,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { formatAmountLabel } from '../utils/nutrition';
import { IngredientMiniIcon } from './IngredientPieceSvg';

const STAGES = [
  {
    id: 0,
    title: 'Order Confirmed',
    subtitle: 'Ticket received at MyFuel Precision Kitchen',
    icon: CheckCircle2,
  },
  {
    id: 1,
    title: 'Weighing & Crafting Your Macros',
    subtitle: 'Micro-scaling exact grams & fresh pours in kitchen',
    icon: Scale,
  },
  {
    id: 2,
    title: 'Out for Delivery',
    subtitle: 'Rider is en route with chilled insulated pack',
    icon: Bike,
  },
  {
    id: 3,
    title: 'Delivered',
    subtitle: 'Your custom bowl has arrived — enjoy!',
    icon: PackageCheck,
  },
];

export function OrderTracker({ order, onBuildAnother }) {
  const [stage, setStage] = useState(0);
  const [riderProgress, setRiderProgress] = useState(0);
  const [etaSeconds, setEtaSeconds] = useState(14 * 60);

  useEffect(() => {
    if (!order) return;
    setStage(0);
    setRiderProgress(0);
    setEtaSeconds(14 * 60);
  }, [order?.orderId]);

  useEffect(() => {
    if (!order) return;
    if (stage === 0) {
      const t = setTimeout(() => setStage(1), 2400);
      return () => clearTimeout(t);
    }
    if (stage === 1) {
      const t = setTimeout(() => {
        setStage(2);
        setRiderProgress(8);
      }, 3600);
      return () => clearTimeout(t);
    }
    if (stage === 2) {
      const interval = setInterval(() => {
        setRiderProgress((prev) => {
          if (prev >= 100) {
            clearInterval(interval);
            setStage(3);
            setEtaSeconds(0);
            return 100;
          }
          return Math.min(100, prev + 2.5);
        });
        setEtaSeconds((prev) => Math.max(0, prev - 22));
      }, 250);
      return () => clearInterval(interval);
    }
  }, [stage, order]);

  useEffect(() => {
    if (!order || stage >= 2) return;
    const t = setInterval(() => {
      setEtaSeconds((prev) => Math.max(60, prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [stage, order]);

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-[#E5CEB2]/25 bg-[#1C1714]/80 p-8 shadow-xl backdrop-blur-xl text-[#F5EFE6]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D99B4E]/15 text-[#D99B4E]">
            <Utensils className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-serif-display text-2xl font-bold text-[#F6EDE0]">
            No Active Orders Yet
          </h2>
          <p className="mt-2 text-sm text-[#D6C5B2]">
            Craft your custom bowl in the 3D studio and place an order to track live prep &amp; delivery here.
          </p>
          <button
            type="button"
            onClick={onBuildAnother}
            className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[#C84B43] px-5 py-3 text-sm font-bold text-[#F6EDE0] shadow-md hover:bg-[#D95C54] transition cursor-pointer"
          >
            Go to Bowl Studio
          </button>
        </div>
      </div>
    );
  }

  const mins = Math.floor(etaSeconds / 60);
  const secs = etaSeconds % 60;
  const formattedEta = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const handleNextStage = () => {
    if (stage < 2) {
      setStage((s) => s + 1);
      if (stage + 1 === 2) setRiderProgress(12);
    } else if (stage === 2) {
      setRiderProgress(100);
      setEtaSeconds(0);
      setStage(3);
    }
  };

  const currentStageInfo = STAGES[stage];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto max-w-5xl px-4 py-6 sm:py-10 text-[#F5EFE6]"
    >
      <div className="rounded-3xl border border-[#E5CEB2]/25 bg-[#1C1714]/80 p-6 sm:p-8 shadow-xl backdrop-blur-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#D99B4E]/15 px-3 py-1 text-xs font-bold text-[#D99B4E] ring-1 ring-[#D99B4E]/35">
              <span className="relative flex h-2 w-2">
                {stage < 3 && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#C84B43] opacity-75" />
                )}
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#C84B43]" />
              </span>
              Order #{order.orderId}
            </div>
            <h1 className="mt-2 font-serif-display text-2xl sm:text-3xl font-extrabold text-zinc-100">
              {currentStageInfo.title}
            </h1>
            <p className="mt-1 text-sm text-zinc-400">{currentStageInfo.subtitle}</p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-center">
            <div className="rounded-2xl bg-[#0D0B0D]/90 px-4 py-3 text-[#F5EFE6] ring-1 ring-[#E6D5B8]/15 shadow-md">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#D99B4E]">
                <Clock className="h-3.5 w-3.5" />
                {stage === 3 ? 'Completed' : 'Live Countdown'}
              </div>
              <div className="mt-0.5 font-serif-display text-2xl font-extrabold tabular-nums">
                {stage === 3 ? 'Arrived' : formattedEta}
              </div>
            </div>

            {stage < 3 && (
              <motion.button
                whileTap={{ scale: 0.94 }}
                type="button"
                onClick={handleNextStage}
                className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/20 transition cursor-pointer"
              >
                <FastForward className="h-3.5 w-3.5" />
                Next step
              </motion.button>
            )}
          </div>
        </div>

        {/* 4-Step Animated Status Timeline */}
        <div className="mt-7 grid grid-cols-1 md:grid-cols-4 gap-4">
          {STAGES.map((step, idx) => {
            const Icon = step.icon;
            const isCompleted = stage > idx || (stage === 3 && idx === 3);
            const isActive = stage === idx && stage < 3;

            return (
              <motion.div
                key={step.id}
                animate={{ scale: isActive ? 1.01 : 1 }}
                className={`relative flex md:flex-col items-start gap-3.5 rounded-2xl border p-4 transition-colors duration-300 ${
                  isActive
                    ? 'border-[#C84B43]/60 bg-[#291E1B]/80 shadow-sm'
                    : isCompleted
                    ? 'border-[#E5CEB2]/20 bg-[#E5CEB2]/10'
                    : 'border-[#E5CEB2]/10 bg-[#E5CEB2]/5 opacity-55'
                }`}
              >
                <div className="relative flex h-10 w-10 shrink-0 items-center justify-center">
                  {isActive && (
                    <span className="animate-pulse-ring absolute inset-0 rounded-full bg-[#D99B4E]/35" />
                  )}
                  <div
                    className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                      isCompleted
                        ? 'bg-[#D99B4E] text-[#1C1714]'
                        : isActive
                        ? 'bg-[#C84B43] text-[#F6EDE0]'
                        : 'bg-[#E5CEB2]/10 text-[#D6C5B2]'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Step {idx + 1}
                  </p>
                  <h3 className="font-serif-display text-sm font-bold text-zinc-100">{step.title}</h3>
                  <p className="mt-0.5 text-xs text-zinc-400 leading-relaxed">{step.subtitle}</p>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Animated Route Progress Bar */}
        <div className="mt-7 rounded-2xl bg-[#E5CEB2]/8 p-5 ring-1 ring-[#E5CEB2]/15">
          <div className="flex items-center justify-between text-xs font-semibold text-[#D6C5B2] mb-3">
            <span className="flex items-center gap-1.5">
              <Scale className="h-4 w-4 text-[#D99B4E]" />
              MyFuel Kitchen
            </span>
            <span className="text-[#D99B4E] font-bold tabular-nums">
              {stage < 2
                ? 'Weighing & prepping macros...'
                : stage === 2
                ? `Rider en route (${Math.round(riderProgress)}%)`
                : 'Delivered!'}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-[#E07A72]" />
              {order.customerName}
            </span>
          </div>

          <div className="relative h-3 w-full rounded-full bg-[#E5CEB2]/15 overflow-visible">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#C84B43] to-[#D99B4E] transition-all duration-300"
              style={{
                width: `${stage === 3 ? 100 : stage === 2 ? riderProgress : stage === 1 ? 12 : 4}%`,
              }}
            />

            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 transition-all duration-300"
              style={{
                left: `${stage === 3 ? 100 : stage === 2 ? riderProgress : stage === 1 ? 12 : 4}%`,
              }}
            >
              <div className="animate-rider flex h-9 w-9 items-center justify-center rounded-full bg-[#F6EDE0] text-[#1C1714] shadow-lg ring-2 ring-[#C84B43]">
                <Bike className="h-4 w-4" />
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
            <span>
              Delivering to: <strong className="text-zinc-100">{order.address}</strong>
            </span>
            <span>
              Payment: <strong className="text-zinc-100">{order.paymentMethod}</strong> ·{' '}
              <strong className="text-zinc-100">{order.phone}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Bowl Summary + Macros */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-3xl border border-[#E5CEB2]/25 bg-[#1C1714]/80 p-6 shadow-xl backdrop-blur-xl">
          <h2 className="font-serif-display text-lg font-bold text-zinc-100 mb-3">
            Itemized Bowl Summary
          </h2>
          <ul className="divide-y divide-white/10">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center justify-between py-2.5">
                <div className="flex items-center gap-3">
                  <IngredientMiniIcon ingredient={item} sizeClass="h-9 w-9" />
                  <div>
                    <p className="text-sm font-semibold text-zinc-100">{item.name}</p>
                    <p className="text-xs text-zinc-400">{formatAmountLabel(item, item.amount)}</p>
                  </div>
                </div>
                <span className="font-serif-display text-sm font-bold text-zinc-100 tabular-nums">
                  ₹{Math.round((item.amount / item.stepAmount) * item.pricePerStep)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4">
            <span className="text-sm font-semibold text-zinc-400">Total Amount</span>
            <span className="font-serif-display text-xl font-extrabold text-zinc-100 tabular-nums">
              ₹{order.totals.price}
            </span>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between rounded-3xl border border-[#E5CEB2]/25 bg-[#1C1714]/80 p-6 shadow-xl backdrop-blur-xl">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#D99B4E]">
              <Sparkles className="h-3.5 w-3.5 text-[#C84B43]" />
              Verified Nutrition
            </div>
            <h2 className="mt-1 font-serif-display text-lg font-bold text-[#F6EDE0]">
              Total Bowl Macros
            </h2>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#C84B43]/15 p-3 ring-1 ring-[#C84B43]/35">
                <span className="text-[11px] font-semibold text-[#E07A72]">Calories</span>
                <p className="font-serif-display text-xl font-extrabold text-[#F6EDE0] tabular-nums">
                  {order.totals.calories} kcal
                </p>
              </div>
              <div className="rounded-2xl bg-[#D99B4E]/15 p-3 ring-1 ring-[#D99B4E]/35">
                <span className="text-[11px] font-semibold text-[#D99B4E]">Protein</span>
                <p className="font-serif-display text-xl font-extrabold text-[#F6EDE0] tabular-nums">
                  {order.totals.protein}g
                </p>
              </div>
              <div className="rounded-2xl bg-[#E5CEB2]/8 p-3 ring-1 ring-[#E5CEB2]/15">
                <span className="text-[11px] font-semibold text-[#E5CEB2]">Carbs</span>
                <p className="font-serif-display text-lg font-bold text-[#F6EDE0] tabular-nums">
                  {order.totals.carbs}g
                </p>
              </div>
              <div className="rounded-2xl bg-[#E5CEB2]/8 p-3 ring-1 ring-[#E5CEB2]/15">
                <span className="text-[11px] font-semibold text-[#E07A72]">Healthy Fats</span>
                <p className="font-serif-display text-lg font-bold text-[#F6EDE0] tabular-nums">
                  {order.totals.fats}g
                </p>
              </div>
              <div className="col-span-2 rounded-2xl bg-[#E5CEB2]/8 p-3 ring-1 ring-[#E5CEB2]/15 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#D99B4E]">Dietary Fiber</span>
                <span className="font-serif-display text-base font-bold text-[#F6EDE0] tabular-nums">
                  {order.totals.fiber}g
                </span>
              </div>
            </div>
          </div>

          <motion.button
            whileTap={{ scale: 0.985 }}
            type="button"
            onClick={onBuildAnother}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#C84B43] px-5 py-3.5 font-display text-sm font-bold text-[#F6EDE0] shadow-md hover:bg-[#D95C54] transition cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Craft Another Bowl
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}

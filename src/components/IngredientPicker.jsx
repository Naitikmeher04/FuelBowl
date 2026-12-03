import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Minus, Plus, Search, Sparkles } from 'lucide-react';
import { CATEGORIES, INGREDIENTS } from '../data/ingredients';
import { IngredientMiniIcon } from './IngredientPieceSvg';

function TiltIngredientCard({ item, currentAmount, onStepChange }) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 0, my: 0, glowX: 50, glowY: 50 });
  const [pulseScale, setPulseScale] = useState(1);
  const isActive = currentAmount > 0;

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 8,
      ry: (px - 0.5) * 10,
      mx: (px - 0.5) * 6,
      my: (py - 0.5) * 6,
      glowX: px * 100,
      glowY: py * 100,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, mx: 0, my: 0, glowX: 50, glowY: 50 });
  };

  const triggerStep = (delta) => {
    onStepChange(item.id, delta);
    if (delta > 0) {
      setPulseScale(1.035);
      setTimeout(() => setPulseScale(1), 160);
    }
  };

  return (
    <motion.div
      layout
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={{
        rotateX: tilt.rx,
        rotateY: tilt.ry,
        x: tilt.mx,
        y: tilt.my,
        scale: pulseScale,
      }}
      transition={{ type: 'spring', stiffness: 360, damping: 22 }}
      style={{
        transformPerspective: 900,
        backgroundImage: `radial-gradient(circle at ${tilt.glowX}% ${tilt.glowY}%, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0) 65%)`,
      }}
      data-testid={`ingredient-card-${item.id}`}
      className={`flex flex-col justify-between rounded-2xl border p-3.5 backdrop-blur-xl transition-colors duration-200 ${
        isActive
          ? 'border-[#C84B43]/75 bg-[#291E1B]/85 shadow-lg ring-1 ring-[#C84B43]/40'
          : 'border-[#E5CEB2]/20 bg-[#1C1714]/70 hover:bg-[#241E1A]/80 shadow-md'
      }`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-3 min-w-0">
          <IngredientMiniIcon ingredient={item} sizeClass="h-11 w-11" />
          <div className="min-w-0">
            <h4 className="font-display text-xs sm:text-sm font-bold text-zinc-100 leading-snug">
              {item.name}
            </h4>
            <div className="mt-1 flex flex-wrap items-center gap-1">
              <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-300 ring-1 ring-white/10">
                {item.stepAmount}
                {item.unit}
                {item.stepNote ? ` · ${item.stepNote}` : ''}
              </span>
              <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${item.badgeBg}`}>
                {item.tag}
              </span>
            </div>
          </div>
        </div>

        <span className="font-display text-xs sm:text-sm font-extrabold text-zinc-100 tabular-nums shrink-0">
          ₹{item.pricePerStep}
        </span>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-[#E5CEB2]/15">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#D6C5B2] tabular-nums">
          <span className="font-semibold text-[#D99B4E]">{item.perStep.calories} kcal</span>
          <span>·</span>
          <span className="font-semibold text-[#E07A72]">{item.perStep.protein}g P</span>
        </div>

        {currentAmount === 0 ? (
          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.86 }}
            transition={{ type: 'spring', stiffness: 450, damping: 18 }}
            type="button"
            onClick={() => triggerStep(item.stepAmount)}
            data-testid={`add-${item.id}`}
            className="inline-flex items-center gap-1 rounded-lg bg-[#C84B43] px-2.5 py-1 text-xs font-bold text-[#F6EDE0] shadow-sm hover:bg-[#D95C54] transition cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            {item.stepAmount}
            {item.unit}
          </motion.button>
        ) : (
          <div className="flex items-center rounded-lg bg-[#C84B43] p-0.5 text-[#F6EDE0] shadow-sm">
            <motion.button
              whileTap={{ scale: 0.82 }}
              transition={{ type: 'spring', stiffness: 450, damping: 18 }}
              type="button"
              onClick={() => triggerStep(-item.stepAmount)}
              data-testid={`dec-${item.id}`}
              aria-label={`Decrease ${item.name} by ${item.stepAmount}${item.unit}`}
              className="flex h-6 w-6 items-center justify-center rounded-md hover:bg-black/20 transition cursor-pointer"
            >
              <Minus className="h-3 w-3" />
            </motion.button>
            <span
              data-testid={`amount-${item.id}`}
              className="min-w-[42px] px-1 text-center text-[11px] font-bold tabular-nums"
            >
              {currentAmount}
              {item.unit}
            </span>
            <motion.button
              whileTap={{ scale: 0.82 }}
              transition={{ type: 'spring', stiffness: 450, damping: 18 }}
              type="button"
              onClick={() => triggerStep(item.stepAmount)}
              data-testid={`inc-${item.id}`}
              aria-label={`Increase ${item.name} by ${item.stepAmount}${item.unit}`}
              className="flex h-6 w-6 items-center justify-center rounded-md hover:bg-black/20 transition cursor-pointer"
            >
              <Plus className="h-3 w-3" />
            </motion.button>
          </div>
        )}
      </div>
    </motion.div>
  );
}

export function IngredientPicker({ amounts, onStepChange }) {
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const categoriesToShow =
      activeCategory === 'all'
        ? CATEGORIES
        : CATEGORIES.filter((cat) => cat.id === activeCategory);

    return categoriesToShow
      .map((category) => {
        const items = INGREDIENTS.filter((item) => {
          if (item.category !== category.id) return false;
          if (!q) return true;
          return (
            item.name.toLowerCase().includes(q) ||
            item.tag.toLowerCase().includes(q)
          );
        });
        return { ...category, items };
      })
      .filter((section) => section.items.length > 0);
  }, [activeCategory, searchQuery]);

  return (
    <div className="rounded-3xl border border-[#E5CEB2]/25 bg-[#1C1714]/80 p-4 sm:p-6 shadow-xl backdrop-blur-xl text-[#F6EDE0]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E5CEB2]/20">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#D99B4E]">
            <Sparkles className="h-3.5 w-3.5 text-[#C84B43]" />
            Sumi-e Pantry
          </div>
          <h2 className="font-serif-display text-xl sm:text-2xl font-bold text-[#F6EDE0]">
            Weigh &amp; Drop Ingredients
          </h2>
        </div>

        <div className="relative w-full sm:w-48">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D6C5B2]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search oats, milk..."
            className="w-full rounded-xl border border-[#E5CEB2]/20 bg-[#120F0D]/80 py-2 pl-9 pr-3 text-xs font-medium text-[#F6EDE0] placeholder:text-[#D6C5B2]/65 focus:border-[#D99B4E]/75 focus:bg-[#120F0D]/95 focus:outline-none focus:ring-2 focus:ring-[#D99B4E]/25"
          />
        </div>
      </div>

      {/* Category Pills */}
      <div className="mt-3.5 flex items-center gap-1.5 overflow-x-auto pb-2 custom-scrollbar">
        <button
          type="button"
          onClick={() => setActiveCategory('all')}
          className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
            activeCategory === 'all'
              ? 'bg-[#D99B4E] text-[#1C1714] shadow-sm'
              : 'bg-[#E5CEB2]/10 text-[#D6C5B2] hover:bg-[#E5CEB2]/18 hover:text-[#F6EDE0]'
          }`}
        >
          All Pantry
        </button>
        {CATEGORIES.map((cat) => {
          const isSelected = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                isSelected
                  ? 'bg-[#C84B43] text-[#F6EDE0] shadow-sm'
                  : 'bg-[#E5CEB2]/10 text-[#D6C5B2] hover:bg-[#E5CEB2]/18 hover:text-[#F6EDE0]'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Categorized Pantry Items */}
      <div className="mt-4 space-y-6">
        {filteredSections.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 py-10 text-center">
            <p className="text-sm font-medium text-zinc-400">
              No ingredients match &ldquo;{searchQuery}&rdquo;.
            </p>
          </div>
        ) : (
          filteredSections.map((section) => (
            <section key={section.id} aria-labelledby={`cat-${section.id}`}>
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3
                    id={`cat-${section.id}`}
                    className="font-serif-display text-base font-bold text-zinc-100"
                  >
                    {section.label}
                  </h3>
                  <span className="rounded-md bg-[#E5CEB2]/10 px-2 py-0.5 text-[10px] font-bold text-[#D99B4E] ring-1 ring-[#E5CEB2]/15">
                    {section.stepBadge}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-zinc-400">
                  {section.tagline}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {section.items.map((item) => (
                  <TiltIngredientCard
                    key={item.id}
                    item={item}
                    currentAmount={amounts[item.id] || 0}
                    onStepChange={onStepChange}
                  />
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
}

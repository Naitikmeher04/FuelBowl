import React, { useEffect, useMemo, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Flame,
  Dumbbell,
  Scale,
  PackageCheck,
  ArrowDown,
  Zap,
} from 'lucide-react';
import { BowlScene3D } from './components/BowlScene3D';
import { NutritionHud } from './components/NutritionHud';
import { IngredientPicker } from './components/IngredientPicker';
import { CheckoutModal } from './components/CheckoutModal';
import { OrderTracker } from './components/OrderTracker';
import { computeBowlTotals, generateOrderId, getActiveItems } from './utils/nutrition';

gsap.registerPlugin(ScrollTrigger);

const GOAL_PRESETS = [
  {
    id: 'lean-cut',
    label: 'Lean Cut',
    kcalBadge: '350 kcal',
    amounts: {
      'rolled-oats': 25,
      'almond-milk': 150,
      'whey-isolate': 30,
      blueberries: 50,
      strawberries: 25,
      almonds: 10,
    },
  },
  {
    id: 'post-workout',
    label: 'Post-Workout',
    kcalBadge: '550 kcal',
    amounts: {
      'rolled-oats': 50,
      'toned-milk': 200,
      'whey-isolate': 30,
      'banana-slices': 50,
      blueberries: 25,
      almonds: 10,
    },
  },
  {
    id: 'mass-fuel',
    label: 'Mass Fuel',
    kcalBadge: '800 kcal',
    amounts: {
      muesli: 75,
      'oat-milk': 200,
      'whey-isolate': 30,
      'peanut-butter': 30,
      'banana-slices': 50,
      walnuts: 10,
      raisins: 10,
    },
  },
];

export default function App() {
  // Bowl strictly starts 100% empty
  const [amounts, setAmounts] = useState({});
  const [activePresetId, setActivePresetId] = useState(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const [activeView, setActiveView] = useState('builder'); // 'builder' | 'orders'
  const [dropPhase, setDropPhase] = useState('suspended'); // 'suspended' | 'dropping' | 'landed'
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const dropTimerRef = useRef(null);

  const lenisRef = useRef(null);
  const storySectionRef = useRef(null);
  const storyIntroRef = useRef(null);
  const chapter1Ref = useRef(null);
  const chapter2Ref = useRef(null);
  const chapter3Ref = useRef(null);
  const chapter4Ref = useRef(null);
  const chapter5Ref = useRef(null);
  const storyBarRef = useRef(null);
  const heroSectionRef = useRef(null);
  const builderSectionRef = useRef(null);
  const macrosSectionRef = useRef(null);
  const stageContainerRef = useRef(null);
  const heroOverlayRef = useRef(null);
  const storyProgressRef = useRef(0);
  const dockProgressRef = useRef(0);

  const activeItems = useMemo(() => getActiveItems(amounts), [amounts]);
  const totals = useMemo(() => computeBowlTotals(amounts), [amounts]);

  // Macro percentages & protein-to-calorie ratio
  const pKcal = totals.protein * 4;
  const cKcal = totals.carbs * 4;
  const fKcal = totals.fats * 9;
  const macroTotalKcal = pKcal + cKcal + fKcal;
  const pPct = macroTotalKcal > 0 ? Math.round((pKcal / macroTotalKcal) * 100) : 0;
  const cPct = macroTotalKcal > 0 ? Math.round((cKcal / macroTotalKcal) * 100) : 0;
  const fPct = macroTotalKcal > 0 ? Math.max(0, 100 - pPct - cPct) : 0;
  const proteinPer100Kcal =
    totals.calories > 0 ? ((totals.protein / totals.calories) * 100).toFixed(1) : '0.0';
  const fiberPct = Math.min(100, Math.round((totals.fiber / 18) * 100));

  useEffect(() => {
    return () => {
      if (dropTimerRef.current) clearTimeout(dropTimerRef.current);
    };
  }, []);

  // Subtle mouse parallax for floating Hero frosted-glass cards
  useEffect(() => {
    if (activeView !== 'builder') return undefined;
    const handleMouseMove = (e) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      setParallax({ x: nx * 14, y: ny * 10 });
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [activeView]);

  useEffect(() => {
    if (activeView !== 'builder') return undefined;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      if (storySectionRef.current) {
        const storyTl = gsap.timeline({
          scrollTrigger: {
            trigger: storySectionRef.current,
            start: 'top top',
            end: '+=280%', // 380vh total pinned storytelling sequence
            pin: true,
            scrub: 1.1,
            onUpdate: (self) => {
              storyProgressRef.current = self.progress;
            },
          },
        });

        storyTl.to({}, { duration: 1.0 }, 0);

        if (storyBarRef.current) {
          storyTl.fromTo(
            storyBarRef.current,
            { scaleX: 0 },
            { scaleX: 1, duration: 1.0, ease: 'none' },
            0
          );
        }

        if (storyIntroRef.current) {
          storyTl.to(
            storyIntroRef.current,
            { autoAlpha: 0, y: -24, duration: 0.08, ease: 'power2.in' },
            0.07
          );
        }

        if (chapter1Ref.current) {
          storyTl
            .fromTo(
              chapter1Ref.current,
              { autoAlpha: 0, y: 22 },
              { autoAlpha: 1, y: 0, duration: 0.06, ease: 'power2.out' },
              0.11
            )
            .to(
              chapter1Ref.current,
              { autoAlpha: 0, y: -16, duration: 0.05, ease: 'power2.in' },
              0.22
            );
        }

        if (chapter2Ref.current) {
          storyTl
            .fromTo(
              chapter2Ref.current,
              { autoAlpha: 0, y: 22 },
              { autoAlpha: 1, y: 0, duration: 0.06, ease: 'power2.out' },
              0.28
            )
            .to(
              chapter2Ref.current,
              { autoAlpha: 0, y: -16, duration: 0.05, ease: 'power2.in' },
              0.4
            );
        }

        if (chapter3Ref.current) {
          storyTl
            .fromTo(
              chapter3Ref.current,
              { autoAlpha: 0, y: 22 },
              { autoAlpha: 1, y: 0, duration: 0.06, ease: 'power2.out' },
              0.46
            )
            .to(
              chapter3Ref.current,
              { autoAlpha: 0, y: -16, duration: 0.05, ease: 'power2.in' },
              0.58
            );
        }

        if (chapter4Ref.current) {
          storyTl
            .fromTo(
              chapter4Ref.current,
              { autoAlpha: 0, y: 22 },
              { autoAlpha: 1, y: 0, duration: 0.06, ease: 'power2.out' },
              0.64
            )
            .to(
              chapter4Ref.current,
              { autoAlpha: 0, y: -16, duration: 0.05, ease: 'power2.in' },
              0.76
            );
        }

        if (chapter5Ref.current) {
          storyTl
            .fromTo(
              chapter5Ref.current,
              { autoAlpha: 0, y: 22 },
              { autoAlpha: 1, y: 0, duration: 0.07, ease: 'power2.out' },
              0.81
            )
            .to(
              chapter5Ref.current,
              { autoAlpha: 0, y: -16, duration: 0.04, ease: 'power2.in' },
              0.96
            );
        }
      }

      if (builderSectionRef.current) {
        ScrollTrigger.create({
          trigger: builderSectionRef.current,
          start: 'top 92%',
          end: 'top 25%',
          scrub: true,
          onUpdate: (self) => {
            dockProgressRef.current = self.progress;
          },
        });
      }

      if (heroOverlayRef.current && builderSectionRef.current) {
        gsap.to(heroOverlayRef.current, {
          opacity: 0,
          y: -28,
          ease: 'none',
          scrollTrigger: {
            trigger: builderSectionRef.current,
            start: 'top 94%',
            end: 'top 45%',
            scrub: true,
          },
        });
      }

      if (macrosSectionRef.current) {
        gsap.from(macrosSectionRef.current, {
          y: 36,
          opacity: 0,
          duration: 0.75,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: macrosSectionRef.current,
            start: 'top 82%',
            once: true,
          },
        });
      }

      ScrollTrigger.refresh();
    });

    return () => {
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [activeView]);

  const scrollToTarget = (selector, offset = -72) => {
    if (activeView !== 'builder') {
      setActiveView('builder');
      setTimeout(() => {
        lenisRef.current?.scrollTo(selector, { offset });
      }, 80);
      return;
    }
    if (lenisRef.current) {
      lenisRef.current.scrollTo(selector, { offset });
    } else {
      document.querySelector(selector)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleStepChange = (id, delta) => {
    setActivePresetId(null);
    if (dropPhase !== 'suspended') {
      setDropPhase('suspended');
    }
    setAmounts((prev) => {
      const nextAmount = Math.max(0, (prev[id] || 0) + delta);
      if (nextAmount === 0) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return {
        ...prev,
        [id]: nextAmount,
      };
    });
  };

  const handleApplyPreset = (preset) => {
    if (dropTimerRef.current) clearTimeout(dropTimerRef.current);
    setDropPhase('suspended');
    setActivePresetId(preset.id);
    setAmounts({ ...preset.amounts });
  };

  const handleRemove = (id) => {
    setActivePresetId(null);
    if (dropPhase !== 'suspended') {
      setDropPhase('suspended');
    }
    setAmounts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleClearAll = () => {
    if (dropTimerRef.current) clearTimeout(dropTimerRef.current);
    setActivePresetId(null);
    setDropPhase('suspended');
    setAmounts({});
  };

  const handleProceedToOrder = () => {
    if (activeItems.length === 0 || dropPhase === 'dropping') return;
    if (dropPhase === 'landed') {
      setIsCheckoutOpen(true);
      return;
    }

    setDropPhase('dropping');
    if (dropTimerRef.current) clearTimeout(dropTimerRef.current);
    dropTimerRef.current = setTimeout(() => {
      setDropPhase('landed');
      setIsCheckoutOpen(true);
    }, 1500);
  };

  const handleCloseCheckout = () => {
    setIsCheckoutOpen(false);
    setDropPhase('suspended');
  };

  const handleSubmitOrder = (customerDetails) => {
    if (dropTimerRef.current) clearTimeout(dropTimerRef.current);
    const newOrder = {
      orderId: generateOrderId(),
      createdAt: new Date().toISOString(),
      items: activeItems,
      totals,
      ...customerDetails,
    };
    setIsCheckoutOpen(false);
    setPlacedOrder(newOrder);
    setActiveView('orders');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBuildAnother = () => {
    if (dropTimerRef.current) clearTimeout(dropTimerRef.current);
    setActivePresetId(null);
    setAmounts({});
    setDropPhase('suspended');
    storyProgressRef.current = 0;
    dockProgressRef.current = 0;
    setActiveView('builder');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // SVG Donut Ring circumferences
  const ringR = 26;
  const ringC = 2 * Math.PI * ringR;
  const pLen = (pPct / 100) * ringC;
  const cLen = (cPct / 100) * ringC;
  const fLen = (fPct / 100) * ringC;

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-[#F3E5D0] via-[#EAD8C0] to-[#E5CEB2] text-[#1F1A17] overflow-x-clip">
      <div className="oat-grain-overlay pointer-events-none fixed inset-0 z-0" />

      {/* Minimal Top Bar */}
      <header className="fixed top-0 inset-x-0 z-40 border-b border-[#E5CEB2]/25 bg-[#1C1714]/80 text-[#F6EDE0] backdrop-blur-xl">
        <div className="mx-auto flex h-14 sm:h-16 max-w-[1440px] items-center justify-between px-4 sm:px-6">
          <button
            type="button"
            onClick={() => scrollToTarget('#story-stage', 0)}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <span className="font-serif-display text-xl sm:text-2xl font-extrabold tracking-tight text-[#F6EDE0]">
              My<span className="text-[#D99B4E]">Fuel</span>
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-1 rounded-full bg-[#E5CEB2]/10 p-1 ring-1 ring-[#E5CEB2]/20 backdrop-blur-md">
            <button
              type="button"
              onClick={() => scrollToTarget('#hero-stage', 0)}
              className="rounded-full px-3 py-1 text-xs font-semibold text-[#D6C5B2] hover:bg-[#E5CEB2]/15 hover:text-[#F6EDE0] transition cursor-pointer"
            >
              3D Stage
            </button>
            <button
              type="button"
              onClick={() => scrollToTarget('#builder-section')}
              className="rounded-full px-3 py-1 text-xs font-semibold text-[#D6C5B2] hover:bg-[#E5CEB2]/15 hover:text-[#F6EDE0] transition cursor-pointer"
            >
              Pantry
            </button>
            <button
              type="button"
              onClick={() => scrollToTarget('#macros-section')}
              className="rounded-full px-3 py-1 text-xs font-semibold text-[#D6C5B2] hover:bg-[#E5CEB2]/15 hover:text-[#F6EDE0] transition cursor-pointer"
            >
              Macros &amp; Mix
            </button>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => scrollToTarget('#macros-section')}
              className="flex items-center gap-2 rounded-full bg-[#E5CEB2]/10 px-3.5 py-1.5 text-xs font-bold text-[#F6EDE0] ring-1 ring-[#E5CEB2]/20 tabular-nums shadow-sm hover:bg-[#E5CEB2]/15 transition cursor-pointer"
            >
              <Scale className="h-3.5 w-3.5 text-[#D99B4E]" />
              <span>{totals.totalGrams + totals.totalLiquidsMl}g/ml</span>
              <span className="opacity-35">|</span>
              <span>₹{totals.price}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setActiveView((v) => (v === 'orders' ? 'builder' : 'orders'))
              }
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${activeView === 'orders'
                ? 'bg-[#C84B43] text-[#F6EDE0] shadow-sm'
                : 'bg-[#E5CEB2]/10 text-[#F6EDE0] ring-1 ring-[#E5CEB2]/20 hover:bg-[#E5CEB2]/15'
                }`}
            >
              <PackageCheck className="h-3.5 w-3.5" />
              <span>My Orders</span>
              {placedOrder && <span className="h-2 w-2 rounded-full bg-[#D99B4E]" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Views */}
      {activeView === 'orders' ? (
        <div className="relative z-20 pt-16">
          <OrderTracker order={placedOrder} onBuildAnother={handleBuildAnother} />
        </div>
      ) : (
        <>
          {/* PERSISTENT FULL-VIEWPORT 3D WEBGL GLASS BOWL STAGE */}
          <div
            ref={stageContainerRef}
            className="fixed inset-0 z-10 h-screen w-screen pointer-events-auto"
          >
            <BowlScene3D
              amounts={amounts}
              activeItems={activeItems}
              dockProgressRef={dockProgressRef}
              storyProgressRef={storyProgressRef}
              dropPhase={dropPhase}
            />
          </div>

          {/* SCROLLABLE EDITORIAL STORYTELLING LAYERS */}
          <div className="relative z-20 pointer-events-none">
            {/* SECTION 0: PINNED STORYTELLING SEQUENCE (380vh via pin + scrub) */}
            <section
              id="story-stage"
              ref={storySectionRef}
              className="relative h-screen w-full overflow-hidden"
            >
              <div className="relative mx-auto flex h-full max-w-[1440px] flex-col justify-between px-4 sm:px-8 pt-22 pb-8">
                {/* Initial Empty-Table State (scrollProgress = 0%) */}
                <div
                  ref={storyIntroRef}
                  className="flex flex-1 flex-col justify-between"
                >
                  <div className="max-w-xl">
                    <h2 className="font-serif-display text-4xl sm:text-5xl lg:text-[56px] font-extrabold leading-[1.04] tracking-tight text-[#1F1A17] drop-shadow-[0_2px_14px_rgba(243,229,208,0.92)]">
                      A Quiet Table.{' '}
                      <span className="italic font-bold text-[#C84B43]">Pure</span> Morning Fuel.
                    </h2>
                    <div className="relative overflow-hidden mt-5 rounded-2xl border border-[#E5CEB2]/25 bg-[#1C1714]/80 px-6 py-4 shadow-xl backdrop-blur-xl max-w-lg text-[#F6EDE0]">
                      <div className="jp-asanoha-pattern pointer-events-none absolute inset-0 opacity-[0.04]" />
                      <blockquote className="relative border-l-2 border-[#C84B43] pl-4">
                        <p className="font-serif-display italic text-base sm:text-lg leading-relaxed text-[#F6EDE0]">
                          <span aria-hidden="true" className="mr-1 text-[#D99B4E] not-italic font-bold">
                            &ldquo;
                          </span>
                          No heavy stomachs, no energy crashes&mdash;just steady fuel from your first rep to your last.
                          <span aria-hidden="true" className="ml-0.5 text-[#D99B4E] not-italic font-bold">
                            &rdquo;
                          </span>
                        </p>
                      </blockquote>
                    </div>
                  </div>

                  <div className="self-center flex flex-col items-center gap-1.5 rounded-full border border-[#E5CEB2]/25 bg-[#1C1714]/80 px-5 py-2 text-[#F6EDE0] shadow-lg backdrop-blur-xl">
                    <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#E5CEB2]">
                      Scroll to set the table
                    </span>
                    <ArrowDown className="h-4 w-4 text-[#C84B43] animate-bounce" />
                  </div>
                </div>

                {/* Chapter 1 (15%): The Glass Bowl */}
                <div
                  ref={chapter1Ref}
                  style={{ opacity: 0, visibility: 'hidden' }}
                  className="pointer-events-none absolute left-4 sm:left-8 top-28 max-w-sm rounded-2xl border border-[#E5CEB2]/25 bg-[#1C1714]/80 px-6 py-4 shadow-xl backdrop-blur-xl text-[#F6EDE0]"
                >
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#D99B4E]">
                    01 &middot; The Vessel
                  </p>
                  <h3 className="mt-1 font-serif-display text-xl sm:text-2xl font-extrabold text-[#F6EDE0]">
                    Cool Ice-Blue Glass Bowl
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#D6C5B2] leading-relaxed">
                    Translucent glass settles onto the dark cedar stand and woven bamboo runner, ready for every measured gram.
                  </p>
                </div>

                {/* Chapter 2 (32%): The Carafe & Honey Pot */}
                <div
                  ref={chapter2Ref}
                  style={{ opacity: 0, visibility: 'hidden' }}
                  className="pointer-events-none absolute right-4 sm:right-8 top-28 max-w-sm rounded-2xl border border-[#E5CEB2]/25 bg-[#1C1714]/80 px-6 py-4 shadow-xl backdrop-blur-xl text-[#F6EDE0]"
                >
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#D99B4E]">
                    02 &middot; The Pour
                  </p>
                  <h3 className="mt-1 font-serif-display text-xl sm:text-2xl font-extrabold text-[#F6EDE0]">
                    Bamboo Carafe &amp; Ceramic Honey Pot
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#D6C5B2] leading-relaxed">
                    A bamboo-stoppered milk carafe and glazed amber honey pot with wooden dipper settle in soft morning light.
                  </p>
                </div>

                {/* Chapter 3 (50%): Fresh Fruits */}
                <div
                  ref={chapter3Ref}
                  style={{ opacity: 0, visibility: 'hidden' }}
                  className="pointer-events-none absolute right-4 sm:right-8 bottom-14 max-w-sm rounded-2xl border border-[#E5CEB2]/25 bg-[#1C1714]/80 px-6 py-4 shadow-xl backdrop-blur-xl text-[#F6EDE0]"
                >
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#E07A72]">
                    03 &middot; Fresh Harvest
                  </p>
                  <h3 className="mt-1 font-serif-display text-xl sm:text-2xl font-extrabold text-[#F6EDE0]">
                    Ripe Berries &amp; Banana Slices
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#D6C5B2] leading-relaxed">
                    Fresh strawberries, plump blueberries, and sliced bananas land softly on a handcrafted cedar fruit dish.
                  </p>
                </div>

                {/* Chapter 4 (68%): Roasted Nuts & Oats */}
                <div
                  ref={chapter4Ref}
                  style={{ opacity: 0, visibility: 'hidden' }}
                  className="pointer-events-none absolute left-4 sm:left-8 top-28 max-w-sm rounded-2xl border border-[#E5CEB2]/25 bg-[#1C1714]/80 px-6 py-4 shadow-xl backdrop-blur-xl text-[#F6EDE0]"
                >
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#D99B4E]">
                    04 &middot; Slow-Release Crunch
                  </p>
                  <h3 className="mt-1 font-serif-display text-xl sm:text-2xl font-extrabold text-[#F6EDE0]">
                    Black Raku Oats &amp; Roasted Nuts
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#D6C5B2] leading-relaxed">
                    A hand-thrown black Raku ceramic ramekin filled with rolled oats, almonds, and walnuts for steady fuel.
                  </p>
                </div>

                {/* Chapter 5 (85%+): Tasting Spoon & Build CTA */}
                <div
                  ref={chapter5Ref}
                  style={{ opacity: 0, visibility: 'hidden' }}
                  className="pointer-events-none absolute left-4 sm:left-8 bottom-14 max-w-md rounded-2xl border border-[#E5CEB2]/25 bg-[#1C1714]/80 px-6 py-5 shadow-xl backdrop-blur-xl text-[#F6EDE0]"
                >
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#D99B4E]">
                    05 &middot; Ready to Craft
                  </p>
                  <h3 className="mt-1 font-serif-display text-xl sm:text-2xl font-extrabold text-[#F6EDE0]">
                    Your Sumi-e Table Is Set.
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#D6C5B2] leading-relaxed">
                    Every ingredient waits at your command—step into the bowl builder to sculpt your exact macros.
                  </p>
                  <button
                    type="button"
                    onClick={() => scrollToTarget('#hero-stage', 0)}
                    className="pointer-events-auto mt-4 inline-flex items-center gap-2 rounded-full bg-[#C84B43] px-5 py-2.5 font-display text-xs sm:text-sm font-bold text-[#F6EDE0] shadow-lg shadow-[#C84B43]/25 hover:bg-[#D95C54] active:scale-95 transition cursor-pointer"
                  >
                    <span>Build Your Fuel Bowl</span>
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </div>

                {/* Subtle bottom story progress hairline */}
                <div className="pointer-events-none absolute bottom-3 inset-x-8 h-0.5 rounded-full bg-[#1F1A17]/15 overflow-hidden">
                  <div
                    ref={storyBarRef}
                    style={{ transform: 'scaleX(0)' }}
                    className="h-full w-full origin-left bg-gradient-to-r from-[#C84B43] via-[#D99B4E] to-[#1F1A17]"
                  />
                </div>
              </div>
            </section>

            {/* SECTION 1: HERO STAGE (100vh) */}
            <section
              id="hero-stage"
              ref={heroSectionRef}
              className="relative flex min-h-screen flex-col justify-between px-4 sm:px-8 pt-22 pb-8 mx-auto max-w-[1440px]"
            >
              <div ref={heroOverlayRef} className="flex-1 flex flex-col justify-between gap-6">
                {/* Top Row: Editorial Hero Title (Left) + Top-Right Protein-to-Calorie & Weight Card */}
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                  <div className="pointer-events-auto max-w-md">
                    <h1 className="mt-2 font-serif-display text-4xl sm:text-5xl lg:text-[54px] font-extrabold leading-[1.03] tracking-tight text-[#1F1A17] drop-shadow-[0_2px_14px_rgba(243,229,208,0.92)]">
                      Sculpt Your{' '}
                      <span className="italic font-bold text-[#C84B43]">Exact</span> Fuel Bowl.
                    </h1>
                    <p className="mt-3 text-sm sm:text-base font-medium text-[#3B302A] leading-relaxed drop-shadow-[0_1px_10px_rgba(243,229,208,0.95)]">
                      Every gram levitates above our studio glass bowl, then cascades into creamy milk on your command.
                    </p>
                  </div>

                  {/* Top-Right Telemetry Card: Protein-to-Calorie Ratio & Total Bowl Weight */}
                  <div
                    style={{
                      transform: `translate3d(${-parallax.x * 0.65}px, ${-parallax.y * 0.65}px, 0)`,
                      transition: 'transform 180ms ease-out',
                    }}
                    className="pointer-events-auto relative overflow-hidden self-start rounded-3xl border border-[#E5CEB2]/25 bg-[#1C1714]/80 p-4 shadow-xl backdrop-blur-xl text-[#F6EDE0] w-full sm:w-auto sm:min-w-[290px]"
                  >
                    <div className="jp-asanoha-pattern pointer-events-none absolute inset-0 opacity-[0.04]" />
                    <div className="relative flex items-center justify-between gap-4 pb-2.5 border-b border-[#E5CEB2]/20">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#D99B4E]">
                        Bowl Ratio &amp; Weight
                      </span>
                      <span className="font-serif-display text-base font-extrabold text-[#F6EDE0] tabular-nums">
                        ₹{totals.price}
                      </span>
                    </div>

                    <div className="relative mt-3 grid grid-cols-2 gap-2.5 tabular-nums">
                      <div className="rounded-2xl bg-[#D99B4E]/15 px-3 py-2 ring-1 ring-[#D99B4E]/35">
                        <div className="flex items-center gap-1 text-[#D99B4E] text-[10px] font-bold uppercase tracking-wide">
                          <Dumbbell className="h-3 w-3" />
                          P / 100 kcal
                        </div>
                        <p className="mt-0.5 font-serif-display text-lg font-extrabold text-[#F6EDE0] leading-tight">
                          {proteinPer100Kcal}g
                        </p>
                        <p className="text-[10px] text-[#D6C5B2]">{pPct}% protein energy</p>
                      </div>

                      <div className="rounded-2xl bg-[#E5CEB2]/10 px-3 py-2 ring-1 ring-[#E5CEB2]/20">
                        <div className="flex items-center gap-1 text-[#E5CEB2] text-[10px] font-bold uppercase tracking-wide">
                          <Scale className="h-3 w-3" />
                          Total Weight
                        </div>
                        <p className="mt-0.5 font-serif-display text-lg font-extrabold text-[#F6EDE0] leading-tight">
                          {totals.totalGrams}g
                        </p>
                        <p className="text-[10px] text-[#D6C5B2]">
                          {totals.totalLiquidsMl > 0 ? `+ ${totals.totalLiquidsMl}ml liquid` : 'solids weight'}
                        </p>
                      </div>
                    </div>

                    <div className="relative mt-2.5 flex items-center justify-between text-xs text-[#D6C5B2] tabular-nums pt-2 border-t border-[#E5CEB2]/20">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#E07A72]">
                        <Flame className="h-3.5 w-3.5" />
                        {totals.calories} kcal
                      </span>
                      <span className="text-[#D6C5B2]">{totals.protein}g Protein</span>
                    </div>
                  </div>
                </div>

                {/* Bottom Row: Left Macro Split + Quick Goal Presets Card & Right Start Crafting CTA */}
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                  {/* Left Side Frosted-Glass Callout Card */}
                  <div
                    style={{
                      transform: `translate3d(${parallax.x * 0.7}px, ${parallax.y * 0.7}px, 0)`,
                      transition: 'transform 180ms ease-out',
                    }}
                    className="pointer-events-auto relative overflow-hidden rounded-3xl border border-[#E5CEB2]/25 bg-[#1C1714]/80 p-4 sm:p-5 shadow-xl backdrop-blur-xl text-[#F6EDE0] max-w-md w-full"
                  >
                    <div className="jp-asanoha-pattern pointer-events-none absolute inset-0 opacity-[0.04]" />
                    <div className="relative flex items-center gap-4">
                      {/* Live Macro Split SVG Ring */}
                      <div className="relative h-16 w-16 shrink-0">
                        <svg viewBox="0 0 68 68" className="h-full w-full -rotate-90">
                          <circle
                            cx="34"
                            cy="34"
                            r={ringR}
                            fill="none"
                            stroke="rgba(229,206,178,0.14)"
                            strokeWidth="7"
                          />
                          {macroTotalKcal > 0 && (
                            <>
                              <circle
                                cx="34"
                                cy="34"
                                r={ringR}
                                fill="none"
                                stroke="#D99B4E"
                                strokeWidth="7"
                                strokeDasharray={`${pLen} ${ringC}`}
                                strokeDashoffset={0}
                              />
                              <circle
                                cx="34"
                                cy="34"
                                r={ringR}
                                fill="none"
                                stroke="#E5CEB2"
                                strokeWidth="7"
                                strokeDasharray={`${cLen} ${ringC}`}
                                strokeDashoffset={-pLen}
                              />
                              <circle
                                cx="34"
                                cy="34"
                                r={ringR}
                                fill="none"
                                stroke="#C84B43"
                                strokeWidth="7"
                                strokeDasharray={`${fLen} ${ringC}`}
                                strokeDashoffset={-(pLen + cLen)}
                              />
                            </>
                          )}
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                          <span className="font-serif-display text-xs font-extrabold text-[#F6EDE0] tabular-nums leading-none">
                            {totals.calories}
                          </span>
                          <span className="text-[8px] font-semibold uppercase text-[#D6C5B2]">
                            kcal
                          </span>
                        </div>
                      </div>

                      {/* Macro Progress Bars */}
                      <div className="flex-1 space-y-1.5 text-[11px] tabular-nums">
                        <div>
                          <div className="flex justify-between text-[#F6EDE0] mb-0.5">
                            <span className="font-semibold text-[#D99B4E]">Protein</span>
                            <span>{totals.protein}g ({pPct}%)</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[#E5CEB2]/15 overflow-hidden">
                            <div className="h-full bg-[#D99B4E] transition-all duration-300" style={{ width: `${pPct}%` }} />
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-[#F6EDE0] mb-0.5">
                            <span className="font-semibold text-[#E5CEB2]">Carbs</span>
                            <span>{totals.carbs}g ({cPct}%)</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[#E5CEB2]/15 overflow-hidden">
                            <div className="h-full bg-[#E5CEB2] transition-all duration-300" style={{ width: `${cPct}%` }} />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <div className="flex justify-between text-[#F6EDE0] mb-0.5">
                              <span className="font-semibold text-[#E07A72]">Fats</span>
                              <span>{totals.fats}g</span>
                            </div>
                            <div className="h-1.5 rounded-full bg-[#E5CEB2]/15 overflow-hidden">
                              <div className="h-full bg-[#C84B43] transition-all duration-300" style={{ width: `${fPct}%` }} />
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-[#F6EDE0] mb-0.5">
                              <span className="font-semibold text-[#D99B4E]">Fiber</span>
                              <span>{totals.fiber}g</span>
                            </div>
                            <div className="h-1.5 rounded-full bg-[#E5CEB2]/15 overflow-hidden">
                              <div className="h-full bg-[#D99B4E] transition-all duration-300" style={{ width: `${fiberPct}%` }} />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Quick Goal Presets */}
                    <div className="relative mt-4 pt-3 border-t border-[#E5CEB2]/20">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#D6C5B2] mb-2">
                        <Zap className="h-3 w-3 text-[#D99B4E]" />
                        Quick Goal Presets
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {GOAL_PRESETS.map((preset) => {
                          const isSelected = activePresetId === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => handleApplyPreset(preset)}
                              className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition cursor-pointer ${isSelected
                                ? 'bg-[#C84B43] text-[#F6EDE0] shadow-sm'
                                : 'bg-[#E5CEB2]/10 text-[#F6EDE0] ring-1 ring-[#E5CEB2]/20 hover:bg-[#E5CEB2]/18'
                                }`}
                            >
                              {preset.label}{' '}
                              <span className={isSelected ? 'text-[#F6EDE0]/90' : 'text-[#D99B4E]'}>
                                {preset.kcalBadge}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Clean Bottom-Right Start Crafting Scroll Trigger */}
                  <button
                    type="button"
                    onClick={() => scrollToTarget('#builder-section')}
                    className="pointer-events-auto inline-flex items-center gap-2.5 self-end rounded-full bg-[#C84B43] px-6 py-3.5 font-display text-sm font-bold text-[#F6EDE0] shadow-xl shadow-[#C84B43]/30 hover:bg-[#D95C54] active:scale-95 transition cursor-pointer"
                  >
                    <span>Start Crafting</span>
                    <ArrowDown className="h-4 w-4 animate-bounce" />
                  </button>
                </div>
              </div>
            </section>

            {/* SECTION 2: PINNED BOWL BUILDER */}
            <section
              id="builder-section"
              ref={builderSectionRef}
              className="mx-auto max-w-[1440px] px-4 sm:px-8 pt-[38vh] lg:pt-20 pb-14"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="hidden lg:block lg:col-span-5 xl:col-span-6" />
                <div className="pointer-events-auto lg:col-span-7 xl:col-span-6 space-y-5">
                  <figure className="relative overflow-hidden rounded-2xl border border-[#E5CEB2]/25 bg-[#1C1714]/80 px-6 py-4 shadow-xl backdrop-blur-xl text-[#F6EDE0]">
                    <div className="jp-asanoha-pattern pointer-events-none absolute inset-0 opacity-[0.04]" />
                    <blockquote className="relative border-l-2 border-[#C84B43] pl-4">
                      <p className="font-serif-display italic text-base sm:text-lg leading-relaxed text-[#F6EDE0]">
                        <span aria-hidden="true" className="mr-1 text-[#D99B4E] not-italic font-bold">
                          &ldquo;
                        </span>
                        No heavy stomachs, no energy crashes&mdash;just steady fuel from your first rep to your last.
                        <span aria-hidden="true" className="ml-0.5 text-[#D99B4E] not-italic font-bold">
                          &rdquo;
                        </span>
                      </p>
                    </blockquote>
                  </figure>
                  <IngredientPicker amounts={amounts} onStepChange={handleStepChange} />
                </div>
              </div>
            </section>

            {/* SECTION 3: MACRO BREAKDOWN & INGREDIENT STORY */}
            <section
              id="macros-section"
              ref={macrosSectionRef}
              className="mx-auto max-w-[1440px] px-4 sm:px-8 pb-24"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="hidden lg:block lg:col-span-5 xl:col-span-6" />

                <div className="pointer-events-auto lg:col-span-7 xl:col-span-6 space-y-4">
                  <div className="px-1">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-[#C84B43]">
                      Nutritional Story
                    </p>
                    <h2 className="font-serif-display text-2xl sm:text-3xl font-extrabold text-[#1F1A17] drop-shadow-[0_1px_10px_rgba(243,229,208,0.9)]">
                      Macro Breakdown &amp; Your Bowl Mix
                    </h2>
                  </div>

                  <NutritionHud
                    totals={totals}
                    activeItems={activeItems}
                    onStepChange={handleStepChange}
                    onRemove={handleRemove}
                    onClearAll={handleClearAll}
                    onProceedToOrder={handleProceedToOrder}
                    isDropping={dropPhase === 'dropping'}
                  />
                </div>
              </div>
            </section>
          </div>
        </>
      )}

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={handleCloseCheckout}
        totals={totals}
        activeItems={activeItems}
        onSubmitOrder={handleSubmitOrder}
      />
    </div>
  );
}

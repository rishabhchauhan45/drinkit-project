'use client';

import { useState, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from 'framer-motion';
import { useDispatch } from 'react-redux';
import {
  Search,
  Snowflake,
  Navigation,
  ShieldCheck,
  CheckCircle2,
  Zap,
  Bike,
  CreditCard,
  ArrowDown,
  Play,
  PackageCheck,
} from 'lucide-react';
import { openTrackingForOrder } from '@/store/slices/uiSlice';

interface PipelineStep {
  num: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  description: string;
  statusLabel: string;
  statusTone: 'emerald' | 'cyan' | 'amber';
  icon: any;
  metrics: Array<{ label: string; value: string }>;
  previewTitle: string;
  previewBadges: Array<{ text: string; tone: 'emerald' | 'cyan' | 'amber' }>;
  previewRows: Array<{ label: string; value: string; active?: boolean }>;
}

const PIPELINE_STEPS: PipelineStep[] = [
  {
    num: '01',
    title: 'Instant Browse',
    shortTitle: 'Instant Browse',
    subtitle: 'Sub-10ms Redis Catalog & Geo-Stock Lock',
    description:
      'Browse real-time dark-store inventory cached in Redis with live SKU availability, instant category filtering, and morphing cart controls.',
    statusLabel: '● Live',
    statusTone: 'emerald',
    icon: Search,
    metrics: [
      { label: 'Cache Latency', value: '8 ms (X-Cache: HIT)' },
      { label: 'Inventory Sync', value: 'MongoDB Atlas' },
    ],
    previewTitle: 'Storefront Edge Cache',
    previewBadges: [
      { text: '● Live', tone: 'emerald' },
      { text: 'Cold-chain ready', tone: 'cyan' },
    ],
    previewRows: [
      { label: 'Glenfiddich 12Y Single Malt', value: '4°C Stock: 18 units', active: true },
      { label: 'Schweppes Tonic Water (6-Pack)', value: 'Auto-paired • ₹299' },
      { label: 'Redis Reservation Lock', value: 'TTL 10:00 mins' },
    ],
  },
  {
    num: '02',
    title: 'Cold-Store Pick & Pack',
    shortTitle: 'Pick & Pack',
    subtitle: '4°C Climate Zone & Razorpay Settlement',
    description:
      'Once paid, our dark-store picker scans chilled bottles, verifies excise seals, and locks tamper-proof insulated bags in under 90 seconds.',
    statusLabel: 'Cold-chain ready',
    statusTone: 'cyan',
    icon: Snowflake,
    metrics: [
      { label: 'Pack SLA', value: '84 seconds avg' },
      { label: 'Chamber Temp', value: '4.2°C Chilled' },
    ],
    previewTitle: 'Dark Store Hub #BLR-04',
    previewBadges: [
      { text: 'Paid', tone: 'emerald' },
      { text: 'Cold-chain ready', tone: 'cyan' },
    ],
    previewRows: [
      { label: 'Razorpay Payment Capture', value: 'Paid • ₹2,890', active: true },
      { label: 'Thermal Gel Sleeve Applied', value: '4.2°C Verified' },
      { label: 'GST & Excise Invoice', value: 'PDF Generated' },
    ],
  },
  {
    num: '03',
    title: 'Real-Time Dispatch',
    shortTitle: 'Live Dispatch',
    subtitle: 'Socket.io GPS Stream & Dynamic Routing',
    description:
      'Our dispatch engine assigns the nearest EV rider and streams live GPS coordinates over WebSockets directly to your tracking radar.',
    statusLabel: 'Rider assigned',
    statusTone: 'amber',
    icon: Navigation,
    metrics: [
      { label: 'Telemetry Room', value: 'order:DRK-9021' },
      { label: 'Dispatch ETA', value: '7 mins remaining' },
    ],
    previewTitle: 'Fleet Telemetry Stream',
    previewBadges: [
      { text: '● Live', tone: 'emerald' },
      { text: 'Rider assigned', tone: 'amber' },
    ],
    previewRows: [
      { label: 'Partner Vikram Singh (EV)', value: '28.4631, 77.0298', active: true },
      { label: 'WebSocket Heartbeat', value: '42 ms • Connected' },
      { label: 'Corridor Speed', value: '34 km/h Express' },
    ],
  },
  {
    num: '04',
    title: 'Doorstep Chill Delivery',
    shortTitle: 'Doorstep Chill',
    subtitle: '21+ Aadhaar e-KYC Compliance & Handover',
    description:
      'Doorstep verification ensures legal 21+ compliance via Aadhaar e-KYC and OTP handshake while your beverages arrive frosty and ready to pour.',
    statusLabel: 'On the way',
    statusTone: 'emerald',
    icon: ShieldCheck,
    metrics: [
      { label: 'Total Doorstep Time', value: '11m 40s' },
      { label: 'Excise Audit', value: 'PostgreSQL Logged' },
    ],
    previewTitle: 'Doorstep Handover & KYC',
    previewBadges: [
      { text: 'On the way', tone: 'cyan' },
      { text: 'Paid', tone: 'emerald' },
    ],
    previewRows: [
      { label: 'Aadhaar 21+ Age Gate', value: 'Verified • Audit #894', active: true },
      { label: 'Delivery Temperature', value: '4.8°C Guaranteed' },
      { label: 'Digital Handshake', value: 'Ready at Gate' },
    ],
  },
];

const badgeToneClasses: Record<'emerald' | 'cyan' | 'amber', string> = {
  emerald: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
  cyan: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
  amber: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
};

export default function HowDrinkItMoves() {
  const dispatch = useDispatch();
  const [activeIndex, setActiveIndex] = useState(0);
  const [manualLockUntil, setManualLockUntil] = useState(0);
  const sectionRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start center', 'end center'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (Date.now() < manualLockUntil) return;
    if (latest <= 0.02 || latest >= 0.98) return;
    const idx = Math.min(3, Math.max(0, Math.floor(latest * 4)));
    setActiveIndex(idx);
  });

  const handleSelectStep = (idx: number) => {
    setManualLockUntil(Date.now() + 1800);
    setActiveIndex(idx);
  };

  const activeStep = PIPELINE_STEPS[activeIndex];
  const ActiveIcon = activeStep.icon;

  return (
    <section
      ref={sectionRef}
      className="py-14 lg:py-20 bg-white/80 dark:bg-[#0B101B]/80 backdrop-blur-sm border-b border-slate-200/70 dark:border-white/10 relative"
    >
      <div className="container mx-auto px-4 max-w-7xl">
        {/* Section Header + Counter */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.35 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10"
        >
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-3">
              <Zap className="h-3.5 w-3.5" />
              Engineered Cold-Chain Pipeline
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-foreground">
              How DrinkIt Moves
            </h2>
            <p className="text-sm text-muted-foreground mt-1.5 max-w-xl">
              From sub-10ms Redis inventory lock to 4°C dark-store dispatch and live Socket.io doorstep arrival.
            </p>
          </div>

          {/* Dynamic Counter (01 / 04 -> 04 / 04) & Scroll Cue */}
          <div className="flex items-center gap-4 self-start md:self-auto">
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#111827] px-4 py-2">
              <AnimatePresence mode="wait">
                <motion.span
                  key={activeStep.num}
                  initial={{ y: -8, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 8, opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="font-mono text-lg font-black text-emerald-500"
                >
                  {activeStep.num}
                </motion.span>
              </AnimatePresence>
              <span className="font-mono text-sm font-bold text-muted-foreground">/ 04</span>
            </div>

            <button
              onClick={() => handleSelectStep((activeIndex + 1) % PIPELINE_STEPS.length)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#111827] px-3.5 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground hover:border-emerald-500/40 transition-colors"
            >
              <span>Scroll to continue</span>
              <ArrowDown className="h-3.5 w-3.5 text-emerald-500 animate-bounce" />
            </button>
          </div>
        </motion.div>

        {/* Quick Index Tab Bar (01..04) with layoutId */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 mb-8">
          {PIPELINE_STEPS.map((step, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={step.num}
                onClick={() => handleSelectStep(idx)}
                className={`relative text-left rounded-2xl border p-3.5 transition-colors ${
                  isActive
                    ? 'border-emerald-500/40 text-foreground'
                    : 'border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#111827]/60 text-muted-foreground hover:text-foreground'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="pipelineActiveStepCard"
                    transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                    className="absolute inset-0 rounded-2xl bg-emerald-500/10 border border-emerald-500/40"
                  />
                )}
                <div className="relative z-10 flex items-center justify-between gap-2 mb-1">
                  <span
                    className={`font-mono text-xs font-black ${
                      isActive ? 'text-emerald-500' : 'text-muted-foreground'
                    }`}
                  >
                    {step.num}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                      badgeToneClasses[step.statusTone]
                    }`}
                  >
                    {step.statusLabel}
                  </span>
                </div>
                <p className="relative z-10 text-xs sm:text-sm font-extrabold truncate">
                  {step.title}
                </p>
              </button>
            );
          })}
        </div>

        {/* Main Stage Grid: Left Step Breakdown & Right Live UI Preview Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Structured Stage Cards */}
          <div className="lg:col-span-6 space-y-3">
            {PIPELINE_STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isActive = idx === activeIndex;
              return (
                <motion.div
                  key={step.num}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 0.3, delay: idx * 0.05 }}
                  onClick={() => handleSelectStep(idx)}
                  className={`cursor-pointer rounded-2xl border p-4 sm:p-5 transition-all ${
                    isActive
                      ? 'border-emerald-500/50 bg-slate-50 dark:bg-[#111827] shadow-soft-md'
                      : 'border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#090D16]/70 opacity-75 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                        isActive
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md shadow-emerald-500/20'
                          : 'bg-slate-100 dark:bg-[#111827] text-muted-foreground border-slate-200 dark:border-white/10'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                          STEP {step.num}
                        </span>
                        <span className="text-[11px] font-medium text-muted-foreground">
                          {step.subtitle}
                        </span>
                      </div>
                      <h3 className="text-base font-extrabold text-foreground mt-0.5">
                        {step.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Right: Sticky Live System UI Preview Card */}
          <div className="lg:col-span-6 lg:sticky lg:top-24">
            <div className="rounded-3xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#111827] p-6 sm:p-7 shadow-soft-lg overflow-hidden relative">
              <div className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-emerald-500/15 blur-3xl" />
              <div className="pointer-events-none absolute -left-14 -bottom-14 h-44 w-44 rounded-full bg-cyan-500/15 blur-3xl" />

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeStep.num}
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -12, scale: 0.98 }}
                  transition={{ duration: 0.24 }}
                  className="relative z-10 space-y-5"
                >
                  {/* Preview Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/10">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 font-black">
                        <ActiveIcon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                          STAGE {activeStep.num} / 04
                        </p>
                        <h4 className="text-base font-extrabold text-foreground">
                          {activeStep.previewTitle}
                        </h4>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {activeStep.previewBadges.map((b) => (
                        <span
                          key={b.text}
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                            badgeToneClasses[b.tone]
                          }`}
                        >
                          {b.text}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Step Progress Bar */}
                  <div>
                    <div className="flex justify-between text-[11px] font-semibold text-muted-foreground mb-1.5">
                      <span>Pipeline Completion</span>
                      <span className="font-mono text-emerald-500 font-bold">
                        {(activeIndex + 1) * 25}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${(activeIndex + 1) * 25}%` }}
                        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400"
                      />
                    </div>
                  </div>

                  {/* Live State Rows */}
                  <div className="space-y-2.5">
                    {activeStep.previewRows.map((row) => (
                      <div
                        key={row.label}
                        className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-xs ${
                          row.active
                            ? 'border-emerald-500/35 bg-white dark:bg-[#090D16] shadow-sm'
                            : 'border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-[#090D16]/60'
                        }`}
                      >
                        <span className="flex items-center gap-2 font-semibold text-foreground">
                          <CheckCircle2
                            className={`h-4 w-4 shrink-0 ${
                              row.active ? 'text-emerald-500' : 'text-cyan-500'
                            }`}
                          />
                          {row.label}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                          {row.value}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Telemetry Metrics Footer */}
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    {activeStep.metrics.map((m) => (
                      <div
                        key={m.label}
                        className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#090D16] p-3"
                      >
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          {m.label}
                        </p>
                        <p className="text-xs sm:text-sm font-extrabold text-foreground mt-0.5 font-mono">
                          {m.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Quick Interactive Action */}
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground font-medium">
                      <PackageCheck className="h-3.5 w-3.5 text-emerald-500" />
                      <span>Real-time WebSocket & Redis backed</span>
                    </div>

                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => dispatch(openTrackingForOrder('DEMO-894210'))}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-md shadow-emerald-500/20 transition-all"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Simulate Live Delivery
                    </motion.button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  BedDouble,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Copy,
  Eye,
  Heart,
  Lock,
  Orbit,
  RotateCcw,
  Sparkles,
  Terminal,
  Timer,
  Trophy,
  Wind,
} from 'lucide-react'
import { ThemeToggle } from '@/components/ThemeToggle'
import { cn } from '@/lib/utils'
import {
  BIRTH_DATE,
  computeAgeTelemetry,
  formatDurationHuman,
  type AgeTelemetry,
  type MilestoneItem,
  type TimezoneOption,
} from '@/lib/age-chrono'

const STORAGE_BIRTH_TIME_KEY = 'chrono_birth_time_v1'
const STORAGE_TZ_KEY = 'chrono_tz_v1'

type MilestoneFilter = 'all' | 'upcoming' | 'achieved'

function pad2(n: number): string {
  return String(Math.floor(n)).padStart(2, '0')
}

function pad3(n: number): string {
  return String(Math.floor(n)).padStart(3, '0')
}

function formatDateTime(ms: number, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(ms))
  } catch {
    return new Date(ms).toISOString()
  }
}

function formatDateOnly(ms: number, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(ms))
  } catch {
    return new Date(ms).toDateString()
  }
}

function SectionHeading({
  eyebrow,
  title,
  icon,
  right,
}: {
  eyebrow: string
  title: string
  icon: React.ReactNode
  right?: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-3">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-[0.25em] text-accent">
          {icon}
          <span>{eyebrow}</span>
        </div>
        <h2 className="text-xl md:text-2xl font-black tracking-tight text-foreground">
          {title}
        </h2>
      </div>
      {right}
    </div>
  )
}

function MetricCard({
  label,
  value,
  sub,
  highlight = false,
}: {
  label: string
  value: string
  sub?: string
  highlight?: boolean
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border p-4 md:p-5 transition-colors bg-card/80 backdrop-blur-sm',
        highlight ? 'border-accent/40 bg-accent/5' : 'border-border hover:border-accent/30'
      )}
    >
      <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="mt-1.5 text-xl md:text-2xl font-mono font-black tracking-tight text-foreground tabular-nums break-all">
        {value}
      </div>
      {sub && (
        <div className="mt-1 text-xs font-mono text-muted-foreground/80 tabular-nums">
          {sub}
        </div>
      )}
    </div>
  )
}

export default function PrivateAgeTelemetryPage() {
  const [mounted, setMounted] = useState(false)
  const [nowMs, setNowMs] = useState<number>(() => Date.now())
  const [birthTime, setBirthTime] = useState<string>('00:00:00')
  const [tzMode, setTzMode] = useState<TimezoneOption>('Africa/Nairobi')
  const [milestoneFilter, setMilestoneFilter] = useState<MilestoneFilter>('all')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    try {
      const savedTime = window.localStorage.getItem(STORAGE_BIRTH_TIME_KEY)
      const savedTz = window.localStorage.getItem(STORAGE_TZ_KEY) as TimezoneOption | null
      if (savedTime && /^\d{2}:\d{2}(:\d{2})?$/.test(savedTime)) {
        setBirthTime(savedTime.length === 5 ? `${savedTime}:00` : savedTime)
      }
      if (savedTz === 'Africa/Nairobi' || savedTz === 'local' || savedTz === 'UTC') {
        setTzMode(savedTz)
      }
    } catch {
      // ignore storage errors
    }
    setNowMs(Date.now())
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return
    let rafId = 0
    let lastUpdate = 0

    const tick = (ts: number) => {
      // ~20fps gives crisp live millisecond & decimal motion without burning battery
      if (ts - lastUpdate >= 47) {
        setNowMs(Date.now())
        lastUpdate = ts
      }
      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [mounted])

  const handleBirthTimeChange = (value: string) => {
    const normalized = value.length === 5 ? `${value}:00` : value || '00:00:00'
    setBirthTime(normalized)
    try {
      window.localStorage.setItem(STORAGE_BIRTH_TIME_KEY, normalized)
    } catch {
      // ignore
    }
  }

  const handleTzChange = (mode: TimezoneOption) => {
    setTzMode(mode)
    try {
      window.localStorage.setItem(STORAGE_TZ_KEY, mode)
    } catch {
      // ignore
    }
  }

  const resetSettings = () => {
    handleBirthTimeChange('00:00:00')
    handleTzChange('Africa/Nairobi')
  }

  const telemetry: AgeTelemetry | null = useMemo(() => {
    if (!mounted) return null
    return computeAgeTelemetry(nowMs, birthTime, tzMode)
  }, [mounted, nowMs, birthTime, tzMode])

  const copySummary = async () => {
    if (!telemetry) return
    const text = [
      `DOB: ${BIRTH_DATE.year}-${pad2(BIRTH_DATE.month)}-${pad2(BIRTH_DATE.day)} ${birthTime} (${telemetry.resolvedTimeZone})`,
      `Exact Age: ${telemetry.exact.years}y ${telemetry.exact.months}m ${telemetry.exact.days}d ${pad2(telemetry.exact.hours)}:${pad2(telemetry.exact.minutes)}:${pad2(telemetry.exact.seconds)}`,
      `Decimal Age: ${telemetry.decimalAge.toFixed(9)} yrs`,
      `Total Days: ${telemetry.totals.days.toFixed(4)}`,
      `Total Seconds: ${Math.floor(telemetry.totals.seconds).toLocaleString('en-US')}`,
      `ISO-8601: ${telemetry.isoDuration}`,
    ].join('\n')

    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // ignore clipboard permission errors
    }
  }

  if (!mounted || !telemetry) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-6">
        <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.25em] text-muted-foreground">
          <Clock className="h-4 w-4 text-accent animate-spin" />
          <span>Initializing client chronometer...</span>
        </div>
      </div>
    )
  }

  const { exact, totals, planetary, lunar, cosmic, physiology, milestones } = telemetry
  const upcomingMilestones = milestones.filter((m) => !m.achieved)
  const achievedMilestones = milestones.filter((m) => m.achieved)
  const nextThreeMilestones = upcomingMilestones.slice(0, 3)
  const recentThreeMilestones = achievedMilestones.slice(-3).reverse()

  const filteredMilestones: MilestoneItem[] =
    milestoneFilter === 'upcoming'
      ? upcomingMilestones
      : milestoneFilter === 'achieved'
        ? [...achievedMilestones].reverse()
        : milestones

  const totalSecInt = Math.floor(totals.seconds)
  const remainderDaysInWeek = Math.floor(totals.days % 7)
  const lifeGridTotalYears = 90
  const livedPctOf90 = Math.min(100, (telemetry.decimalAge / lifeGridTotalYears) * 100)

  return (
    <div className="min-h-screen bg-background text-foreground pb-24">
      {/* Top Private Telemetry Control Bar */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent/10 border border-accent/25 text-accent text-[10px] font-mono font-bold uppercase tracking-widest">
              <Lock className="h-3 w-3" />
              Private // Noindex
            </span>
            <span className="hidden sm:inline text-xs font-mono text-muted-foreground">
              Client-Side Chronometer • {telemetry.resolvedTimeZone}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Birth time fine-tuner */}
            <label className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-[11px] font-mono">
              <span className="text-muted-foreground">Time:</span>
              <input
                type="time"
                step="1"
                value={birthTime}
                onChange={(e) => handleBirthTimeChange(e.target.value)}
                aria-label="Birth time"
                className="bg-transparent text-foreground font-bold focus:outline-none tabular-nums"
              />
            </label>

            {/* Timezone switcher */}
            <select
              value={tzMode}
              onChange={(e) => handleTzChange(e.target.value as TimezoneOption)}
              aria-label="Timezone reference"
              className="rounded-full border border-border bg-card px-3 py-1 text-[11px] font-mono font-bold text-foreground focus:outline-none cursor-pointer"
            >
              <option value="Africa/Nairobi">EAT (Nairobi)</option>
              <option value="local">Local TZ</option>
              <option value="UTC">UTC</option>
            </select>

            {(birthTime !== '00:00:00' || tzMode !== 'Africa/Nairobi') && (
              <button
                onClick={resetSettings}
                title="Reset to 00:00:00 EAT"
                className="inline-flex items-center justify-center h-8 w-8 rounded-full border border-border bg-card hover:border-accent/40 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}

            <button
              onClick={copySummary}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[11px] font-mono font-bold uppercase tracking-wider hover:border-accent/50 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-accent" />
                  <span className="hidden sm:inline">Copy Snapshot</span>
                </>
              )}
            </button>

            <div className="rounded-full border border-border bg-card">
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 md:pt-12 space-y-14">
        {/* 1. HERO LIVE CHRONOMETER */}
        <section className="relative overflow-hidden rounded-3xl border border-border bg-card/90 p-6 sm:p-8 md:p-10 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="space-y-1">
              <div className="text-[11px] font-mono font-bold uppercase tracking-[0.22em] text-accent">
                Origin: Saturday, February 28, 2004 • Day 59 of 366 (Leap Day Eve)
              </div>
              <p className="text-xs font-mono text-muted-foreground">
                Live clock: {formatDateTime(telemetry.nowMs, telemetry.resolvedTimeZone)}:
                {pad2(telemetry.nowParts.second)}.{pad3(telemetry.nowParts.millisecond)}
              </p>
            </div>
            <div className="rounded-2xl border border-accent/30 bg-accent/10 px-4 py-2 text-right">
              <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-accent">
                Exact Decimal Age
              </div>
              <div className="text-lg md:text-xl font-mono font-black text-foreground tabular-nums">
                {telemetry.decimalAge.toFixed(9)}{' '}
                <span className="text-xs font-bold text-muted-foreground">yrs</span>
              </div>
            </div>
          </div>

          {/* Primary Calendar Age Breakdown */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 md:gap-4">
            {[
              { label: 'Years', value: String(exact.years), accent: true },
              { label: 'Months', value: pad2(exact.months) },
              { label: 'Days', value: pad2(exact.days) },
              { label: 'Hours', value: pad2(exact.hours) },
              { label: 'Minutes', value: pad2(exact.minutes) },
              {
                label: 'Seconds',
                value: `${pad2(exact.seconds)}.${pad3(exact.milliseconds)}`,
              },
            ].map((unit) => (
              <div
                key={unit.label}
                className={cn(
                  'rounded-2xl border p-4 text-center',
                  unit.accent
                    ? 'border-accent/40 bg-accent/10'
                    : 'border-border bg-background/60'
                )}
              >
                <div
                  className={cn(
                    'font-mono font-black tracking-tight tabular-nums leading-none',
                    unit.label === 'Seconds'
                      ? 'text-2xl sm:text-3xl md:text-4xl'
                      : 'text-3xl sm:text-4xl md:text-5xl',
                    unit.accent ? 'text-accent' : 'text-foreground'
                  )}
                >
                  {unit.value}
                </div>
                <div className="mt-2 text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-muted-foreground">
                  {unit.label}
                </div>
              </div>
            ))}
          </div>

          {/* Year Progress & Birthday Countdown */}
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="font-bold uppercase tracking-wider text-muted-foreground">
                  Age {exact.years} → Age {telemetry.nextBirthdayAge} Progress
                </span>
                <span className="font-black text-accent tabular-nums">
                  {telemetry.yearProgressPct.toFixed(6)}%
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-secondary overflow-hidden border border-border">
                <div
                  className="h-full bg-accent transition-all duration-150 rounded-full"
                  style={{ width: `${Math.min(100, Math.max(0, telemetry.yearProgressPct))}%` }}
                />
              </div>
              <div className="flex flex-wrap justify-between gap-2 text-[11px] font-mono text-muted-foreground tabular-nums">
                <span>
                  {telemetry.sinceLastBirthdayDays.toFixed(2)} days since last birthday
                </span>
                <span>
                  {(100 - telemetry.yearProgressPct).toFixed(4)}% remaining
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-border bg-background/60 p-3.5">
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                  Next Birthday (Age {telemetry.nextBirthdayAge})
                </div>
                <div className="mt-1 text-base md:text-lg font-mono font-black text-foreground tabular-nums">
                  {telemetry.untilNextBirthday.days}d {pad2(telemetry.untilNextBirthday.hours)}h{' '}
                  {pad2(telemetry.untilNextBirthday.minutes)}m {pad2(telemetry.untilNextBirthday.seconds)}s
                </div>
                <div className="mt-0.5 text-[11px] font-mono text-accent">
                  {telemetry.nextBirthdayWeekday}, Feb 28
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-background/60 p-3.5">
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                  Next Half-Birthday
                </div>
                <div className="mt-1 text-base md:text-lg font-mono font-black text-foreground tabular-nums">
                  {telemetry.halfBirthday.daysUntil.toFixed(1)} days
                </div>
                <div className="mt-0.5 text-[11px] font-mono text-muted-foreground">
                  {formatDateOnly(telemetry.halfBirthday.nextDateMs, telemetry.resolvedTimeZone)}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. CUMULATIVE TOTALS */}
        <section className="space-y-6">
          <SectionHeading
            eyebrow="Cumulative Telemetry"
            title="Every Unit Lived So Far"
            icon={<Timer className="h-3.5 w-3.5" />}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <MetricCard
              label="Total Seconds"
              value={totalSecInt.toLocaleString('en-US')}
              sub={`${((totalSecInt / 1_000_000_000) * 100).toFixed(3)}% to 1 Gigasecond`}
              highlight
            />
            <MetricCard
              label="Total Milliseconds"
              value={Math.floor(totals.milliseconds).toLocaleString('en-US')}
              sub="1,000 ticks per second"
            />
            <MetricCard
              label="Total Minutes"
              value={Math.floor(totals.minutes).toLocaleString('en-US')}
              sub={`${totals.minutes.toFixed(2)} exact`}
            />
            <MetricCard
              label="Total Hours"
              value={Math.floor(totals.hours).toLocaleString('en-US')}
              sub={`${totals.hours.toFixed(3)} exact`}
            />
            <MetricCard
              label="Total Days"
              value={totals.days.toLocaleString('en-US', {
                minimumFractionDigits: 4,
                maximumFractionDigits: 4,
              })}
              sub={`${totals.siderealDays.toFixed(2)} sidereal rotations`}
            />
            <MetricCard
              label="Total Weeks"
              value={`${Math.floor(totals.weeks).toLocaleString('en-US')} wks`}
              sub={`+${remainderDaysInWeek} day${remainderDaysInWeek === 1 ? '' : 's'} (${totals.weeks.toFixed(3)} exact)`}
            />
            <MetricCard
              label="Total Calendar Months"
              value={`${totals.exactMonths.toLocaleString('en-US')} mos + ${exact.days}d`}
              sub={`${totals.approxMonths.toFixed(3)} mean solar months`}
            />
            <MetricCard
              label="Leap Days (Feb 29) Lived"
              value={String(telemetry.leapYearsLived.length)}
              sub={telemetry.leapYearsLived.join(', ') || 'None yet'}
            />
            <MetricCard
              label="Age in Decade Fractions"
              value={`${(telemetry.decimalAge / 10).toFixed(6)} decades`}
              sub={`${(telemetry.decimalAge).toFixed(2)}% of a century`}
            />
          </div>
        </section>

        {/* 3. MILESTONE RADAR */}
        <section className="space-y-6">
          <SectionHeading
            eyebrow="Milestone Radar"
            title="Key Time Landmarks"
            icon={<Trophy className="h-3.5 w-3.5" />}
            right={
              <div className="inline-flex rounded-full border border-border bg-card p-1 text-[11px] font-mono font-bold">
                {(['all', 'upcoming', 'achieved'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setMilestoneFilter(tab)}
                    className={cn(
                      'px-3 py-1 rounded-full uppercase tracking-wider transition-colors cursor-pointer',
                      milestoneFilter === tab
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            }
          />

          {/* Highlighted Next Up & Recently Passed */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-accent/30 bg-accent/5 p-5 space-y-3">
              <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-accent">
                Next Up (Soonest Upcoming)
              </div>
              <div className="space-y-2.5">
                {nextThreeMilestones.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-background/70 px-3.5 py-2.5"
                  >
                    <div>
                      <div className="text-sm font-mono font-bold text-foreground">
                        {m.label}
                      </div>
                      <div className="text-[11px] font-mono text-muted-foreground">
                        {formatDateOnly(m.targetDateMs, telemetry.resolvedTimeZone)}
                      </div>
                    </div>
                    <span className="text-xs font-mono font-black text-accent tabular-nums">
                      in {formatDurationHuman(m.deltaMs)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card/80 p-5 space-y-3">
              <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-muted-foreground">
                Recently Passed
              </div>
              <div className="space-y-2.5">
                {recentThreeMilestones.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-background/60 px-3.5 py-2.5"
                  >
                    <div>
                      <div className="text-sm font-mono font-bold text-foreground flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                        <span>{m.label}</span>
                      </div>
                      <div className="text-[11px] font-mono text-muted-foreground">
                        {formatDateOnly(m.targetDateMs, telemetry.resolvedTimeZone)}
                      </div>
                    </div>
                    <span className="text-xs font-mono text-muted-foreground tabular-nums">
                      {formatDurationHuman(m.deltaMs)} ago
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Full Milestone List */}
          <div className="rounded-2xl border border-border bg-card/80 overflow-hidden">
            <div className="max-h-96 overflow-y-auto divide-y divide-border">
              {filteredMilestones.map((m) => (
                <div
                  key={m.id}
                  className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs font-mono hover:bg-secondary/40 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        'inline-block h-2 w-2 rounded-full',
                        m.achieved ? 'bg-emerald-500' : 'bg-accent animate-pulse'
                      )}
                    />
                    <span className="font-bold text-foreground">{m.label}</span>
                    <span className="px-2 py-0.5 rounded-full bg-secondary text-[10px] uppercase tracking-wider text-muted-foreground">
                      {m.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 tabular-nums">
                    <span className="text-muted-foreground">
                      {formatDateTime(m.targetDateMs, telemetry.resolvedTimeZone)}
                    </span>
                    <span
                      className={cn(
                        'font-bold min-w-[95px] text-right',
                        m.achieved ? 'text-emerald-600 dark:text-emerald-400' : 'text-accent'
                      )}
                    >
                      {m.achieved
                        ? `${formatDurationHuman(m.deltaMs)} ago`
                        : `in ${formatDurationHuman(m.deltaMs)}`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. PLANETARY & COSMIC TELEMETRY */}
        <section className="space-y-6">
          <SectionHeading
            eyebrow="Astronomical & Cosmic"
            title="Solar System Age & Space-Time Motion"
            icon={<Orbit className="h-3.5 w-3.5" />}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              label="Solar Orbit Traveled"
              value={`${(cosmic.sunOrbitKm / 1_000_000_000).toFixed(4)}B km`}
              sub={`${Math.round(cosmic.sunOrbitKm).toLocaleString('en-US')} km around the Sun`}
            />
            <MetricCard
              label="Synodic Lunar Cycles"
              value={lunar.cyclesLived.toFixed(4)}
              sub={`Current phase: ${lunar.phaseName}`}
            />
            <MetricCard
              label="Next Full Moon"
              value={`${lunar.daysUntilFullMoon.toFixed(1)} days`}
              sub={`Cycle ${(lunar.phaseFraction * 100).toFixed(1)}% complete`}
            />
            <MetricCard
              label="Birth Photon Sphere"
              value={`${cosmic.lightYearsTraveledFromBirthSignal.toFixed(4)} ly`}
              sub={`${(cosmic.lightKmFromBirthSignal / 1_000_000_000_000).toFixed(2)} trillion km`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {planetary.map((p) => (
              <div
                key={p.name}
                className="rounded-2xl border border-border bg-card/80 p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <div className={cn('text-xs font-mono font-black uppercase tracking-wider', p.accentColor)}>
                    {p.name}
                  </div>
                  <div className="mt-1 text-2xl font-mono font-black text-foreground tabular-nums">
                    {p.age.toFixed(5)} <span className="text-xs text-muted-foreground">yrs</span>
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-muted-foreground">
                    1 yr = {p.orbitalDays.toLocaleString('en-US')} Earth days
                  </div>
                </div>
                <div className="text-right font-mono">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Next B-Day
                  </div>
                  <div className="text-xs font-bold text-foreground tabular-nums mt-0.5">
                    in {p.daysUntilNextBirthday.toFixed(1)}d
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">
                    {formatDateOnly(p.nextBirthdayDate.getTime(), telemetry.resolvedTimeZone)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 5. PHYSIOLOGICAL ESTIMATES & 90-YEAR LIFE GRID */}
        <section className="space-y-6">
          <SectionHeading
            eyebrow="Biological & Perspective"
            title="Physiological Estimates & 90-Year Matrix"
            icon={<Activity className="h-3.5 w-3.5" />}
            right={
              <span className="text-[11px] font-mono text-muted-foreground">
                Statistical human baseline averages
              </span>
            }
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-border bg-card/80 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-rose-500">
                <Heart className="h-3.5 w-3.5" />
                <span>Heartbeats (~72 bpm)</span>
              </div>
              <div className="text-2xl font-mono font-black tabular-nums">
                {Math.floor(physiology.heartbeats).toLocaleString('en-US')}
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card/80 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-sky-500">
                <Wind className="h-3.5 w-3.5" />
                <span>Breaths (~16 / min)</span>
              </div>
              <div className="text-2xl font-mono font-black tabular-nums">
                {Math.floor(physiology.breaths).toLocaleString('en-US')}
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card/80 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-amber-500">
                <Eye className="h-3.5 w-3.5" />
                <span>Blinks (~15 / min awake)</span>
              </div>
              <div className="text-2xl font-mono font-black tabular-nums">
                {Math.floor(physiology.blinks).toLocaleString('en-US')}
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card/80 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-indigo-400">
                <BedDouble className="h-3.5 w-3.5" />
                <span>Sleep (~8h / day)</span>
              </div>
              <div className="text-2xl font-mono font-black tabular-nums">
                {Math.floor(physiology.sleepHours).toLocaleString('en-US')}{' '}
                <span className="text-xs font-bold text-muted-foreground">hrs</span>
              </div>
              <div className="text-[11px] font-mono text-muted-foreground">
                ≈ {physiology.sleepYears.toFixed(2)} years asleep
              </div>
            </div>
          </div>

          {/* 90-Year Visual Perspective Grid */}
          <div className="rounded-2xl border border-border bg-card/80 p-5 md:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">
                90-Year Life Grid (1 cell = 1 year)
              </div>
              <div className="text-xs font-mono text-muted-foreground tabular-nums">
                <span className="text-accent font-bold">{livedPctOf90.toFixed(2)}%</span> of 90 years lived
              </div>
            </div>
            <div className="grid grid-cols-10 sm:grid-cols-15 md:grid-cols-18 gap-1.5">
              {Array.from({ length: lifeGridTotalYears }, (_, yearIdx) => {
                const isLived = yearIdx < exact.years
                const isCurrent = yearIdx === exact.years
                return (
                  <div
                    key={yearIdx}
                    title={`Age ${yearIdx} (${BIRTH_DATE.year + yearIdx})`}
                    className={cn(
                      'h-5 rounded-md border text-[9px] font-mono flex items-center justify-center tabular-nums transition-colors',
                      isLived && 'bg-accent/85 border-accent text-accent-foreground font-bold',
                      isCurrent &&
                        'bg-accent/25 border-accent text-foreground font-black ring-2 ring-accent/40',
                      !isLived &&
                        !isCurrent &&
                        'bg-secondary/50 border-border text-muted-foreground/60'
                    )}
                  >
                    {yearIdx}
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* 6. CALENDAR, ZODIAC & DEVELOPER TELEMETRY */}
        <section className="space-y-6">
          <SectionHeading
            eyebrow="Identity & Encoding"
            title="Birth Almanac, Cultural & Dev Representations"
            icon={<Terminal className="h-3.5 w-3.5" />}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Cultural & Almanac */}
            <div className="lg:col-span-6 rounded-2xl border border-border bg-card/80 p-5 space-y-4">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-accent">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Birth Profile (Feb 28, 2004)</span>
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs font-mono">
                {[
                  ['Day of Week', 'Saturday'],
                  ['Day of Year', '59 / 366 (16.12% of 2004)'],
                  ['ISO Week', '2004-W09'],
                  ['Leap Context', 'Born 1 day before Leap Day'],
                  ['Generation', 'Gen Z (1997–2012)'],
                  ['Western Zodiac', 'Pisces (Feb 19 – Mar 20)'],
                  ['Chinese Zodiac', 'Wood Monkey (甲申)'],
                  ['Birthstone / Flower', 'Amethyst / Violet'],
                ].map(([k, v]) => (
                  <div key={k} className="border-b border-border/60 pb-2">
                    <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      {k}
                    </dt>
                    <dd className="mt-0.5 font-bold text-foreground">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Developer Representations */}
            <div className="lg:col-span-6 rounded-2xl border border-border bg-card/80 p-5 space-y-4">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-accent">
                <Compass className="h-3.5 w-3.5" />
                <span>Developer Encodings</span>
              </div>
              <div className="space-y-3 text-xs font-mono">
                {[
                  ['Unix Birth Epoch', `${Math.floor(telemetry.birthMs / 1000)} s`],
                  ['ISO-8601 Duration', telemetry.isoDuration],
                  ['Julian Day (Birth)', telemetry.julianDayAtBirth.toFixed(5)],
                  ['Age Seconds (Hex)', `0x${totalSecInt.toString(16).toUpperCase()}`],
                  ['Age Seconds (Binary)', `0b${totalSecInt.toString(2)}`],
                ].map(([label, val]) => (
                  <div
                    key={label}
                    className="rounded-xl border border-border/70 bg-background/60 px-3.5 py-2.5"
                  >
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      {label}
                    </div>
                    <div className="mt-0.5 font-bold text-foreground tabular-nums break-all">
                      {val}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Birthday Day-of-Week Almanac */}
          <div className="rounded-2xl border border-border bg-card/80 p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-muted-foreground">
              <Calendar className="h-3.5 w-3.5 text-accent" />
              <span>Feb 28 Day-of-Week Almanac (Ages 0 – 35)</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
              {telemetry.birthdayTable.map((row) => (
                <div
                  key={row.year}
                  className={cn(
                    'rounded-xl border px-3 py-2 text-xs font-mono',
                    row.status === 'current'
                      ? 'border-accent bg-accent/10 text-foreground'
                      : row.status === 'past'
                        ? 'border-border bg-background/40 text-muted-foreground'
                        : 'border-border bg-card text-foreground'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-black tabular-nums">
                      {row.year}
                    </span>
                    <span className="text-[10px] text-accent font-bold">
                      Age {row.age}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between text-[11px]">
                    <span>{row.weekday.slice(0, 3)}</span>
                    {row.isLeapYear && (
                      <span className="px-1.5 rounded bg-accent/15 text-accent text-[9px] font-bold">
                        LEAP
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

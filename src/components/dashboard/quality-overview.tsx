'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import {
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  MessageSquare,
  ThumbsUp,
  ThumbsDown,
  Pencil,
  ShieldCheck,
  TrendingDown,
  RotateCcw,
  Copy,
  ArrowDownRight,
  RefreshCcw,
} from 'lucide-react'

interface DashboardData {
  current: {
    knowledgeCoverage: number
    expertValidationRate: number
    hallucinationRate: number
    feedbackConversionRate: number
  }
  feedbackBreakdown: {
    thumbsUp: number
    thumbsDown: number
    expertEdits: number
    corrections: number
  }
  implicitSignals: {
    reQuestion: number
    copyThenLeave: number
    sameQuestionRepeat: number
    rebuttalQuestion: number
  }
  ontologyStats: {
    totalNodes: number
    verifiedNodes: number
  }
}

/* ── Animated Ring Gauge ─────────────────────────── */
function RingGauge({
  value,
  size = 100,
  strokeWidth = 8,
  color,
  label,
  sublabel,
}: {
  value: number
  size?: number
  strokeWidth?: number
  color: string
  label: string
  sublabel?: string
}) {
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - value * circumference

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-white/6"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-1000 ease-out"
            style={{ filter: `drop-shadow(0 0 6px ${color}66)` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold" style={{ color }}>
            {Math.round(value * 100)}
          </span>
          <span className="text-[9px] text-muted-foreground">%</span>
        </div>
      </div>
      <div className="text-center">
        <p className="text-xs font-medium text-foreground/80">{label}</p>
        {sublabel && (
          <p className="text-[10px] text-muted-foreground">{sublabel}</p>
        )}
      </div>
    </div>
  )
}

/* ── Mini Horizontal Bar ─────────────────────────── */
function HBar({
  label,
  value,
  max,
  color,
  icon,
}: {
  label: string
  value: number
  max: number
  color: string
  icon: React.ReactNode
}) {
  const pct = max > 0 ? (value / max) * 100 : 0

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className="flex size-6 items-center justify-center rounded-md"
            style={{ backgroundColor: `${color}15` }}
          >
            {icon}
          </div>
          <span className="text-xs text-foreground/70">{label}</span>
        </div>
        <span className="text-sm font-bold tabular-nums">{value}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/6">
        <div
          className="h-full rounded-full transition-all duration-1000 ease-out"
          style={{
            width: `${pct}%`,
            backgroundColor: color,
            boxShadow: `0 0 8px ${color}44`,
          }}
        />
      </div>
    </div>
  )
}

/* ── Signal Row with progress ────────────────────── */
function SignalRow({
  label,
  value,
  total,
  icon,
  color,
}: {
  label: string
  value: number
  total: number
  icon: React.ReactNode
  color: string
}) {
  const pct = total > 0 ? (value / total) * 100 : 0

  return (
    <div className="flex items-center gap-3">
      <div
        className="flex size-8 shrink-0 items-center justify-center rounded-lg"
        style={{ backgroundColor: `${color}12` }}
      >
        {icon}
      </div>
      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-xs text-foreground/70">{label}</span>
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold tabular-nums">{value}</span>
            <span className="text-[10px] text-muted-foreground/50">
              ({pct.toFixed(0)}%)
            </span>
          </div>
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full bg-white/6">
          <div
            className="h-full rounded-full transition-all duration-1000 ease-out"
            style={{ width: `${pct}%`, backgroundColor: color }}
          />
        </div>
      </div>
    </div>
  )
}

/* ── KPI Stat Card ───────────────────────────────── */
function StatCard({
  title,
  value,
  description,
  icon,
  color,
  trend,
  delay = 0,
}: {
  title: string
  value: string
  description: string
  icon: React.ReactNode
  color: string
  trend?: 'good' | 'bad' | 'neutral'
  delay?: number
}) {
  return (
    <div
      className="group relative overflow-hidden rounded-xl border border-white/6 bg-white/3 p-4 transition-all duration-300 hover:border-white/12 hover:bg-white/5 animate-fade-in-up"
      style={{ animationDelay: `${delay}ms` }}
    >
      {/* Glow accent */}
      <div
        className="absolute -right-6 -top-6 size-24 rounded-full opacity-10 blur-2xl transition-opacity group-hover:opacity-20"
        style={{ backgroundColor: color }}
      />

      <div className="relative space-y-3">
        <div className="flex items-center justify-between">
          <div
            className="flex size-9 items-center justify-center rounded-lg"
            style={{ backgroundColor: `${color}15` }}
          >
            {icon}
          </div>
          {trend && (
            <Badge
              variant="outline"
              className={cn(
                'text-[9px] px-1.5 h-5',
                trend === 'good' && 'border-emerald-500/20 text-emerald-400',
                trend === 'bad' && 'border-red-500/20 text-red-400',
                trend === 'neutral' && 'border-white/10 text-muted-foreground',
              )}
            >
              {trend === 'good' ? 'GOOD' : trend === 'bad' ? 'ALERT' : '—'}
            </Badge>
          )}
        </div>

        <div>
          <p className="text-2xl font-bold tracking-tight">{value}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {description}
          </p>
        </div>

        <p className="text-[10px] font-medium text-muted-foreground/60 uppercase tracking-wider">
          {title}
        </p>
      </div>
    </div>
  )
}

/* ── Loading Skeleton ────────────────────────────── */
function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-xl border border-white/6 bg-white/3 p-4 space-y-3 animate-fade-in-up"
            style={{ animationDelay: `${i * 100}ms` }}
          >
            <div className="flex items-center justify-between">
              <div className="size-9 rounded-lg bg-white/6 animate-shimmer" />
              <div className="h-5 w-12 rounded bg-white/4 animate-shimmer" />
            </div>
            <div className="space-y-1.5">
              <div className="h-7 w-20 rounded bg-white/6 animate-shimmer" />
              <div className="h-3 w-32 rounded bg-white/4 animate-shimmer" />
            </div>
            <div className="h-2.5 w-24 rounded bg-white/4 animate-shimmer" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-64 rounded-xl border border-white/6 bg-white/3 animate-shimmer"
            style={{ animationDelay: `${(i + 4) * 100}ms` }}
          />
        ))}
      </div>
    </div>
  )
}

/* ── Main Dashboard ──────────────────────────────── */
export function QualityOverview() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchMetrics() {
      try {
        const res = await fetch('/api/dashboard/metrics')
        const json = (await res.json()) as { success: boolean; data?: DashboardData }
        if (json.success && json.data) {
          setData(json.data)
        }
      } catch {
        // silent fail
      } finally {
        setLoading(false)
      }
    }
    fetchMetrics()
  }, [])

  if (loading) return <DashboardSkeleton />

  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-20">
        <AlertTriangle className="size-6 text-muted-foreground/30" />
        <p className="text-sm text-muted-foreground">
          데이터를 불러올 수 없습니다
        </p>
      </div>
    )
  }

  const { current, feedbackBreakdown, implicitSignals, ontologyStats } = data

  const totalFeedback =
    feedbackBreakdown.thumbsUp +
    feedbackBreakdown.thumbsDown +
    feedbackBreakdown.expertEdits +
    feedbackBreakdown.corrections

  const totalImplicit =
    implicitSignals.reQuestion +
    implicitSignals.copyThenLeave +
    implicitSignals.sameQuestionRepeat +
    implicitSignals.rebuttalQuestion

  return (
    <div className="space-y-6">
      {/* ── KPI Cards ─────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="지식 커버리지"
          value={`${Math.round(current.knowledgeCoverage * 100)}%`}
          description={`온톨로지 노드 ${ontologyStats.totalNodes}개`}
          icon={<BookOpen className="size-4 text-blue-400" />}
          color="#60a5fa"
          trend={current.knowledgeCoverage >= 0.5 ? 'good' : 'neutral'}
          delay={0}
        />
        <StatCard
          title="전문가 검증률"
          value={`${Math.round(current.expertValidationRate * 100)}%`}
          description={`${ontologyStats.verifiedNodes}/${ontologyStats.totalNodes} 검증 완료`}
          icon={<CheckCircle2 className="size-4 text-emerald-400" />}
          color="#34d399"
          trend={current.expertValidationRate >= 0.5 ? 'good' : 'neutral'}
          delay={80}
        />
        <StatCard
          title="환각률"
          value={`${(current.hallucinationRate * 100).toFixed(1)}%`}
          description="목표: 0.1% 미만"
          icon={<AlertTriangle className="size-4 text-amber-400" />}
          color="#fbbf24"
          trend={current.hallucinationRate < 0.02 ? 'good' : 'bad'}
          delay={160}
        />
        <StatCard
          title="피드백 전환율"
          value={`${Math.round(current.feedbackConversionRate * 100)}%`}
          description="피드백 → 온톨로지 반영"
          icon={<MessageSquare className="size-4 text-violet-400" />}
          color="#a78bfa"
          trend={current.feedbackConversionRate >= 0.3 ? 'good' : 'neutral'}
          delay={240}
        />
      </div>

      {/* ── Charts Row ────────────────────────────── */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Knowledge & Validation Gauges */}
        <div
          className="overflow-hidden rounded-xl border border-white/6 bg-white/3 p-5 animate-fade-in-up"
          style={{ animationDelay: '320ms' }}
        >
          <div className="flex items-center gap-2 mb-5">
            <ShieldCheck className="size-4 text-primary" />
            <h3 className="text-sm font-semibold">지식 품질 지표</h3>
          </div>
          <div className="flex items-center justify-around">
            <RingGauge
              value={current.knowledgeCoverage}
              color="#60a5fa"
              label="커버리지"
              sublabel={`${ontologyStats.totalNodes} 노드`}
            />
            <RingGauge
              value={current.expertValidationRate}
              color="#34d399"
              label="검증률"
              sublabel={`${ontologyStats.verifiedNodes} 검증`}
            />
            <RingGauge
              value={Math.max(0, 1 - current.hallucinationRate * 10)}
              size={80}
              strokeWidth={6}
              color={current.hallucinationRate < 0.02 ? '#34d399' : '#fbbf24'}
              label="정확도"
              sublabel={`환각 ${(current.hallucinationRate * 100).toFixed(1)}%`}
            />
          </div>
        </div>

        {/* Explicit Feedback */}
        <div
          className="overflow-hidden rounded-xl border border-white/6 bg-white/3 p-5 animate-fade-in-up"
          style={{ animationDelay: '400ms' }}
        >
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <ThumbsUp className="size-4 text-emerald-400" />
              <h3 className="text-sm font-semibold">명시적 피드백</h3>
            </div>
            <Badge variant="secondary" className="text-[10px] h-5">
              총 {totalFeedback}건
            </Badge>
          </div>
          <div className="space-y-3">
            <HBar
              label="좋아요"
              value={feedbackBreakdown.thumbsUp}
              max={totalFeedback}
              color="#34d399"
              icon={<ThumbsUp className="size-3 text-emerald-400" />}
            />
            <HBar
              label="싫어요"
              value={feedbackBreakdown.thumbsDown}
              max={totalFeedback}
              color="#f87171"
              icon={<ThumbsDown className="size-3 text-red-400" />}
            />
            <HBar
              label="전문가 수정"
              value={feedbackBreakdown.expertEdits}
              max={totalFeedback}
              color="#60a5fa"
              icon={<Pencil className="size-3 text-blue-400" />}
            />
            <HBar
              label="교정"
              value={feedbackBreakdown.corrections}
              max={totalFeedback}
              color="#a78bfa"
              icon={<CheckCircle2 className="size-3 text-violet-400" />}
            />
          </div>
        </div>

        {/* Implicit Signals */}
        <div
          className="overflow-hidden rounded-xl border border-white/6 bg-white/3 p-5 animate-fade-in-up md:col-span-2 lg:col-span-1"
          style={{ animationDelay: '480ms' }}
        >
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <TrendingDown className="size-4 text-amber-400" />
              <h3 className="text-sm font-semibold">암묵적 신호</h3>
            </div>
            <Badge variant="secondary" className="text-[10px] h-5">
              총 {totalImplicit}건
            </Badge>
          </div>
          <div className="space-y-3">
            <SignalRow
              label="답변 후 재질문"
              value={implicitSignals.reQuestion}
              total={totalImplicit}
              icon={<RefreshCcw className="size-3.5 text-orange-400" />}
              color="#fb923c"
            />
            <SignalRow
              label="복사 후 종료"
              value={implicitSignals.copyThenLeave}
              total={totalImplicit}
              icon={<Copy className="size-3.5 text-sky-400" />}
              color="#38bdf8"
            />
            <SignalRow
              label="동일 질문 반복"
              value={implicitSignals.sameQuestionRepeat}
              total={totalImplicit}
              icon={<RotateCcw className="size-3.5 text-rose-400" />}
              color="#fb7185"
            />
            <SignalRow
              label="반박 질문"
              value={implicitSignals.rebuttalQuestion}
              total={totalImplicit}
              icon={<ArrowDownRight className="size-3.5 text-amber-400" />}
              color="#fbbf24"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

import { QualityOverview } from '@/components/dashboard/quality-overview'
import { Badge } from '@/components/ui/badge'
import { Activity } from 'lucide-react'

export default function DashboardPage() {
  return (
    <div className="space-y-8 p-6">
      {/* Premium header */}
      <div className="flex items-end justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/15">
              <Activity className="size-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">품질 대시보드</h1>
              <p className="text-sm text-muted-foreground">
                피드백 수집 현황 & 품질 지표 모니터링
              </p>
            </div>
          </div>
        </div>
        <Badge variant="outline" className="gap-1.5 border-emerald-500/30 text-emerald-400">
          <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
          실시간
        </Badge>
      </div>

      <QualityOverview />
    </div>
  )
}

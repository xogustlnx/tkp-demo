'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface MetricCardProps {
  title: string
  value: string | number
  suffix?: string
  description?: string
  trend?: 'up' | 'down' | 'neutral'
  trendValue?: string
  icon?: React.ReactNode
}

export function MetricCard({
  title,
  value,
  suffix,
  description,
  trend,
  trendValue,
  icon,
}: MetricCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        {icon && <div className="text-muted-foreground">{icon}</div>}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">
          {value}
          {suffix && (
            <span className="ml-1 text-sm font-normal text-muted-foreground">
              {suffix}
            </span>
          )}
        </div>
        {(description ?? trendValue) && (
          <p className="mt-1 text-xs text-muted-foreground">
            {trendValue && (
              <span
                className={cn(
                  'mr-1 font-medium',
                  trend === 'up' && 'text-green-600',
                  trend === 'down' && 'text-red-600'
                )}
              >
                {trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→'}
                {trendValue}
              </span>
            )}
            {description}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

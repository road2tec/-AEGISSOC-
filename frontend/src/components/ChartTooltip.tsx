import type { ChartColors } from '../theme/useChartColors'

export function tooltipStyle(c: ChartColors) {
  return {
    contentStyle: {
      background: c.tooltipBg,
      border: `1px solid ${c.tooltipBorder}`,
      borderRadius: 12,
      color: c.tooltipText,
      fontSize: 12,
      boxShadow: '0 8px 24px -8px rgb(0 0 0 / 0.25)',
    },
    labelStyle: { color: c.tooltipText, fontWeight: 600 },
    itemStyle: { color: c.tooltipText },
    cursor: { fill: c.brandSoft },
  }
}

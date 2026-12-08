import { useMemo } from 'react'
import { useTheme } from './ThemeProvider'

/**
 * SVG attributes (fill="var(--x)") do not resolve CSS variables reliably, and
 * Recharts passes colours as attributes. This hook reads the computed theme
 * variables from <html> and returns concrete rgb() strings. It recomputes when
 * the theme changes; ThemeProvider sets data-theme synchronously before the
 * re-render, so the values are already the new ones.
 */
export interface ChartColors {
  grid: string
  tick: string
  axis: string
  brand: string
  brandSoft: string
  accent: string
  success: string
  warning: string
  danger: string
  tooltipBg: string
  tooltipBorder: string
  tooltipText: string
  series: string[]
}

function read(styles: CSSStyleDeclaration, name: string, fallback: string) {
  const raw = styles.getPropertyValue(`--${name}`).trim()
  return raw ? raw : fallback
}

export function useChartColors(): ChartColors {
  const { theme } = useTheme()
  return useMemo(() => {
    const s = getComputedStyle(document.documentElement)
    const c = (name: string, fallback = '100 116 139', alpha?: number) => {
      const v = read(s, name, fallback)
      return alpha === undefined ? `rgb(${v})` : `rgb(${v} / ${alpha})`
    }
    return {
      grid: c('tint-2'),
      tick: c('ink-muted'),
      axis: c('tint-3'),
      brand: c('brand-600', '37 99 235'),
      brandSoft: c('brand-600', '37 99 235', 0.18),
      accent: c('accent-600', '8 145 178'),
      success: c('success'),
      warning: c('warning'),
      danger: c('danger'),
      tooltipBg: c('surface', '255 255 255'),
      tooltipBorder: c('tint-2'),
      tooltipText: c('ink', '15 23 42'),
      series: [c('brand-600'), c('accent-600'), c('warning'), c('success')],
    }
    // theme is the trigger for re-reading computed styles
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme])
}

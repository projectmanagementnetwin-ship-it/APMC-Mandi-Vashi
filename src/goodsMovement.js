import { useMemo } from 'react'
import { useEntryRows } from './entryGateOperations'
import { useExitRows } from './exitGateOperations'

export function useGoodsMovementSummary() {
  const entryRows = useEntryRows()
  const exitRows = useExitRows()
  return useMemo(() => {
    const traders = [...new Set([...entryRows.map((row) => row.trader), ...exitRows.map((row) => row.trader)])].filter(Boolean).sort()
    return traders.map((trader) => {
      const entries = entryRows.filter((row) => row.trader === trader)
      const exits = exitRows.filter((row) => row.trader === trader)
      const entryWeight = entries.reduce((sum, row) => sum + Number(row.weight || 0), 0)
      const exitQuantity = exits.reduce((sum, row) => sum + Number(row.quantity || 0), 0)
      return {
        trader,
        entryCount: entries.length,
        entryWeight,
        exitCount: exits.length,
        exitQuantity,
        status: entries.length > 0 && exits.length === 0 ? 'Goods In Market' : entries.length === 0 && exits.length > 0 ? 'Exit Without Entry Record' : 'Movement Reconciled',
      }
    })
  }, [entryRows, exitRows])
}

export function useCommodityMovementSummary() {
  const entryRows = useEntryRows()
  const exitRows = useExitRows()
  return useMemo(() => {
    const commodities = [...new Set([...entryRows.flatMap((row) => (row.commodityLines || []).map((line) => line.commodity)), ...exitRows.map((row) => row.commodity)])].filter(Boolean).sort()
    return commodities.map((commodity) => {
      const entryLines = entryRows.flatMap((row) => (row.commodityLines || []).filter((line) => line.commodity === commodity))
      const exits = exitRows.filter((row) => row.commodity === commodity)
      const entryWeight = entryLines.reduce((sum, line) => sum + Number(line.weight || 0), 0)
      const exitQuantity = exits.reduce((sum, row) => sum + Number(row.quantity || 0), 0)
      return {
        commodity,
        entryCount: entryLines.length,
        entryWeight,
        exitCount: exits.length,
        exitQuantity,
        status: entryLines.length > 0 && exits.length === 0 ? 'Goods In Market' : entryLines.length === 0 && exits.length > 0 ? 'Exit Without Entry Record' : 'Movement Reconciled',
      }
    })
  }, [entryRows, exitRows])
}

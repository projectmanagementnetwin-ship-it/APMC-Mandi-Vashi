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

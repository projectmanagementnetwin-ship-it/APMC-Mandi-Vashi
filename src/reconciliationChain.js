import { useMemo } from 'react'
import { useGoodsMovementSummary, useCommodityMovementSummary } from './goodsMovement'
import { useLocalPurchases } from './localPurchases'
import { invoiceItems, useInvoices } from './traderInvoices'

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)
const COMBINED_FEE_RATE = 0.0125 // APMC Market Fee 0.75% + Government Fee 0.50%

export function validateLocalPurchaseSeller(sellerName, goodsMovementRows) {
  const movement = goodsMovementRows.find((row) => row.trader === sellerName)
  if (!movement || movement.entryCount === 0) {
    return { verified: false, note: 'No goods entry activity recorded for this trader — unable to verify they had market stock to sell locally.' }
  }
  return { verified: true, note: 'Seller trader has recorded goods entry activity in the market.' }
}

// Unified 5-point chain: 1. Entry of Goods, 2. Sale of Goods, 3. Fees Calculation, 4. Total Sale, 5. Payment Received.
export function useReconciliationChain(ledgerRows) {
  const goodsMovement = useGoodsMovementSummary()
  const localPurchases = useLocalPurchases()
  return useMemo(() => {
    const traderNames = [...new Set([...goodsMovement.map((row) => row.trader), ...ledgerRows.map((row) => row.trader)])].filter(Boolean).sort()
    return traderNames.map((trader) => {
      const movement = goodsMovement.find((row) => row.trader === trader)
      const ledgerEntries = ledgerRows.filter((row) => row.trader === trader)
      const totalSale = ledgerEntries.reduce((sum, row) => sum + row.grossSales, 0)
      const totalFees = ledgerEntries.reduce((sum, row) => sum + row.totalPayable, 0)
      const totalPaid = ledgerEntries.reduce((sum, row) => sum + row.amountPaid, 0)
      const outstanding = Math.max(0, totalFees - totalPaid)
      const unverifiedClaims = localPurchases.filter((row) => row.vendor === trader && row.verified === false)

      const gaps = []
      if (!movement) gaps.push('No goods entry or exit activity recorded for this trader')
      else {
        if (movement.entryCount > 0 && movement.exitCount === 0) gaps.push('Goods entered the market but have not been sold/exited yet')
        if (movement.exitCount > 0 && movement.entryCount === 0) gaps.push('Goods exited without a matching entry record')
      }
      if ((movement?.exitCount || 0) > 0 && !ledgerEntries.length) gaps.push('Goods sold but no fee statement generated')
      if (ledgerEntries.length && outstanding > 0) gaps.push(`Fees pending — ${money(outstanding)} outstanding of ${money(totalFees)} calculated`)
      if (unverifiedClaims.length) gaps.push(`${unverifiedClaims.length} local purchase claim(s) naming this trader as seller could not be verified against market activity`)

      return {
        trader,
        entryCount: movement?.entryCount || 0,
        entryWeight: movement?.entryWeight || 0,
        exitCount: movement?.exitCount || 0,
        exitQuantity: movement?.exitQuantity || 0,
        totalSale, totalFees, totalPaid, outstanding,
        gaps,
        status: gaps.length ? 'Gap Identified' : 'Fully Reconciled',
      }
    })
  }, [goodsMovement, ledgerRows, localPurchases])
}

// Same 5-point chain, broken down by commodity instead of by trader.
export function useCommodityReconciliationChain() {
  const commodityMovement = useCommodityMovementSummary()
  const invoices = useInvoices()
  return useMemo(() => {
    // Flatten every generated invoice down to its line items first, so a multi-product bill
    // attributes each commodity's own amount rather than crediting its whole total to one commodity.
    const saleLines = invoices.filter((row) => row.status === 'Generated').flatMap((row) => invoiceItems(row).map((item) => ({ ...item, invoiceId: row.id })))
    const commodities = [...new Set([...commodityMovement.map((row) => row.commodity), ...saleLines.map((row) => row.commodity)])].filter(Boolean).sort()
    return commodities.map((commodity) => {
      const movement = commodityMovement.find((row) => row.commodity === commodity)
      const commoditySales = saleLines.filter((row) => row.commodity === commodity)
      const totalSale = commoditySales.reduce((sum, row) => sum + row.amount, 0)
      const totalFees = totalSale * COMBINED_FEE_RATE

      const gaps = []
      if (!movement) gaps.push('No goods entry or exit activity recorded for this commodity')
      else {
        if (movement.entryCount > 0 && movement.exitCount === 0) gaps.push('Commodity entered the market but has not been sold/exited yet')
        if (movement.exitCount > 0 && movement.entryCount === 0) gaps.push('Commodity exited without a matching entry record')
      }
      if ((movement?.exitCount || 0) > 0 && !commoditySales.length) gaps.push('Commodity sold at Exit Gate but no matching trader invoice found')
      if (commoditySales.length && !movement) gaps.push('Invoice generated for this commodity but no goods movement recorded')

      return {
        commodity,
        entryCount: movement?.entryCount || 0,
        entryWeight: movement?.entryWeight || 0,
        exitCount: movement?.exitCount || 0,
        exitQuantity: movement?.exitQuantity || 0,
        saleCount: commoditySales.length,
        totalSale, totalFees,
        gaps,
        status: gaps.length ? 'Gap Identified' : 'Fully Reconciled',
      }
    })
  }, [commodityMovement, invoices])
}

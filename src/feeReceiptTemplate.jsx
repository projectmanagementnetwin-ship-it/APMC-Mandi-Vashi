import { amountInWords } from './numberToWords'

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)

function ReceiptStatusBadge({ status }) {
  const tone = ['Generated', 'Success', 'Recorded', 'Auto-Reconciled'].includes(status) ? { background: '#e3f4ea', color: '#1f7a52' }
    : ['Cancelled', 'Failed'].includes(status) ? { background: '#fbe4e0', color: '#a4402c' }
    : { background: '#fff3d8', color: '#b45309' }
  return <span className="status" style={tone}>{status}</span>
}

// Shared APMC Market Fee Receipt — used identically at Accounts Officer and Trader logins,
// modelled on the market committee's real paper "M Fee / S Fee" gala receipt/challan.
export function FeeReceiptTemplate({ receipt }) {
  const totalAmount = receipt.totalAmount ?? (receipt.marketFee + receipt.governmentFee)
  return <article className="tax-invoice">
    <div className="tax-invoice-letterhead">
      <div className="tax-invoice-emblem">A</div>
      <div className="tax-invoice-letterhead-text"><p className="tax-invoice-market">AGRICULTURAL PRODUCE MARKET COMMITTEE, VASHI</p><small>Sector 19, APMC Market Yard, Vashi, Navi Mumbai - 400705</small></div>
    </div>
    <div className="tax-invoice-title-row">
      <h2>Market Fee Receipt</h2>
      <div className="tax-invoice-meta"><span><strong>Receipt No.</strong> {receipt.number}</span><span><strong>Date</strong> {receipt.date}</span></div>
    </div>
    <div className="tax-invoice-parties">
      <div className="tax-invoice-party">
        <p>Received From</p>
        <strong>{receipt.trader?.name}</strong>
        {receipt.trader?.license && <span>License: {receipt.trader.license}</span>}
        <span>Statement: {receipt.statementNumber}</span>
      </div>
      <div className="tax-invoice-party">
        <p>Payment Details</p>
        <strong>{receipt.method}</strong>
        {receipt.bankName && <span>Bank: {receipt.bankName}</span>}
        {receipt.reference && <span>{receipt.referenceLabel || 'Reference'}: {receipt.reference}</span>}
      </div>
    </div>
    <div className="tax-invoice-summary">
      <div className="tax-invoice-words"><span>Amount in Words</span><strong>{amountInWords(totalAmount)}</strong></div>
      <div className="tax-invoice-totals">
        <div><span>Market Fee (M Fee)</span><strong>{money(receipt.marketFee)}</strong></div>
        <div><span>Government Fee (S Fee)</span><strong>{money(receipt.governmentFee)}</strong></div>
        <div className="tax-invoice-grand-total"><span>Total Amount</span><strong>{money(totalAmount)}</strong></div>
      </div>
    </div>
    <div className="tax-invoice-footer">
      <div className="tax-invoice-declaration">
        <p>Received towards Market Fee and Government Fee, as applicable under APMC regulations.</p>
        <p>This is a system-generated receipt through APMC Digital Mandi.</p>
        <ReceiptStatusBadge status={receipt.status}/>
      </div>
      <div className="tax-invoice-signature"><span>For APMC Vashi</span><div className="signature-line"/><span>Authorised Signatory</span></div>
    </div>
  </article>
}

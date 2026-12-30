import { pdf } from '@react-pdf/renderer'
import QuotePdfDocument from '../components/quote/QuotePdfDocument'

/** @param {ReturnType<import('./quoteCalculator').buildQuote>} quote */
export async function downloadQuotePdf(quote) {
  const blob = await pdf(<QuotePdfDocument quote={quote} />).toBlob()
  const url = URL.createObjectURL(blob)
  try {
    const link = document.createElement('a')
    link.href = url
    link.download = `${quote.reference}-hackstreet-quotation.pdf`
    link.rel = 'noopener'
    document.body.appendChild(link)
    link.click()
    link.remove()
  } finally {
    URL.revokeObjectURL(url)
  }
}
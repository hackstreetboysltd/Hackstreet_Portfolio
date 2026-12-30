import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import { quoteLineLabel, quoteSelections } from '../../lib/quoteCalculator'

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 10,
    fontFamily: 'Helvetica',
    color: '#0e2858',
  },
  header: {
    marginBottom: 18,
    borderBottom: '1 solid #c9a96e',
    paddingBottom: 12,
  },
  title: {
    fontSize: 18,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 4,
  },
  meta: {
    fontSize: 9,
    color: '#444',
    marginBottom: 2,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    marginTop: 14,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
    gap: 12,
  },
  lineLabel: {
    flex: 1,
  },
  lineAmount: {
    width: 120,
    textAlign: 'right',
  },
  bullet: {
    marginBottom: 3,
    paddingLeft: 8,
  },
  disclaimer: {
    marginTop: 20,
    fontSize: 8,
    color: '#555',
    lineHeight: 1.4,
  },
  total: {
    marginTop: 10,
    paddingTop: 8,
    borderTop: '1 solid #ddd',
    fontFamily: 'Helvetica-Bold',
    fontSize: 11,
  },
})

function formatKes(n) {
  return `KES ${n.toLocaleString('en-KE', { maximumFractionDigits: 0 })}`
}

export default function QuotePdfDocument({ quote }) {
  const issued = quote.issuedAt.slice(0, 10)
  const valid = quote.validUntil.slice(0, 10)

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>Indicative quotation</Text>
          <Text style={styles.meta}>Hackstreet Boys Limited</Text>
          <Text style={styles.meta}>Reference: {quote.reference}</Text>
          <Text style={styles.meta}>Issued: {issued} · Valid until: {valid}</Text>
        </View>

        <Text style={styles.sectionTitle}>Service</Text>
        <Text>{quote.serviceTitle}</Text>
        <Text style={{ marginTop: 4, color: '#444' }}>
          Client type: {quote.clientType === 'organization' ? 'Organization' : 'Individual'}
        </Text>

        <Text style={styles.sectionTitle}>Estimate</Text>
        {quote.lineItems.map((item) => (
          <View key={item.label} style={styles.row}>
            <Text style={styles.lineLabel}>{quoteLineLabel(item)}</Text>
            <Text style={styles.lineAmount}>
              {formatKes(item.min)} – {formatKes(item.max)}
            </Text>
          </View>
        ))}
        <View style={[styles.row, styles.total]}>
          <Text>Indicative total</Text>
          <Text style={styles.lineAmount}>
            {formatKes(quote.totalMin)} – {formatKes(quote.totalMax)}
          </Text>
        </View>

        {Object.keys(quote.answers).length ? (
          <>
            <Text style={styles.sectionTitle}>Your selections</Text>
            {quoteSelections(quote).map(({ label, value }) => (
              <Text key={label} style={styles.bullet}>
                · {label}: {value}
              </Text>
            ))}
          </>
        ) : null}

        <Text style={styles.sectionTitle}>Assumptions</Text>
        {quote.assumptions.map((line) => (
          <Text key={line} style={styles.bullet}>
            · {line}
          </Text>
        ))}

        <Text style={styles.sectionTitle}>Payment terms (template)</Text>
        <Text>{quote.paymentTerms}</Text>

        <Text style={styles.disclaimer}>
          This document is an indicative quotation only, not a binding contract. Final scope,
          timeline, and pricing will be confirmed in a statement of work after discovery. Contact{' '}
          {quote.contactEmail} with reference {quote.reference} to proceed.
        </Text>
      </Page>
    </Document>
  )
}
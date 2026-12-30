export function searchableText(suite) {
  return [
    suite.name,
    suite.brandName,
    ...(suite.aliases ?? []),
    suite.job,
    suite.description,
    suite.audience,
    suite.sector,
    ...suite.does,
  ]
    .join(' ')
    .toLowerCase()
}

export function matchesQuery(suite, query) {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (!tokens.length) return true
  const haystack = searchableText(suite)
  return tokens.every((token) => haystack.includes(token))
}

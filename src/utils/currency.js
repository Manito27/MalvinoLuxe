const meticalFormatter = new Intl.NumberFormat('pt-MZ', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatMzn(amount) {
  return `${meticalFormatter.format(Number(amount) || 0)} MZN`
}

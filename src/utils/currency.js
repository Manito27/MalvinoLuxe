const amountFormatter = new Intl.NumberFormat('pt-MZ', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatCurrency(amount, currency = 'EUR') {
  return `${amountFormatter.format(Number(amount) || 0)} ${currency}`
}

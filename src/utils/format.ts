export function formatPrice(price: string | number, language: string): string {
  const amount = typeof price === 'number' ? price : Number(price);
  return `${new Intl.NumberFormat(language, { maximumFractionDigits: 0 }).format(amount)} so‘m`;
}

export function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase() ?? '').join('');
}

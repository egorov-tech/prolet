const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
export const money = (n: number) => `${Math.round(n).toLocaleString('ru-RU')}\u00a0₽`
export const tons = (n: number) => `${n.toLocaleString('ru-RU', { maximumFractionDigits: 1 })}\u00a0т`
export const day = (iso: string) => `${Number(iso.slice(8, 10))} ${months[Number(iso.slice(5, 7)) - 1]}`
export const time = (iso: string) => `${day(iso)}, ${iso.slice(11, 16)}`
export function plural(n: number, one: string, few: string, many: string) {
  const a = n % 10, b = n % 100
  return `${n} ${a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many}`
}

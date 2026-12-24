export const historicalYears = ['1917', '1930', '1948']
export const colors = { core: '#ffbd64', infill: '#55dccc', late: '#ff8490', lifted: '#c5a7ff' }

export function origin(id: string) {
  if (id.startsWith('late-')) return colors.late
  if (id.startsWith('mandate-')) return colors.infill
  return colors.core
}

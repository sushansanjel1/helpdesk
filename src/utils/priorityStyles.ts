const priorityClasses: Record<string, string> = {
  low: 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100',
  medium: 'bg-blue-200 text-blue-900 dark:bg-blue-900 dark:text-blue-200',
  high: 'bg-orange-200 text-orange-900 dark:bg-orange-900 dark:text-orange-200',
  urgent: 'bg-red-200 text-red-900 dark:bg-red-900 dark:text-red-200',
}

const fallbackClasses = 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100'

export function getPriorityStyles(priority: string | null | undefined): string {
  const normalizedPriority = priority?.trim().toLowerCase() ?? ''

  const classes = Object.prototype.hasOwnProperty.call(priorityClasses, normalizedPriority)
    ? priorityClasses[normalizedPriority]
    : undefined

  return classes ?? fallbackClasses
}

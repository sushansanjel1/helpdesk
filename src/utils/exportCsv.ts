import type { Ticket } from '@/types/ticket'

const escapeCsvValue = (value: unknown): string => {
  let text = value == null ? '' : String(value)

  // Prevent spreadsheet formula injection.
  if (/^[\s]*[=+\-@]/.test(text)) {
    text = `'${text}`
  }

  return `"${text.replace(/"/g, '""')}"`
}

export const exportTicketsToCsv = (tickets: Ticket[]): void => {
  if (tickets.length === 0) {
    throw new Error('There are no tickets available to export.')
  }

  const headers = [
    'Ticket ID',
    'Subject',
    'Description',
    'Category',
    'Priority',
    'Type',
    'Status',
    'Assignee',
    'Created At',
    'Last Updated',
  ]

  const rows = tickets.map((ticket) => [
    ticket.publicId,
    ticket.subject,
    ticket.description,
    ticket.category,
    ticket.priority,
    ticket.type,
    ticket.status,
    ticket.assignee,
    ticket.createdAt,
    ticket.updatedAt,
  ])

  const csvContent = [
    headers.map(escapeCsvValue).join(','),
    ...rows.map((row) => row.map(escapeCsvValue).join(',')),
  ].join('\r\n')

  const blob = new Blob(['\uFEFF', csvContent], {
    type: 'text/csv;charset=utf-8;',
  })

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = `helpdesk-tickets-${new Date().toISOString().slice(0, 10)}.csv`

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  URL.revokeObjectURL(url)
}

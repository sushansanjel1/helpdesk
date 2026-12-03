export function formatTicketNumber(ticketId: number): string {
  return `HD-${String(ticketId).padStart(6, '0')}`
}

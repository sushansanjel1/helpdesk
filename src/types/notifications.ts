export type NotificationType = 'assigned' | 'comment' | 'status' | 'reassigned'

export type Notification = {
  id: number
  type: NotificationType
  title: string
  message: string
  ticketId: string
  createdAt: string
  isRead: boolean
}

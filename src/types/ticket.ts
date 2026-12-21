import type { ErrorObject } from '@vuelidate/core'

export type TicketRow = {
  id: number
  public_id: string
  subject: string
  description: string
  category: string
  priority: string
  type: string
  status: 'open' | 'in-progress' | 'resolved' | 'closed'
  assignee: string | null
  assignee_id: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
  user_id: string | null
}

/**
 * Represents a ticket used throughout the Vue application.
 * Uses camelCase naming.
 */
export type Ticket = {
  id: number
  publicId: string
  subject: string
  description: string
  category: string
  priority: string
  type: string
  status: 'open' | 'in-progress' | 'resolved' | 'closed'
  assignee: string | null
  assigneeId: string | null
  createdAt: string
  updatedAt: string | null
  deletedAt: string | null
  userId: string | null
}

export type TicketStatusAction = {
  label: string
  status: Ticket['status']
}

export type CreateTicketInput = Omit<
  Ticket,
  | 'id'
  | 'publicId'
  | 'createdAt'
  | 'updatedAt'
  | 'deletedAt'
  | 'status'
  | 'assignee'
  | 'assigneeId'
  | 'userId'
>

/**
 * Parameters used when fetching tickets from Supabase.
 */
export type TicketQueryParams = {
  searchQuery: string
  selectedStatus: Ticket['status'][]
  selectedPriority: Ticket['priority'][]
  page: number
  pageSize: number
  sortOrder: 'newest' | 'oldest'
}

/**
 * Paginated ticket response returned by the ticket service.
 */
export type PaginatedTickets = {
  tickets: Ticket[]
  totalCount: number //tickets matching the current filters, used for pagination
  allTicketsCount: number // all tickets the current user is allowed to access, regardless of filters
  page: number
  pageSize: number
  totalPages: number
}

// View selection
export type ViewMode = 'kanban' | 'table'

//validation CreateTicketForm.vue
type ValidationField = {
  $error: boolean
  $errors: ErrorObject[]
  $touch: () => void
}

export type TicketFormValidation = {
  $invalid: boolean
  subject: ValidationField
  description: ValidationField
  category: ValidationField
  priority: ValidationField
  type: ValidationField
}

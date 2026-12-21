export const MAX_TICKET_IMAGE_ATTACHMENTS = 5
export const MIN_TICKET_SUBJECT_LENGTH = 5
export const MAX_TICKET_SUBJECT_LENGTH = 100
export const MIN_TICKET_DESCRIPTION_LENGTH = 10
export const MAX_TICKET_DESCRIPTION_LENGTH = 5000
export const DEFAULT_TICKET_PAGE_SIZE = 20
export const DEFAULT_TICKET_CURRENT_PAGE = 1

export const TICKET_CATEGORIES = [
  { label: 'Technical Issue', value: 'technical' },
  { label: 'Account & login', value: 'account' },
  { label: 'Billing', value: 'billing' },
  { label: 'Product Issue', value: 'product' },
  { label: 'Other', value: 'other' },
] as const

export const TICKET_PRIORITIES = [
  { label: 'Low', value: 'low' },
  { label: 'Medium', value: 'medium' },
  { label: 'High', value: 'high' },
  { label: 'Urgent', value: 'urgent' },
] as const

export const TICKET_TYPES = [
  { label: 'Question', value: 'question' },
  { label: 'Incident', value: 'incident' },
  { label: 'Problem', value: 'problem' },
  { label: 'Request', value: 'request' },
] as const

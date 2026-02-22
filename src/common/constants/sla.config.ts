import { Priority } from './priority.enum';

export const SLA_HOURS: Record<Priority, number> = {
  [Priority.CRITICAL]: 4,
  [Priority.HIGH]: 8,
  [Priority.MEDIUM]: 24,
  [Priority.LOW]: 72,
};

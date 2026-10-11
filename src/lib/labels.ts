import { getDictionary } from "@/lib/i18n";
import type { EventType, PersonRole } from "@/lib/types";

const t = getDictionary();

export const eventTypeLabel = (type: EventType) => t.eventTypes[type];
export const personRoleLabel = (role: PersonRole) => t.personRoles[role];

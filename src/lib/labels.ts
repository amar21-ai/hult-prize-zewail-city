import { getDictionary, type Locale } from "@/lib/i18n";
import type { EventType, PersonRole } from "@/lib/types";

export const eventTypeLabel = (type: EventType, lang: Locale = "en") => getDictionary(lang).eventTypes[type];
export const personRoleLabel = (role: PersonRole, lang: Locale = "en") => getDictionary(lang).personRoles[role];

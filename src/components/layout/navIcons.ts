import {
  Home,
  Search,
  Library,
  Users,
  Inbox,
  Sparkles,
  ShieldCheck,
  Settings,
  type LucideIcon,
} from 'lucide-react';
import type { NavKey } from '@/lib/nav';

export const NAV_ICONS: Record<NavKey, LucideIcon> = {
  home: Home,
  search: Search,
  library: Library,
  friends: Users,
  inbox: Inbox,
  assistant: Sparkles,
  admin: ShieldCheck,
  settings: Settings,
};

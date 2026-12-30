import type { LucideIcon } from "lucide-react";
import { Bus, Camera, Utensils } from "lucide-react";

export interface PromptSuggestion {
  label: string;
  prompt: string;
}

export interface PromptGroup {
  id: "cctv" | "food" | "transport";
  title: string;
  subtitle: string;
  icon: LucideIcon;
  accentClass: string;
  iconBgClass: string;
  badgeVariant: "info" | "success" | "warning";
  prompts: PromptSuggestion[];
}

export const CAMPUS_PROMPT_GROUPS: PromptGroup[] = [
  {
    id: "cctv",
    title: "CCTV & Safety",
    subtitle: "Cameras, NVRs, biometrics & tickets",
    icon: Camera,
    accentClass: "border-sky-200/80 dark:border-sky-500/20 hover:border-sky-300 dark:hover:border-sky-500/40",
    iconBgClass: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400",
    badgeVariant: "info",
    prompts: [
      {
        label: "CCTV Health Summary",
        prompt: "Give me the complete CCTV dashboard summary and device health status across campus.",
      },
      {
        label: "Open Maintenance Tickets",
        prompt: "Show all active in-progress and open CCTV maintenance tickets with priority details.",
      },
      {
        label: "NVRs & Network Switches",
        prompt: "List NVR storage units, biometric devices, and network switch counts with their statuses.",
      },
    ],
  },
  {
    id: "food",
    title: "Food & Catering",
    subtitle: "Menu items, stock, PRs & vendors",
    icon: Utensils,
    accentClass: "border-emerald-200/80 dark:border-emerald-500/20 hover:border-emerald-300 dark:hover:border-emerald-500/40",
    iconBgClass: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
    badgeVariant: "success",
    prompts: [
      {
        label: "Inventory & Stock Overview",
        prompt: "What are the current food items, inventory stock levels, and recent purchase requests?",
      },
      {
        label: "Active Food Vendors",
        prompt: "Summarize active food suppliers/vendors and top material requests in the database.",
      },
      {
        label: "Monthly Catering Insights",
        prompt: "Give a breakdown of cafeteria procurement trends and high-volume menu categories.",
      },
    ],
  },
  {
    id: "transport",
    title: "Transport Fleet",
    subtitle: "Buses, drivers, fuel logs & renewals",
    icon: Bus,
    accentClass: "border-amber-200/80 dark:border-amber-500/20 hover:border-amber-300 dark:hover:border-amber-500/40",
    iconBgClass: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
    badgeVariant: "warning",
    prompts: [
      {
        label: "Buses & Driver Roster",
        prompt: "List all active campus buses with their drivers, seating capacities, and contact numbers.",
      },
      {
        label: "Fuel Logs Summary",
        prompt: "Summarize recent transport fuel log entries and fleet fuel consumption patterns.",
      },
      {
        label: "Compliance & Renewals",
        prompt: "Show upcoming or tracked vehicle renewals and compliance records for the bus fleet.",
      },
    ],
  },
];

export const QUICK_CHIP_PROMPTS: PromptSuggestion[] = [
  {
    label: "CCTV Health",
    prompt: "Give me the complete CCTV dashboard summary and device health status.",
  },
  {
    label: "Buses & Drivers",
    prompt: "List all active campus buses, drivers, seating capacities, and phone numbers.",
  },
  {
    label: "Open Tickets",
    prompt: "Show all active in-progress and open maintenance tickets.",
  },
  {
    label: "Food Stock",
    prompt: "What are the current food items, stock levels, and purchase requests?",
  },
  {
    label: "All Departments",
    prompt: "Give a complete executive summary across CCTV, Food, and Transport departments.",
  },
];

export function formatRelativeTime(isoString?: string | null): string {
  if (!isoString) return "";
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return isoString;
    const diffMs = Date.now() - date.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    if (diffSec < 60) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay}d ago`;
    return date.toLocaleDateString([], { month: "short", day: "numeric" });
  } catch {
    return isoString;
  }
}

export function formatMessageTimestamp(isoString?: string | null): string {
  if (!isoString) return "";
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

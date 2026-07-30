/**
 * Agent Passport — soft glass dashboard (reference UI)
 * Orange → pink → blue/purple hero · white bubbly cards
 */

export const colors = {
  pink: "#D92D7A",
  pinkSoft: "#F9D7E8",
  orange: "#E85A35",
  orangeSoft: "#F8D9CC",
  blue: "#3B5AE0",
  blueSoft: "#D9E1FA",

  purple: "#4A22C9",
  purpleDeep: "#3A1AA8",
  purpleSoft: "#E4DCF8",

  coral: "#E85A35",
  peach: "#F09A6A",
  teal: "#2EC4B6",
  tealSoft: "#D9F7F3",

  black: "#1C1333",

  pageBg: "#F4F0F8",
  cardBg: "#FFFFFF",
  cardMuted: "#FAF8FC",

  border: "rgba(28, 19, 51, 0.08)",
  borderStrong: "rgba(28, 19, 51, 0.14)",

  textPrimary: "#1C1333",
  textSecondary: "#5C5670",
  textTertiary: "#8E88A3",
  textInverse: "#FFFFFF",

  success: "#12B76A",
  successBg: "#E8F8EF",
  successText: "#027A48",

  warning: "#F79009",
  warningBg: "#FEF4E6",
  warningText: "#B54708",

  danger: "#F04438",
  dangerBg: "#FEE4E2",
  dangerText: "#B42318",

  idle: "#8E88A3",
  idleBg: "#F0EEF5",
  idleText: "#5C5670",

  blurple: "#635BFF",
  blurpleSoft: "#F0EFFF",
  navy: "#1C1333",
} as const;

export const radii = {
  sm: "12px",
  md: "18px",
  lg: "24px",
  xl: "32px",
  full: "9999px",
} as const;

export const shadows = {
  xs: "0 2px 6px rgba(28, 19, 51, 0.04)",
  sm: "0 6px 16px rgba(28, 19, 51, 0.06)",
  md: "0 16px 40px rgba(28, 19, 51, 0.1)",
  card: "0 10px 30px rgba(91, 43, 224, 0.08), 0 2px 8px rgba(28, 19, 51, 0.04)",
  popover: "0 18px 40px rgba(28, 19, 51, 0.12)",
} as const;

export const layout = {
  sidebarWidth: "0px",
  topBarHeight: "72px",
  contentMaxWidth: "1280px",
  contentPadding: "32px",
} as const;

export const statusStyles = {
  active: {
    bg: colors.successBg,
    text: colors.successText,
    dot: colors.success,
    label: "Active",
  },
  pending: {
    bg: colors.warningBg,
    text: colors.warningText,
    dot: colors.warning,
    label: "Pending",
  },
  idle: {
    bg: colors.purpleSoft,
    text: colors.purple,
    dot: colors.purple,
    label: "Idle",
  },
  reclaimed: {
    bg: colors.pinkSoft,
    text: colors.pink,
    dot: colors.pink,
    label: "Reclaimed",
  },
} as const;

export type StatusKey = keyof typeof statusStyles;

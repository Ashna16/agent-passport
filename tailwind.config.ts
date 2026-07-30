import type { Config } from "tailwindcss";
import { colors, radii, shadows, layout } from "./src/lib/design-tokens";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        purple: {
          DEFAULT: colors.purple,
          deep: colors.purpleDeep,
          soft: colors.purpleSoft,
        },
        pink: {
          DEFAULT: colors.pink,
          soft: colors.pinkSoft,
        },
        coral: colors.coral,
        peach: colors.peach,
        teal: {
          DEFAULT: colors.teal,
          soft: colors.tealSoft,
        },
        orange: {
          DEFAULT: colors.orange,
          soft: colors.orangeSoft,
        },
        // Named "azure" — Tailwind's built-in `blue` has no DEFAULT and breaks @apply
        azure: {
          DEFAULT: colors.blue,
          soft: colors.blueSoft,
        },
        black: colors.black,
        blurple: {
          DEFAULT: colors.blurple,
          soft: colors.blurpleSoft,
        },
        navy: {
          DEFAULT: colors.navy,
        },
        page: colors.pageBg,
        card: colors.cardBg,
        surface: colors.cardMuted,
        border: {
          DEFAULT: colors.border,
          strong: colors.borderStrong,
        },
        ink: {
          DEFAULT: colors.textPrimary,
          secondary: colors.textSecondary,
          tertiary: colors.textTertiary,
        },
        success: {
          DEFAULT: colors.success,
          bg: colors.successBg,
          text: colors.successText,
        },
        warning: {
          DEFAULT: colors.warning,
          bg: colors.warningBg,
          text: colors.warningText,
        },
        danger: {
          DEFAULT: colors.danger,
          bg: colors.dangerBg,
          text: colors.dangerText,
        },
        idle: {
          DEFAULT: colors.idle,
          bg: colors.idleBg,
          text: colors.idleText,
        },
      },
      borderRadius: {
        sm: radii.sm,
        md: radii.md,
        lg: radii.lg,
        xl: radii.xl,
      },
      boxShadow: {
        xs: shadows.xs,
        sm: shadows.sm,
        md: shadows.md,
        card: shadows.card,
        popover: shadows.popover,
      },
      maxWidth: {
        content: layout.contentMaxWidth,
      },
      fontFamily: {
        sans: [
          "var(--font-jakarta)",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
        mono: [
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "monospace",
        ],
      },
      letterSpacing: {
        tightish: "-0.03em",
        snug: "-0.02em",
      },
      fontSize: {
        "2xs": ["11px", { lineHeight: "16px" }],
      },
      backgroundImage: {
        hero: "linear-gradient(118deg, #e85a35 0%, #d92d7a 42%, #4a22c9 78%, #3b5ae0 100%)",
        "hero-soft":
          "radial-gradient(ellipse 55% 120% at 0% 10%, #e85a35 0%, transparent 58%), radial-gradient(ellipse 60% 110% at 45% -20%, #d92d7a 0%, transparent 55%), radial-gradient(ellipse 55% 120% at 100% 0%, #3b5ae0 0%, transparent 55%)",
        "card-feature":
          "linear-gradient(160deg, #4A22C9 0%, #3B5AE0 55%, #D92D7A 140%)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-4px)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.55s ease-out both",
        float: "float 5s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;

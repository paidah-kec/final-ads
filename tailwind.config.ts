import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-plus-jakarta)", "system-ui", "-apple-system", "sans-serif"],
      },
      colors: {
        blush: {
          50: "rgb(var(--blush-50-rgb) / <alpha-value>)",
          100: "rgb(var(--blush-100-rgb) / <alpha-value>)",
          200: "rgb(var(--blush-200-rgb) / <alpha-value>)",
          300: "rgb(var(--blush-300-rgb) / <alpha-value>)",
          400: "rgb(var(--blush-400-rgb) / <alpha-value>)",
          500: "rgb(var(--blush-500-rgb) / <alpha-value>)",
          600: "rgb(var(--blush-600-rgb) / <alpha-value>)",
          700: "rgb(var(--blush-700-rgb) / <alpha-value>)",
        },
        ink: {
          primary: "rgb(var(--ink-primary-rgb) / <alpha-value>)",
          secondary: "rgb(var(--ink-secondary-rgb) / <alpha-value>)",
          muted: "rgb(var(--ink-muted-rgb) / <alpha-value>)",
        },
        mint: {
          bg: "rgb(var(--status-mint-bg-rgb) / <alpha-value>)",
          border: "rgb(var(--status-mint-border-rgb) / <alpha-value>)",
          text: "rgb(var(--status-mint-text-rgb) / <alpha-value>)",
          icon: "rgb(var(--status-mint-icon-rgb) / <alpha-value>)",
        },
        peach: {
          bg: "rgb(var(--status-peach-bg-rgb) / <alpha-value>)",
          border: "rgb(var(--status-peach-border-rgb) / <alpha-value>)",
          text: "rgb(var(--status-peach-text-rgb) / <alpha-value>)",
          icon: "rgb(var(--status-peach-icon-rgb) / <alpha-value>)",
        },
        berry: {
          bg: "rgb(var(--status-berry-bg-rgb) / <alpha-value>)",
          border: "rgb(var(--status-berry-border-rgb) / <alpha-value>)",
          text: "rgb(var(--status-berry-text-rgb) / <alpha-value>)",
          icon: "rgb(var(--status-berry-icon-rgb) / <alpha-value>)",
        },
        plum: {
          bg: "rgb(var(--status-plum-bg-rgb) / <alpha-value>)",
          border: "rgb(var(--status-plum-border-rgb) / <alpha-value>)",
          text: "rgb(var(--status-plum-text-rgb) / <alpha-value>)",
        },
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.125rem",
        "3xl": "1.5rem",
      },
      boxShadow: {
        "rose-xs": "0 1px 2px rgba(158, 74, 90, 0.06)",
        "rose-sm": "0 4px 16px -2px rgba(158, 74, 90, 0.09), 0 1px 3px rgba(74, 44, 50, 0.04)",
        "rose-md": "0 12px 30px -8px rgba(158, 74, 90, 0.16), 0 2px 8px rgba(74, 44, 50, 0.05)",
        "rose-lg": "0 22px 50px -12px rgba(158, 74, 90, 0.22), 0 4px 14px rgba(74, 44, 50, 0.06)",
        "btn-primary": "0 6px 16px -4px rgba(181, 84, 102, 0.42)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "fade-out": {
          "0%": { opacity: "1" },
          "100%": { opacity: "0" },
        },
        "slide-in-left": {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(0)" },
        },
        "slide-out-left": {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-100%)" },
        },
        "panel-reveal": {
          "0%": { opacity: "0", transform: "translateY(-8px) scale(0.99)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "alert-slide": {
          "0%": { opacity: "0", transform: "translateY(-8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "blob-float-a": {
          "0%, 100%": { transform: "translate3d(0, 0, 0) scale(1)" },
          "50%": { transform: "translate3d(28px, -22px, 0) scale(1.06)" },
        },
        "blob-float-b": {
          "0%, 100%": { transform: "translate3d(0, 0, 0) scale(1)" },
          "50%": { transform: "translate3d(-24px, 20px, 0) scale(1.08)" },
        },
        shimmer: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.42s cubic-bezier(0.22, 1, 0.36, 1) both",
        "fade-in": "fade-in 0.24s ease-out both",
        "fade-out": "fade-out 0.2s ease-in both",
        "slide-in-left": "slide-in-left 0.28s cubic-bezier(0.22, 1, 0.36, 1) both",
        "slide-out-left": "slide-out-left 0.22s ease-in both",
        "panel-reveal": "panel-reveal 0.28s cubic-bezier(0.22, 1, 0.36, 1) both",
        "alert-slide": "alert-slide 0.26s cubic-bezier(0.22, 1, 0.36, 1) both",
        "blob-a": "blob-float-a 14s ease-in-out infinite",
        "blob-b": "blob-float-b 18s ease-in-out infinite",
        shimmer: "shimmer 1.6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;

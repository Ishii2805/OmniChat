/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "monospace"],
      },
      colors: {
        // Deep navy base
        navy: {
          950: "#04070F",
          900: "#070D1A",
          800: "#0A1224",
          700: "#0D1830",
          600: "#11203D",
          500: "#162847",
        },
        // Electric violet accent
        violet: {
          950: "#2E0D6E",
          900: "#3D1590",
          800: "#5521B5",
          700: "#6D28D9",
          600: "#7C3AED",
          500: "#8B5CF6",
          400: "#A78BFA",
          300: "#C4B5FD",
        },
        // Cyan accent
        cyan: {
          600: "#0284C7",
          500: "#0EA5E9",
          400: "#38BDF8",
          300: "#7DD3FC",
        },
        // Glass surfaces
        glass: {
          DEFAULT: "rgba(255,255,255,0.04)",
          border: "rgba(255,255,255,0.08)",
          hover: "rgba(255,255,255,0.07)",
        },
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-mesh":
          "radial-gradient(at 40% 20%, hsla(265,80%,40%,0.15) 0, transparent 50%), radial-gradient(at 80% 0%, hsla(195,80%,40%,0.1) 0, transparent 50%), radial-gradient(at 0% 50%, hsla(265,80%,20%,0.1) 0, transparent 50%)",
      },
      boxShadow: {
        glass: "0 4px 32px 0 rgba(0,0,0,0.4), inset 0 1px 0 0 rgba(255,255,255,0.06)",
        "glow-violet": "0 0 20px 0 rgba(124,58,237,0.3)",
        "glow-cyan": "0 0 20px 0 rgba(6,182,212,0.3)",
        "glow-sm": "0 0 10px 0 rgba(124,58,237,0.2)",
      },
      animation: {
        "fade-in": "fadeIn 0.3s ease-out",
        "slide-up": "slideUp 0.3s ease-out",
        "slide-in-right": "slideInRight 0.3s ease-out",
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "spin-slow": "spin 3s linear infinite",
        shimmer: "shimmer 1.5s infinite",
        "blink": "blink 1s step-end infinite",
      },
      keyframes: {
        fadeIn: { from: { opacity: "0" }, to: { opacity: "1" } },
        slideUp: { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        slideInRight: { from: { opacity: "0", transform: "translateX(20px)" }, to: { opacity: "1", transform: "translateX(0)" } },
        shimmer: { "0%": { backgroundPosition: "-1000px 0" }, "100%": { backgroundPosition: "1000px 0" } },
        blink: { "0%, 100%": { opacity: "1" }, "50%": { opacity: "0" } },
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [],
};

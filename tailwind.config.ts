import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./client/index.html", "./client/src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        card: {
          DEFAULT: "var(--card)",
          foreground: "var(--card-foreground)",
        },
        popover: {
          DEFAULT: "var(--popover)",
          foreground: "var(--popover-foreground)",
        },
        primary: {
          DEFAULT: "var(--primary)",
          foreground: "var(--primary-foreground)",
        },
        secondary: {
          DEFAULT: "var(--secondary)",
          foreground: "var(--secondary-foreground)",
        },
        muted: {
          DEFAULT: "var(--muted)",
          foreground: "var(--muted-foreground)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          foreground: "var(--accent-foreground)",
        },
        destructive: {
          DEFAULT: "var(--destructive)",
          foreground: "var(--destructive-foreground)",
        },
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
        chart: {
          "1": "var(--chart-1)",
          "2": "var(--chart-2)",
          "3": "var(--chart-3)",
          "4": "var(--chart-4)",
          "5": "var(--chart-5)",
        },
        sidebar: {
          DEFAULT: "var(--sidebar-background)",
          foreground: "var(--sidebar-foreground)",
          primary: "var(--sidebar-primary)",
          "primary-foreground": "var(--sidebar-primary-foreground)",
          accent: "var(--sidebar-accent)",
          "accent-foreground": "var(--sidebar-accent-foreground)",
          border: "var(--sidebar-border)",
          ring: "var(--sidebar-ring)",
        },
        // Kenya-specific color palette
        kenya: {
          primary: "var(--kenya-primary)",
          secondary: "var(--kenya-secondary)",
          accent: "var(--kenya-accent)",
          danger: "var(--kenya-danger)",
          warning: "var(--kenya-warning)",
          success: "var(--kenya-success)",
        }
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
        serif: ["var(--font-serif)"],
        mono: ["var(--font-mono)"],
      },
      keyframes: {
        "accordion-down": {
          from: {
            height: "0",
          },
          to: {
            height: "var(--radix-accordion-content-height)",
          },
        },
        "accordion-up": {
          from: {
            height: "var(--radix-accordion-content-height)",
          },
          to: {
            height: "0",
          },
        },
        "fade-in-up": {
          "0%": {
            opacity: "0",
            transform: "translateY(20px)",
          },
          "100%": {
            opacity: "1",
            transform: "translateY(0)",
          },
        },
        "slide-in-right": {
          "0%": {
            opacity: "0",
            transform: "translateX(20px)",
          },
          "100%": {
            opacity: "1",
            transform: "translateX(0)",
          },
        },
        "voice-wave": {
          "0%, 100%": { height: "10px" },
          "50%": { height: "30px" },
        },
        "alert-pulse": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.5" },
        },
        "voice-glow": {
          "0%": {
            boxShadow: "0 0 5px var(--kenya-accent)",
          },
          "100%": {
            boxShadow: "0 0 20px var(--kenya-accent), 0 0 30px var(--kenya-accent)",
          },
        },
        "status-pulse": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.5" },
        },
        "blink": {
          "0%, 50%": { opacity: "1" },
          "51%, 100%": { opacity: "0.3" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in-up": "fade-in-up 0.5s ease-out",
        "slide-in-right": "slide-in-right 0.3s ease-out",
        "voice-wave": "voice-wave 1.5s ease-in-out infinite",
        "alert-pulse": "alert-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "voice-glow": "voice-glow 2s ease-in-out infinite alternate",
        "status-pulse": "status-pulse 2s ease-in-out infinite",
        "blink": "blink 1s ease-in-out infinite",
      },
      backdropFilter: {
        'none': 'none',
        'blur': 'blur(20px)',
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
        '96': '24rem',
      },
      boxShadow: {
        'glow': '0 0 20px rgba(59, 130, 246, 0.5)',
        'glow-lg': '0 0 40px rgba(59, 130, 246, 0.5)',
      },
      gridTemplateColumns: {
        'sidebar': '320px 1fr',
        'dashboard': '320px 1fr 384px',
      },
      maxWidth: {
        '8xl': '88rem',
        '9xl': '96rem',
      },
      zIndex: {
        '60': '60',
        '70': '70',
        '80': '80',
        '90': '90',
        '100': '100',
      }
    },
  },
  plugins: [
    require("tailwindcss-animate"), 
    require("@tailwindcss/typography"),
    // Add custom plugin for Kenya-specific utilities
    function({ addUtilities }: { addUtilities: any }) {
      const newUtilities = {
        '.risk-extreme': {
          color: 'var(--kenya-danger)',
          backgroundColor: 'color-mix(in srgb, var(--kenya-danger) 10%, transparent)',
          borderColor: 'color-mix(in srgb, var(--kenya-danger) 30%, transparent)',
        },
        '.risk-high': {
          color: 'var(--kenya-accent)',
          backgroundColor: 'color-mix(in srgb, var(--kenya-accent) 10%, transparent)',
          borderColor: 'color-mix(in srgb, var(--kenya-accent) 30%, transparent)',
        },
        '.risk-moderate': {
          color: 'var(--kenya-warning)',
          backgroundColor: 'color-mix(in srgb, var(--kenya-warning) 10%, transparent)',
          borderColor: 'color-mix(in srgb, var(--kenya-warning) 30%, transparent)',
        },
        '.risk-low': {
          color: 'var(--kenya-success)',
          backgroundColor: 'color-mix(in srgb, var(--kenya-success) 10%, transparent)',
          borderColor: 'color-mix(in srgb, var(--kenya-success) 30%, transparent)',
        },
        '.voice-active': {
          background: 'linear-gradient(45deg, var(--kenya-accent), color-mix(in srgb, var(--kenya-accent) 80%, transparent))',
          animation: 'voice-glow 2s ease-in-out infinite alternate',
        },
        '.status-live': {
          backgroundColor: 'var(--kenya-success)',
          animation: 'status-pulse 2s ease-in-out infinite',
        },
        '.status-delayed': {
          backgroundColor: 'var(--kenya-warning)',
        },
        '.status-offline': {
          backgroundColor: 'var(--kenya-danger)',
        },
        '.connection-online': {
          color: 'var(--kenya-success)',
        },
        '.connection-offline': {
          color: 'var(--kenya-danger)',
          animation: 'blink 1s ease-in-out infinite',
        },
        '.glassmorphism': {
          backdropFilter: 'blur(8px)',
          backgroundColor: 'rgba(255, 255, 255, 0.1)',
          border: '1px solid rgba(255, 255, 255, 0.2)',
        },
        '.dark .glassmorphism': {
          backgroundColor: 'rgba(0, 0, 0, 0.3)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
        },
      }
      
      addUtilities(newUtilities)
    }
  ],
} satisfies Config;

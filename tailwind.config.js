import daisyui from 'daisyui'

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx,html}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Space Grotesk', 'Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        'cyber-glow': '0 0 15px rgba(16, 185, 129, 0.3)',
        'cyber-glow-heavy': '0 0 25px rgba(16, 185, 129, 0.5)',
      }
    },
  },
  plugins: [daisyui],
  daisyui: {
    themes: ["dark"],
  },
}

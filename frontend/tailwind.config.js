/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        fifa: {
          dark: '#070A0F',      // deep pitch background
          card: '#0E131F',      // glassmorphic dark container
          emerald: '#00CF80',   // primary FIFA action green
          emeraldDark: '#005D3D',
          gold: '#D4AF37',      // accents and ratings
          orange: '#FF8800',    // warning alerts
          red: '#FF3B30',       // critical alerts
          navy: '#182235',      // lighter borders / highlights
        }
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.5s ease-out forwards',
        'slide-in': 'slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'glow-green': 'glowGreen 2s infinite',
        'glow-red': 'glowRed 1.5s infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideIn: {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        glowGreen: {
          '0%, 100%': { boxShadow: '0 0 5px rgba(0, 207, 128, 0.2)' },
          '50%': { boxShadow: '0 0 15px rgba(0, 207, 128, 0.6)' },
        },
        glowRed: {
          '0%, 100%': { boxShadow: '0 0 5px rgba(255, 59, 48, 0.3)' },
          '50%': { boxShadow: '0 0 20px rgba(255, 59, 48, 0.8)' },
        }
      }
    },
  },
  plugins: [],
}

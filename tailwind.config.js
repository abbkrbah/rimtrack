/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        rim: {
          green: '#087A4B',
          greenLight: '#11965B',
          gold: '#F5B400',
          sand: '#E8D1A0',
          sandDark: '#D9B77E',
          sandDeep: '#B88A50',
          night: '#172B3D',
          offWhite: '#FAF8F2'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        soft: '0 4px 20px rgba(23, 43, 61, 0.08)',
        card: '0 8px 32px rgba(23, 43, 61, 0.12)'
      },
      borderRadius: {
        xl2: '1.25rem'
      },
      keyframes: {
        fadeInUp: { '0%': { opacity: 0, transform: 'translateY(12px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
        pulseSoft: { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.6 } }
      },
      animation: {
        fadeInUp: 'fadeInUp 0.5s ease-out both',
        pulseSoft: 'pulseSoft 1.6s ease-in-out infinite'
      }
    }
  },
  plugins: []
};
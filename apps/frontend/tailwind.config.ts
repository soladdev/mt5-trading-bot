import type { Config } from 'tailwindcss';

const config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  prefix: '',
  theme: {
    colors: {
      white: '#FCF3DE',
      black: '#333333',
      primary: '#FEE28F',
      secondary: '#ED5392',
      clear: '#FFFFFF',
      transparent: 'transparent',
    },
    container: {
      center: true,
      padding: '0.5rem',
      screens: {
        '2xl': '1850px',
        xl: '1440px',
        lg: '1100px',
        md: '768px',
        sm: '640px',
      },
    },
    extend: {
      keyframes: {
        pulseOpacity: {
          '0%, 100%': { opacity: '0.4' },
          '50%': { opacity: '0.7' },
        },
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        'pulse-opacity':
          'pulseOpacity 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
} satisfies Config;

export default config;

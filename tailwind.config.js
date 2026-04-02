/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#06091a',
          900: '#09102a',
          800: '#0d1628',
          700: '#111e35',
          600: '#162442',
          500: '#1d2e52',
        },
        raft: {
          leader: '#00e5a0',
          follower: '#4db3ff',
          candidate: '#f5c518',
          failed: '#ff3d5a',
          partition: '#ff9f43',
          committed: '#a78bfa',
        },
      },
      fontFamily: {
        syne: ['Syne', 'sans-serif'],
        jakarta: ['Plus Jakarta Sans', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      keyframes: {
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
        slideUp: { from: { opacity: 0, transform: 'translateY(12px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        pulse2: { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.4 } },
        glow: {
          '0%,100%': { boxShadow: '0 0 4px rgba(0,229,160,0.3)' },
          '50%': { boxShadow: '0 0 16px rgba(0,229,160,0.7)' },
        },
        scanline: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100vh)' },
        },
      },
      animation: {
        fadeIn: 'fadeIn 0.4s ease',
        slideUp: 'slideUp 0.4s ease',
        pulse2: 'pulse2 2s ease-in-out infinite',
        glow: 'glow 2s ease-in-out infinite',
        scanline: 'scanline 6s linear infinite',
      },
    },
  },
  plugins: [],
}

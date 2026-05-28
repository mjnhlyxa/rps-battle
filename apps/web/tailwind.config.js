/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: '#0F0F1A',
        surface: '#1A1A2E',
        'surface-hover': '#252542',
        border: '#2D2D4A',
        primary: '#FF6B35',
        'primary-hover': '#FF8555',
        secondary: '#4ECDC4',
        'text-primary': '#F0F0F5',
        'text-secondary': '#8888AA',
        'text-muted': '#555577',
        success: '#4ADE80',
        error: '#F87171',
        draw: '#FBBF24',
        rock: '#EF4444',
        paper: '#3B82F6',
        scissors: '#A855F7',
      },
      fontFamily: {
        heading: ['Outfit', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      borderRadius: {
        sm: '4px',
        md: '8px',
        lg: '12px',
        xl: '16px',
        full: '9999px',
      },
      boxShadow: {
        sm: '0 1px 4px rgba(0,0,0,0.4)',
        md: '0 4px 16px rgba(0,0,0,0.5)',
        lg: '0 8px 32px rgba(0,0,0,0.6)',
      },
    },
  },
  plugins: [],
}

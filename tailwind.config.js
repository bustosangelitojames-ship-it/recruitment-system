/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f4f9',
          100: '#dbe6f2',
          200: '#bbd0e6',
          300: '#8fb3d4',
          400: '#5c90be',
          500: '#3972a5',
          600: '#285888',
          700: '#1f456e',
          800: '#153663',
          900: '#0B2A5B',
          950: '#061733',
        },
        gold: {
          50: '#fdfbf2',
          100: '#faf4df',
          200: '#f4e5b9',
          300: '#eed18c',
          400: '#e5b85a',
          500: '#C9A227',
          600: '#b1881e',
          700: '#8d681a',
          800: '#73521b',
          900: '#60431a',
        },
      },
    },
  },
  plugins: [],
}

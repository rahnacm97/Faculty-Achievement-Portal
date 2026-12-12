/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        navy: {
          50: '#eef0fa',
          100: '#dce0f5',
          600: '#272372',
          700: '#1d195b',
          800: '#161347',
          900: '#100d36',
        },
      },
    },
  },
  plugins: [],
};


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
          50: '#f0f5fa',
          100: '#dce7f3',
          600: '#164e78',
          700: '#0f3d5e',
          800: '#0b2d47',
          900: '#081f33',
        },
      },
    },
  },
  plugins: [],
};


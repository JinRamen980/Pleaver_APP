/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      // 디자인 토큰(색상·간격)은 Figma 확정 후 여기에 추가
      colors: {},
    },
  },
  plugins: [],
};

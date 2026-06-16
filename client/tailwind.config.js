/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        category: {
          restaurants: "#F5A623",
          shopping: "#1565C0",
          hotels: "#00897B",
          attractions: "#8E24AA",
          transport: "#E65100",
          pharmacies: "#00838F",
        },
      },
    },
  },
  plugins: [],
};

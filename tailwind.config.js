/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
        colors: {
            nanaDark: '#8B5E2E',   // Dark warm brown
            nanaLight: '#D2A157',  // Golden brown
            nanaMid: '#B8743B'     // Mid warm brown (solid option)
      }
    },
  },
  plugins: [],
}

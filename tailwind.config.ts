import type { Config } from 'tailwindcss';

const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: v('bg'), surface: v('surface'), raised: v('raised'), line: v('line'),
        ink: v('ink'), dim: v('dim'), accent: v('accent'),
        yolk: v('yolk'), shout: v('shout'), mint: v('mint'), night: '#1A1145',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque Variable"', 'system-ui', 'sans-serif'],
        sans: ['"Instrument Sans Variable"', 'system-ui', 'sans-serif'],
      },
      borderRadius: { blob: '2rem' },
      keyframes: {
        marquee: { to: { transform: 'translateX(-50%)' } },
        ring: { '0%': { transform: 'scale(.4)', opacity: '.9' }, '100%': { transform: 'scale(2.6)', opacity: '0' } },
        drift: { '0%,100%': { transform: 'translate(0,0) scale(1)' }, '50%': { transform: 'translate(4%,-6%) scale(1.12)' } },
        wobble: { '0%,100%': { transform: 'rotate(-4deg)' }, '50%': { transform: 'rotate(4deg)' } },
      },
      animation: {
        marquee: 'marquee 38s linear infinite',
        ring: 'ring 1.8s cubic-bezier(.2,.7,.2,1) infinite',
        drift: 'drift 16s ease-in-out infinite',
        wobble: 'wobble 2.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
export default config;

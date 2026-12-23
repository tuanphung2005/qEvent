import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// Register the custom font-size tokens from tailwind.config.js. Without this,
// tailwind-merge treats `text-display`/`text-label`/... as text colors and
// keeps the base `text-body` size instead of the requested token.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: ['display', 'title', 'section', 'body', 'label'] }],
      shadow: [{ shadow: ['elevation-card', 'elevation-float'] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

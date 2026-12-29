import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite configuration for LANGOTIAS React + Three.js
export default defineConfig({
  plugins: [react()],
  base: './'
});

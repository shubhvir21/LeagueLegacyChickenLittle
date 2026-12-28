import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative base so the static build can be served from a subpath.
export default defineConfig({ plugins: [react()], base: './' })

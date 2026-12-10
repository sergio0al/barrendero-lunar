import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5180, strictPort: true, host: true }, // puerto fijo; host: también se abre desde otros equipos de la misma wifi (http://IP-del-PC:5180)
})

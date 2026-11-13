import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './', // caminhos relativos: funciona em usuario.github.io/Separador_contracheques/
})

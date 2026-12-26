import { defineCliConfig } from 'sanity/cli'
import proyecto from './proyecto.json'

export default defineCliConfig({
  api: { projectId: proyecto.projectId || 'falta-id', dataset: proyecto.dataset },
  // El panel se publica en https://<studioHost>.sanity.studio
  studioHost: proyecto.studioHost || undefined,
  deployment: { appId: 'm4h9q0goulyvipoclt7ym9bj' },
  // El panel usa las redes, los alérgenos y el icono de la web, que están fuera de studio/
  vite: (config) => ({ ...config, server: { ...config.server, fs: { ...config.server?.fs, allow: ['..'] } } }),
})

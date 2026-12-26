import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { esESLocale } from '@sanity/locale-es-es'
import proyecto from './proyecto.json'
import { UNICOS, estructura } from './estructura'
import { schemaTypes } from './schemas'
import { Barra, panel } from './panel/herramienta'
import icono from '../public/icono-180.png?inline'

const FIJOS = new Set<string>(UNICOS)
const ACCIONES = new Set(['publish', 'discardChanges', 'restore'])

export default defineConfig({
  name: 'kebabhouse',
  title: 'Kebab House · Panel',
  icon: () => <img src={icono} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />,
  projectId: proyecto.projectId || 'falta-id',
  dataset: proyecto.dataset,
  plugins: [structureTool({ title: 'Modo avanzado', structure: estructura }), esESLocale()],
  // El panel con la cara de la web es lo primero que se abre; el editor de Sanity queda detrás, como «modo avanzado»
  tools: (otras) => [panel, ...otras],
  studio: { components: { navbar: Barra } },
  // Fuera lo que no van a usar
  releases: { enabled: false },
  scheduledDrafts: { enabled: false },
  tasks: { enabled: false },
  announcements: { enabled: false },
  schema: { types: schemaTypes, templates: (t) => t.filter(({ schemaType }) => !FIJOS.has(schemaType)) },
  document: {
    // Las pantallas fijas ni se borran ni se duplican
    actions: (a, { schemaType }) => (FIJOS.has(schemaType) ? a.filter(({ action }) => action && ACCIONES.has(action)) : a),
    newDocumentOptions: (o, { creationContext }) => (creationContext.type === 'global' ? o.filter(({ templateId }) => !FIJOS.has(templateId)) : o),
  },
})

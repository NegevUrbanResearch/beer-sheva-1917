import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import { miniaturePlan } from './src/miniature/plan.ts'
import { historicalYears } from './src/eraColors.ts'

function miniature(): Plugin {
  const moduleId = 'virtual:miniature'
  return {
    name: 'miniature',
    resolveId(id) {
      if (id === moduleId) return '\0' + id
    },
    load(id) {
      if (id !== '\0' + moduleId) return
      const plans = historicalYears.map(year => {
        const file = resolve('public/eras', year, 'world.json')
        this.addWatchFile(file)
        return miniaturePlan(JSON.parse(readFileSync(file, 'utf8')))
      })
      return 'export const worlds = ' + JSON.stringify(plans)
    },
  }
}

export default defineConfig({
  plugins: [miniature()],
  worker: { plugins: () => [miniature()] },
})

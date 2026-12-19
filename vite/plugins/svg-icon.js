import fs from 'node:fs'
import path from 'node:path'

const virtualId = 'virtual:svg-icons-register'
const resolvedId = '\0' + virtualId

function collectSvgFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const fullPath = path.join(dir, entry.name)
    return entry.isDirectory() ? collectSvgFiles(fullPath) : (/\.svg$/i.test(entry.name) ? [fullPath] : [])
  })
}

function toSymbol(svg, id) {
  const viewBox = svg.match(/\bviewBox=["']([^"']+)["']/i)?.[1]
  const width = svg.match(/\bwidth=["']([^"']+)["']/i)?.[1]
  const height = svg.match(/\bheight=["']([^"']+)["']/i)?.[1]
  const fallbackViewBox = width && height && /^\d+(\.\d+)?$/.test(width) && /^\d+(\.\d+)?$/.test(height)
    ? `0 0 ${width} ${height}` : '0 0 1024 1024'
  const content = svg
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!doctype[\s\S]*?>/gi, '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(["']).*?\1/gi, '')
    .replace(/^[\s\S]*?<svg\b[^>]*>/i, '')
    .replace(/<\/svg>\s*$/i, '')
  return `<symbol id="${id}" viewBox="${viewBox || fallbackViewBox}">${content}</symbol>`
}

/**
 * Build the local SVG sprite without svg-baker. The previous third-party plugin
 * pulled in abandoned parsers with known DoS/path traversal advisories.
 */
export default function createSvgIcon() {
  const iconDir = path.resolve(process.cwd(), 'src/assets/icons/svg')
  return {
    name: 'warrior-safe-svg-sprite',
    resolveId(id) {
      if (id === virtualId) return resolvedId
    },
    load(id) {
      if (id !== resolvedId) return
      const symbols = collectSvgFiles(iconDir).sort().map(file => {
        const name = path.relative(iconDir, file).replace(/\\/g, '/').replace(/\.svg$/i, '').replace(/\//g, '-')
        return toSymbol(fs.readFileSync(file, 'utf8'), `icon-${name}`)
      }).join('')
      const sprite = `<svg aria-hidden="true" id="__warrior_svg_sprite__" style="position:absolute;width:0;height:0;overflow:hidden">${symbols}</svg>`
      return `const sprite=${JSON.stringify(sprite)};if(typeof document!=="undefined"&&!document.getElementById("__warrior_svg_sprite__")){document.body.insertAdjacentHTML("afterbegin",sprite)};export default sprite;`
    }
  }
}

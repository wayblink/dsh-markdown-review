import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'

const manifest = JSON.parse(await readFile(new URL('./package.json', import.meta.url), 'utf8'))
const result = await build({ entryPoints: ['src/client.jsx'], bundle: true, write: false, format: 'cjs', platform: 'browser', target: 'es2022', supported: { 'template-literal': false }, external: ['react'], loader: { '.css': 'text' }, minify: true, define: { 'process.env.NODE_ENV': '"production"' } })
const code = result.outputFiles[0].text
const licenseStart = code.lastIndexOf('\n/*! Bundled license information:')
// Normalize only esbuild's trailing license comment, preserving runtime strings.
const normalized = licenseStart < 0 ? code : code.slice(0, licenseStart) + code.slice(licenseStart).replace(/[ \t]+(?=\n)/g, '')
const source = `window.__ModuleLoader__.load({id:${JSON.stringify(manifest.name)},factory(require){const module={exports:{}};const exports=module.exports;\n${normalized}\nreturn module.exports;}});\n`
await writeFile(new URL('./client.js', import.meta.url), source)
console.log(`Built ${manifest.name} client.js: ${Buffer.byteLength(source).toLocaleString()} bytes`)

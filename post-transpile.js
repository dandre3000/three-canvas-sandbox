import { readFileSync, writeFileSync, unlinkSync } from 'node:fs'

const indexJSURL = new URL('./build/index.js', import.meta.url)
const indexJSCode = readFileSync(indexJSURL).toString('utf8')
const indexTSURL = new URL('./src/index.ts', import.meta.url)
const indexTSCode = readFileSync(indexTSURL).toString('utf8')

writeFileSync(indexJSURL, indexJSCode.replaceAll('worker.ts', 'worker.js'))
writeFileSync(indexTSURL, indexTSCode.replaceAll('.html', '.html?raw'))
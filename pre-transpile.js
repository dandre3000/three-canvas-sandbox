import { readFileSync, writeFileSync, unlinkSync } from 'node:fs'

const indexURL = new URL('./src/index.ts', import.meta.url)
const indexCode = readFileSync(indexURL).toString('utf8')

writeFileSync(indexURL, indexCode.replaceAll('.html?raw', '.html'))
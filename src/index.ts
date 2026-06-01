import { RestrictedGlobalProxy, SandboxPort } from '@dandre3000/sandbox'
import { isMainThread } from '@dandre3000/environment/browser.js'
import type * as three from 'three'
import ThreeCanvasSandboxHTML from './canvasContainer.html?raw' with { type: 'text/html' }

export type ThreeCanvasSandboxContext = RestrictedGlobalProxy & {
    global: ThreeCanvasSandboxContext
    globalThis: ThreeCanvasSandboxContext
    getFPS: () => number
    renderer: Omit<three.WebGLRenderer,
        'dispose'
        | 'domElement'
    > & {
        domElement: OffscreenCanvas
    }
    three: Omit<typeof three,
        'Audio'
        | 'AudioAnalyser'
        | 'AudioContext'
        | 'AudioListener'
        | 'AudioLoader'
        | 'PositionalAudio'
        | 'WebGLRenderer'
    >
}

if (!isMainThread) throw new Error('This module only works in the main thread.')

const resolutionX = 320
const resolutionY = 180
const workerURL = new URL('./worker.ts', import.meta.url)
const registry = new FinalizationRegistry((worker: Worker) => worker.terminate())

/** Three.js OffscreenCanvas renderer in a worker sandbox. */
export class ThreeCanvasSandbox extends SandboxPort {
    #canvas: HTMLCanvasElement
    canvasContainer: HTMLDivElement

    constructor () {
        const worker = new Worker(workerURL, { type: 'module' })

        super(worker)

        this.canvasContainer = document.createElement('div')
        const root = this.canvasContainer.attachShadow({ mode: 'closed' })
        root.innerHTML = `${ThreeCanvasSandboxHTML}`

        this.#canvas = root.querySelector('canvas') as HTMLCanvasElement
        this.#canvas.width = resolutionX
        this.#canvas.height = resolutionY

        const offscreenCanvas = this.#canvas.transferControlToOffscreen()
        worker.postMessage(offscreenCanvas, [offscreenCanvas])

        registry.register(this.canvasContainer, worker)
    }

    get minCanvasWidth () { return this.#canvas.style.minWidth }
    set minCanvasWidth (width) {
        this.#canvas.style.minWidth = `${String(width)}px`
    }

    get minCanvasHeight () { return this.#canvas.style.minHeight }
    set minCanvasHeight (height) {
        this.#canvas.style.minHeight = `${String(height)}px`
    }

    getCanvasWidth () { return this.#canvas.style.width }

    getCanvasHeight () { return this.#canvas.style.height }
}
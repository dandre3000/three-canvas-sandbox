import { RestrictedGlobalProxy, SandboxPort } from '@dandre3000/sandbox'
import { isMainThread } from '@dandre3000/environment/browser.js'
import type * as three from 'three'
import ThreeCanvasSandboxHTML from './canvasContainer.html?raw' with { type: 'text/html' }

export type ThreeCanvasSandboxContext = RestrictedGlobalProxy & {
    global: ThreeCanvasSandboxContext
    globalThis: ThreeCanvasSandboxContext
    renderer: Omit<three.WebGLRenderer,
        'dispose'
        | 'domElement'
        | 'setSize'
    >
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

const workerURL = new URL('./worker.ts', import.meta.url)
const registry = new FinalizationRegistry((worker: Worker) => worker.terminate())

/** Three.js OffscreenCanvas renderer in a worker sandbox. */
export class ThreeCanvasSandbox extends SandboxPort {
    #minCanvasWidth = 160
    #minCanvasHeight = 90
    #canvas: HTMLCanvasElement
    #worker: Worker
    canvasContainer: HTMLDivElement

    constructor () {
        const worker = new Worker(workerURL, { type: 'module' })

        super(worker)
        this.#worker = worker

        this.canvasContainer = document.createElement('div')
        const root = this.canvasContainer.attachShadow({ mode: 'closed' })
        root.innerHTML = `${ThreeCanvasSandboxHTML}`

        this.#canvas = root.querySelector('canvas') as HTMLCanvasElement
        this.#canvas.width = 320
        this.#canvas.height = 180

        const offscreenCanvas = this.#canvas.transferControlToOffscreen()
        worker.postMessage(offscreenCanvas, [offscreenCanvas])

        registry.register(this.canvasContainer, worker)
    }

    get minCanvasWidth () { return this.#minCanvasWidth }
    set minCanvasWidth (width) {
        this.#minCanvasWidth = width
        this.#canvas.style.minWidth = `${width}px`
    }

    get minCanvasHeight () { return this.#minCanvasHeight }
    set minCanvasHeight (height) {
        this.#minCanvasHeight = height
        this.#canvas.style.minHeight = `${height}px`
    }

    get resolutionX () { return this.#canvas.width }
    set resolutionX (width) {
        this.#worker.postMessage({ width })
    }

    get resolutionY () { return this.#canvas.height }
    set resolutionY (height) {
        this.#worker.postMessage({ height })
    }
}
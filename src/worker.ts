import * as three from 'three'
import { SandboxPort } from '@dandre3000/sandbox'
import { ThreeCanvasSandboxContext } from './index.ts'

addEventListener('message', (event: MessageEvent<OffscreenCanvas>) => {
    const canvas = event.data
    const renderer = new three.WebGLRenderer({ canvas })

    const rendererProxyHandler: ProxyHandler<ThreeCanvasSandboxContext['renderer']> & {
        dispose: undefined
    } = {
        get: (target, key) => key in rendererProxyHandler
                ? (rendererProxyHandler as any)[key]
                : (target as any)[key],
        set: (target, key, value) => {
            key in rendererProxyHandler
                ? (rendererProxyHandler as any)[key] = value
                : (target as any)[key] = value

            return true
        },
        getPrototypeOf: () => Object,

        dispose: undefined
    }

    const rendererProxy = new Proxy<ThreeCanvasSandboxContext['renderer']>(renderer as any, rendererProxyHandler)

    const threeProxy: ThreeCanvasSandboxContext['three'] = { ...three }
    delete (threeProxy as any).Audio
    delete (threeProxy as any).AudioAnalyser
    delete (threeProxy as any).AudioContext
    delete (threeProxy as any).AudioListener
    delete (threeProxy as any).AudioLoader
    delete (threeProxy as any).PositionalAudio
    delete (threeProxy as any).WebGLRenderer

    let lastFrameTime = NaN
    let frameTimesMaxLength = 60
    let fps = 0
    const frameTimes: number[] = []

    // fps moving average
    const calculateFPS: FrameRequestCallback = time => {
        const dt = time - lastFrameTime
        lastFrameTime = time

        if (!dt) return requestAnimationFrame(calculateFPS)

        frameTimes.push(dt)

        if (frameTimes.length === frameTimesMaxLength) {
            let sum = 0

            for (let i = 0; i < frameTimes.length; i++) {
                sum += frameTimes[i]
            }

            fps = (frameTimesMaxLength * 1000) / sum
            frameTimesMaxLength = Math.floor(fps) // lower fps means less samples
        }

        while (frameTimes.length > frameTimesMaxLength) {
            frameTimes.shift()
        }

        requestAnimationFrame(calculateFPS)
    }

    requestAnimationFrame(calculateFPS)

    const port = new SandboxPort(globalThis)
    ;(port.context as ThreeCanvasSandboxContext).getFPS = () => fps
    ;(port.context as ThreeCanvasSandboxContext).renderer = rendererProxy
    ;(port.context as ThreeCanvasSandboxContext).three = threeProxy // port.context.three = three does not work
    ;(globalThis as any).port = port // prevent gc

    postMessage(true)
}, { capture: true, once: true })
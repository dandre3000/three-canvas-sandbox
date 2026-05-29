import * as three from 'three'
import { SandboxPort } from '@dandre3000/sandbox'
import { ThreeCanvasSandboxContext } from './index.ts'

addEventListener('message', (event: MessageEvent<OffscreenCanvas>) => {
    const canvas = event.data
    const renderer = new three.WebGLRenderer({ canvas })

    const rendererProxyHandler: ProxyHandler<ThreeCanvasSandboxContext['renderer']> & {
        dispose: undefined
        domElement: undefined
        setSize: undefined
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

        dispose: undefined,
        domElement: undefined,
        setSize: undefined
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

    addEventListener('message', _event => {
        let { width, height } = renderer.domElement

        if (_event.data?.width !== undefined)
            width = _event.data.width
        if (_event.data?.height !== undefined)
            height = _event.data.height

        renderer.setSize(width, height, false)
    })

    const port = new SandboxPort(globalThis)
    ;(port.context as ThreeCanvasSandboxContext).renderer = rendererProxy
    ;(port.context as ThreeCanvasSandboxContext).three = threeProxy // port.context.three = three does not work
    ;(globalThis as any).port = port

    postMessage(true)
}, { capture: true, once: true })
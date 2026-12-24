'use client'
import './index.css'
import { useEffect, useRef, useState } from 'react'

const BACKGROUND_IMAGE = '/background.webp'

// RaindropFX 配置：水珠在模糊的背景上折射、滑动并汇聚，模拟玻璃上的真实雨滴
const RAINDROP_OPTIONS = {
  background: BACKGROUND_IMAGE,

  // 雨滴模拟：少量、小颗的水珠，长时间停留也不会铺满玻璃
  spawnInterval: [0.18, 0.5],
  spawnSize: [35, 80],
  spawnLimit: 260,
  gravity: 2000,
  slipRate: 0.08,
  motionInterval: [0.35, 0.9],
  xShifting: [0, 0.08],
  colliderSize: 1,
  trailDropDensity: 0.2,
  trailDropSize: [0.3, 0.5],
  trailDistance: [20, 30],
  trailSpread: 0.6,
  initialSpread: 0.5,
  shrinkRate: 0.01,
  velocitySpread: 0.3,
  evaporate: 12,

  // 渲染：整体磨砂 + 水珠折射与高光
  backgroundBlurSteps: 3,
  backgroundWrapMode: 'clamp',
  // 关闭随时间累积的水雾层，避免久置后整块玻璃发白发雾
  mist: false,
  dropletsPerSeconds: 120,
  dropletSize: [5, 16],
  smoothRaindrop: [0.94, 0.99],
  refractBase: 0.35,
  refractScale: 0.65,
  raindropCompose: 'smoother',
  raindropLightPos: [-1, 1, 2, 0],
  raindropDiffuseLight: [0.2, 0.24, 0.3],
  raindropShadowOffset: 0.75,
  raindropEraserSize: [0.93, 1],
  raindropSpecularLight: [0.55, 0.65, 0.8],
  raindropSpecularShininess: 256,
  raindropLightBump: 0.85,
}

export default function Background() {
  const canvasRef = useRef(null)
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    // 尊重系统的“减少动态效果”设置：直接展示静态毛玻璃背景
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) return

    let cancelled = false
    let raindropFx = null
    let resizeFrame = 0

    // raindrop-fx 只提供 stop()，不同版本可能暴露 stop/destroy，统一兜底，避免卸载时抛错导致路由跳转崩溃
    const stopInstance = (instance) => {
      if (!instance) return
      try {
        if (typeof instance.stop === 'function') {
          instance.stop()
        } else if (typeof instance.destroy === 'function') {
          instance.destroy()
        }
      } catch (error) {
        // 销毁特效失败不应影响路由跳转或页面卸载
        console.warn('[Background] 雨滴特效销毁失败。', error)
      }
    }

    const disposeRaindropFx = () => {
      const instance = raindropFx
      raindropFx = null
      stopInstance(instance)
    }

    const getCanvasSize = () => {
      const rect = canvas.getBoundingClientRect()
      return {
        width: Math.max(1, Math.round(rect.width)),
        height: Math.max(1, Math.round(rect.height)),
      }
    }

    const handleResize = () => {
      cancelAnimationFrame(resizeFrame)
      resizeFrame = requestAnimationFrame(() => {
        if (cancelled || !raindropFx) return
        const { width, height } = getCanvasSize()
        raindropFx.resize(width, height)
      })
    }

    const setup = async () => {
      try {
        // 库依赖 WebGL2，动态引入可避免服务端渲染阶段访问浏览器 API
        const raindropModule = await import('raindrop-fx')
        if (cancelled) return

        const RaindropFX = raindropModule.default || raindropModule
        const { width, height } = getCanvasSize()
        canvas.width = width
        canvas.height = height

        const instance = new RaindropFX({
          ...RAINDROP_OPTIONS,
          canvas,
          width,
          height,
        })
        raindropFx = instance

        await instance.start()
        if (cancelled) {
          // 若在 start() 加载资源期间已卸载，start() 仍会挂上动画帧，这里必须再停一次
          stopInstance(instance)
          if (raindropFx === instance) raindropFx = null
          return
        }

        setIsReady(true)
        window.addEventListener('resize', handleResize)
      } catch (error) {
        // 浏览器不支持 WebGL2 或初始化失败时，保留底层静态毛玻璃背景
        console.warn('[Background] 雨滴特效初始化失败，已回退为静态毛玻璃背景。', error)
        if (!cancelled) {
          disposeRaindropFx()
        }
      }
    }

    setup()

    return () => {
      cancelled = true
      window.removeEventListener('resize', handleResize)
      cancelAnimationFrame(resizeFrame)
      disposeRaindropFx()
    }
  }, [])

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#0b1626]">
      {/* 静态毛玻璃底层：首屏加载中与不支持 WebGL2 时的回退 */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 scale-110 bg-[url('/background.webp')] bg-cover bg-center bg-no-repeat" />
        <div className="static-frost absolute inset-0" />
      </div>

      {/* WebGL2 拟真雨滴层 */}
      <canvas
        ref={canvasRef}
        className={`raindrop-canvas absolute inset-0 h-full w-full transition-opacity duration-1000 ${
          isReady ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* 玻璃反光与暗角 */}
      <div className="rain-glass-overlay absolute inset-0" />
    </div>
  )
}

import { Link } from '@tanstack/react-router'
import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { ComponentType } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useStore } from '@/components/storefront'
import type { CakeInteraction } from './cake/CakeScene'
import { canUseWebGL, detectCakeQuality, type CakeQuality } from './cake/quality'

type CanvasProps = {
  quality: CakeQuality
  progress: { current: number }
  interaction: { current: CakeInteraction }
  onFinale: () => void
  onReady: () => void
}

export function HeroCakeExperience() {
  const { settings: s } = useStore()
  const [mounted, setMounted] = useState(false)
  const [quality, setQuality] = useState<CakeQuality | null>(null)
  const [CanvasView, setCanvasView] = useState<ComponentType<CanvasProps> | null>(null)
  const [finale, setFinale] = useState(false)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [chapter, setChapter] = useState('THE STUDIO')
  const heroRef = useRef<HTMLElement>(null)
  const progress = useRef(0)
  const interaction = useRef<CakeInteraction>({ drag: 0, dragging: false, hover: 0 })

  useEffect(() => {
    setMounted(true)
    const next = detectCakeQuality()
    setQuality(next)
    if (next.reducedMotion || !canUseWebGL()) {
      setFailed(!canUseWebGL())
      setFinale(true)
      setReady(true)
      progress.current = 1
      return
    }
    let cancelled = false
    if (!import.meta.env.SSR) {
      import('./cake/CakeCanvas')
        .then((mod) => {
          if (!cancelled) setCanvasView(() => mod.default)
        })
        .catch(() => {
          if (!cancelled) {
            setFailed(true)
            setFinale(true)
            setReady(true)
            progress.current = 1
          }
        })
    }
    return () => {
      cancelled = true
    }
  }, [])

  const onFinale = useCallback(() => setFinale(true), [])
  const onReady = useCallback(() => setReady(true), [])

  useEffect(() => {
    if (!mounted || !quality || quality.reducedMotion || failed || !heroRef.current) return
    gsap.registerPlugin(ScrollTrigger)
    const trigger = ScrollTrigger.create({
      trigger: heroRef.current,
      start: () => {
        const header = document.querySelector('.site-header')
        const offset = header instanceof HTMLElement ? Math.round(header.getBoundingClientRect().height) : 84
        return `top top+=${offset}`
      },
      invalidateOnRefresh: true,
      end: quality.mobile ? '+=220%' : '+=340%',
      pin: true,
      scrub: 0.7,
      anticipatePin: 1,
      onUpdate: (self) => {
        progress.current = self.progress
        if (self.progress < 0.18) setChapter('THE STUDIO')
        else if (self.progress < 0.42) setChapter('THE LAYERS')
        else if (self.progress < 0.72) setChapter('THE CREAM')
        else if (self.progress < 0.9) setChapter('THE FINISH')
        else setChapter('THE SIGNATURE')
      },
    })
    return () => {
      trigger.kill()
    }
  }, [failed, mounted, quality])

  const showCanvas = Boolean(mounted && quality && CanvasView && !failed && canUseWebGL())
  const showFallback = !showCanvas

  return (
    <section ref={heroRef} className={`hero-cinema ${finale ? 'is-finale' : 'is-playing'}`} aria-label="Signature White Forest cake">
      <p className="hero-cinema-ghost" aria-hidden="true">CAKE</p>
      <div className="hero-cinema-stage">
        {showCanvas && quality && CanvasView ? (
          <CanvasView quality={quality} progress={progress} interaction={interaction} onFinale={onFinale} onReady={onReady} />
        ) : null}
        {showFallback && (
          <div className="hero-cinema-fallback">
            <img src={s.heroImage} alt="White Forest cake with fresh strawberries, delicate whipped cream and white chocolate curls" width={900} height={900} fetchPriority="high" />
          </div>
        )}
        {!ready && showCanvas && (
          <div className="hero-cinema-loading" role="status">Preparing the cake</div>
        )}
      </div>

      <div className="hero-cinema-copy is-visible">
        <span className="eyebrow">{s.heroEyebrow}</span>
        <h1>Every Layer Holds a Little Magic.</h1>
        <p className="hero-cinema-support">Crafted with love. Created to be remembered.</p>
        <div className="hero-cinema-ctas">
          <Link to="/menu" className="button">ORDER NOW <ArrowUpRight size={16} /></Link>
          <Link to="/menu" className="button button-outline">EXPLORE OUR CAKES <ArrowUpRight size={16} /></Link>
        </div>
        <p className="hero-cinema-hint">Drag to turn the cake</p>
      </div>

      <div className="hero-cinema-bottom">
        <a href="#cake-collection" className="scroll-note"><ArrowDown size={14} /> SCROLL TO ASSEMBLE</a>
        <span>{chapter}</span>
      </div>
    </section>
  )
}

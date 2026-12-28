import { Link } from '@tanstack/react-router'
import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import type { ComponentType } from 'react'
import { useStore } from '@/components/storefront'
import { canUseWebGL, detectCakeQuality, type CakeQuality } from './cake/quality'

type CanvasProps = {
  quality: CakeQuality
  replayToken: number
  onChapter?: (label: string) => void
  onComplete?: () => void
  onReady: () => void
}

export function HeroCakeExperience() {
  const { settings: s } = useStore()
  const [mounted, setMounted] = useState(false)
  const [quality, setQuality] = useState<CakeQuality | null>(null)
  const [CanvasView, setCanvasView] = useState<ComponentType<CanvasProps> | null>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [complete, setComplete] = useState(false)
  const [replayToken] = useState(0)
  const [chapter, setChapter] = useState('THE PLATE')

  useEffect(() => {
    setMounted(true)
    const next = detectCakeQuality()
    setQuality(next)
    if (!canUseWebGL()) {
      setFailed(true)
      setComplete(true)
      setReady(true)
      setChapter('THE SIGNATURE')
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
            setComplete(true)
            setReady(true)
            setChapter('THE SIGNATURE')
          }
        })
    }
    return () => {
      cancelled = true
    }
  }, [])

  const onReady = useCallback(() => setReady(true), [])
  const onComplete = useCallback(() => setComplete(true), [])
  const onChapter = useCallback((label: string) => setChapter(label), [])

  const showCanvas = Boolean(mounted && quality && CanvasView && !failed)
  const showFallback = failed

  return (
    <section
      className={`hero-cinema ${complete ? 'is-finale' : 'is-playing'}`}
      aria-label="Cute 3D white and rose cherry cake"
    >
      <div className="hero-cinema-stage">
        {showCanvas && quality && CanvasView ? (
          <CanvasView
            quality={quality}
            replayToken={replayToken}
            onChapter={onChapter}
            onComplete={onComplete}
            onReady={onReady}
          />
        ) : null}
        {showFallback && (
          <div className="hero-cinema-fallback">
            <img
              src={s.heroImage}
              alt="White and pink cherry cake"
              width={900}
              height={900}
            />
          </div>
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
      </div>

      <div className="hero-cinema-bottom">
        <a href="#cake-collection" className="scroll-note"><ArrowDown size={14} /> SCROLL TO EXPLORE</a>
        <span>{chapter}</span>
      </div>
    </section>
  )
}

import { Link } from '@tanstack/react-router'
import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { useStore } from '@/components/storefront'

export function HeroCakeExperience() {
  const { settings: s } = useStore()

  return (
    <section className="hero-cinema is-finale" aria-label="Signature White Forest cake">
      <p className="hero-cinema-ghost" aria-hidden="true">
        CAKE
      </p>
      <div className="hero-cinema-stage">
        <div className="hero-cinema-fallback">
          <img
            src={s.heroImage}
            alt="White Forest cake with fresh strawberries, delicate whipped cream and white chocolate curls"
            width={900}
            height={900}
            fetchPriority="high"
          />
        </div>
      </div>

      <div className="hero-cinema-copy is-visible">
        <span className="eyebrow">{s.heroEyebrow}</span>
        <h1>Every Layer Holds a Little Magic.</h1>
        <p className="hero-cinema-support">Crafted with love. Created to be remembered.</p>
        <div className="hero-cinema-ctas">
          <Link to="/menu" className="button">
            ORDER NOW <ArrowUpRight size={16} />
          </Link>
          <Link to="/menu" className="button button-outline">
            EXPLORE OUR CAKES <ArrowUpRight size={16} />
          </Link>
        </div>
        <p className="hero-cinema-hint">Fresh from the EATME studio</p>
      </div>

      <div className="hero-cinema-bottom">
        <a href="#cake-collection" className="scroll-note">
          <ArrowDown size={14} /> SCROLL TO EXPLORE
        </a>
        <span>THE SIGNATURE</span>
      </div>
    </section>
  )
}

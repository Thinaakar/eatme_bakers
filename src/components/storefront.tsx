import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
import { ArrowRight, Search, Menu as MenuIcon, ArrowUpRight } from 'lucide-react'
import { getStore } from '@/server/store'
import { money } from '@/lib/bakery'
import type { Product } from '@/db/schema'
import { Modal } from '@/components/ui'

export type Store = Awaited<ReturnType<typeof getStore>>
const StoreContext = createContext<Store | null>(null)

export function useStore() {
  const store = useContext(StoreContext)
  if (!store) throw new Error('Store unavailable.')
  return store
}

export function Storefront({ store, children }: { store: Store; children: ReactNode }) {
  const [mobile, setMobile] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const path = useRouterState({ select: state => state.location.pathname })

  useEffect(() => {
    const scroll = () => setScrolled(window.scrollY > 24)
    scroll()
    window.addEventListener('scroll', scroll, { passive: true })
    return () => window.removeEventListener('scroll', scroll)
  }, [])

  useEffect(() => setMobile(false), [path])

  const config = store.settings

  return (
    <StoreContext.Provider value={store}>
      <div className="announcement">
        <span>{config.announcementLead}</span>
        <span className="hidden sm:block">{config.announcement}</span>
      </div>
      <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
        <Link to="/" className="brand" aria-label={`${config.businessName} home`}>
          <img src={config.logo} alt={`${config.businessName} bakery logo`} className="brand-mark" />
          <span>
            <span className="brand-name">{config.businessName}</span>
            <span className="brand-sub">{config.descriptor}</span>
          </span>
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          <Link to="/" activeProps={{ className: 'nav-active' }}>Home</Link>
          <Link to="/" hash="our-story">Our Story</Link>
          <Link to="/menu" activeProps={{ className: 'nav-active' }}>Default Cakes</Link>
          <Link to="/custom-cakes" activeProps={{ className: 'nav-active' }}>Customized Cakes</Link>
          <Link to="/snacks" activeProps={{ className: 'nav-active' }}>Snacks</Link>
          <Link to="/contact" activeProps={{ className: 'nav-active' }}>Contact</Link>
        </nav>
        <div className="header-actions">
          <Link to="/menu" search={{ focus: true }} className="icon-button" aria-label="Search our menu">
            <Search size={19} strokeWidth={1.5} />
          </Link>
          <Link className="button button-small hidden lg:inline-flex" to="/menu">
            ORDER NOW <ArrowUpRight size={14} />
          </Link>
          <button className="icon-button lg:hidden" aria-label="Open navigation" onClick={() => setMobile(true)}>
            <MenuIcon size={23} />
          </button>
        </div>
      </header>
      {mobile && (
        <Modal title={`Explore ${config.businessName}`} onClose={() => setMobile(false)} className="mobile-menu">
          <nav aria-label="Mobile navigation">
            <Link to="/">Home</Link>
            <Link to="/" hash="our-story" onClick={() => setMobile(false)}>Our Story</Link>
            <Link to="/menu">Default Cakes</Link>
            <Link to="/custom-cakes">Customized Cakes</Link>
            <Link to="/snacks" onClick={() => setMobile(false)}>Snacks</Link>
            <Link to="/contact">Contact</Link>
          </nav>
        </Modal>
      )}
      {children}
      <footer className="footer">
        <div className="footer-top">
          <div>
            <Link to="/" className="footer-brand flex items-center gap-3">
              <img
                src={config.logo}
                alt={`${config.businessName} bakery logo`}
                width={46}
                height={46}
                className="rounded-full object-cover"
              />
              <span>
                <span className="footer-brand-name">{config.businessName}</span>
                <span className="brand-sub">{config.descriptor}</span>
              </span>
            </Link>
            <p className="font-display text-2xl mt-3">{config.footerStatement}</p>
          </div>
          <div>
            <p className="eyebrow mb-5">EXPLORE</p>
            <Link to="/menu">Default Cakes</Link>
            <Link to="/custom-cakes">Made just for you</Link>
            <Link to="/snacks">Snacks</Link>
            <Link to="/" hash="our-story">Our story</Link>
          </div>
          <div>
            <p className="eyebrow mb-5">LET'S CELEBRATE</p>
            <Link to="/contact">Get in touch <ArrowUpRight size={13} className="inline" /></Link>
            {config.phone && <a href={`tel:${config.phone}`}>{config.phone}</a>}
            {config.whatsapp && (
              <a href={`https://wa.me/${config.whatsapp}`} target="_blank" rel="noreferrer">
                WhatsApp ↗
              </a>
            )}
            {config.address && <p className="text-[10px] leading-relaxed mt-3 max-w-[240px]">{config.address}</p>}
            {config.instagram && (
              <a href={config.instagram} target="_blank" rel="noreferrer">
                Instagram ↗
              </a>
            )}
            {config.facebook && (
              <a href={config.facebook} target="_blank" rel="noreferrer">
                Facebook ↗
              </a>
            )}
          </div>
          <div className="footer-note">
            <span className="gold-star">✳</span>
            <p>
              THE ART OF
              <br />
              SWEET PERFECTION.
            </p>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© {config.businessName}. Crafted with care.</p>
          <p>Every Layer Tells a Story.</p>
        </div>
      </footer>
    </StoreContext.Provider>
  )
}

export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  return (
    <article className="product-card">
      <Link to="/product/$slug" params={{ slug: product.slug }} className="product-image">
        <img src={product.image} alt={product.name} loading="lazy" />
        <span className="product-tag">
          {product.seasonal ? 'SEASONAL FAVOURITE' : product.bestseller ? 'THE MOST LOVED' : 'CRAFTED WITH CARE'}
        </span>
        <span className="product-image-cta">
          <ArrowUpRight size={20} />
        </span>
      </Link>
      <div className="product-meta">
        <span className="eyebrow">{product.kind === 'snacks' ? 'A LITTLE INDULGENCE' : 'SIGNATURE COLLECTION'}</span>
        <span className="product-index">{String(index + 1).padStart(2, '0')}</span>
      </div>
      <h3>
        <Link to="/product/$slug" params={{ slug: product.slug }}>
          {product.name}
        </Link>
      </h3>
      <p>{product.description}</p>
      <div className="product-bottom">
        <span>
          From <strong>{money(Math.min(...product.variants.map(v => v.price)))}</strong>
        </span>
        <Link to="/product/$slug" params={{ slug: product.slug }} className="text-link">
          {product.available ? 'EXPLORE' : 'UNAVAILABLE'} <ArrowRight size={14} />
        </Link>
      </div>
    </article>
  )
}

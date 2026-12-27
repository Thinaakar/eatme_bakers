import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { useStore, ProductCard } from '@/components/storefront'
import { HeroCakeExperience } from '@/components/hero/HeroCakeExperience'
import { CakeCollection } from '@/components/CakeCollection'
import { money } from '@/lib/bakery'

export const Route = createFileRoute('/')({ component: Home })
function Home() {
  const { settings: s, products } = useStore()
  const featured = products.filter(p => p.featured).slice(0, 3)
  const favourites = products.filter(p => p.bestseller || p.seasonal).slice(0, 4)
  return <main>
    <HeroCakeExperience />
    <nav className="collection-cards" aria-label="Shop the collection">
      <Link to="/menu" search={{ kind: 'cakes' }} className="collection-card">
        <strong>DEFAULT CAKES</strong>
        <span className="collection-card-note">Signature layers, ready to order</span>
        <ArrowUpRight size={16} />
      </Link>
      <Link to="/custom-cakes" className="collection-card">
        <strong>CUSTOMIZED CAKES</strong>
        <span className="collection-card-note">Designed around your occasion</span>
        <ArrowUpRight size={16} />
      </Link>
      <Link to="/menu" search={{ kind: 'snacks' }} className="collection-card">
        <strong>SNACKS</strong>
        <span className="collection-card-note">Little indulgences for every day</span>
        <ArrowUpRight size={16} />
      </Link>
    </nav>
    <CakeCollection />
    <section className="intro-section section-pad"><div className="intro-picture"><img src={s.introImage} alt="A slice of strawberry cream cake and fresh pastries on an ivory patisserie table" loading="lazy"/><span className="picture-footnote">SWEET THINGS. BEAUTIFUL MEMORIES.</span></div><div className="intro-copy"><span className="eyebrow">{s.introEyebrow}</span><h2 className="editorial-heading">{s.introTitle}</h2><p className="body-copy">{s.introText}</p><Link to="/" hash="our-story" className="text-link mt-7">A LITTLE ABOUT US <ArrowRight size={15}/></Link><span className="intro-signature">{s.introSignature}</span></div></section>
    <section className="collection-section section-pad" id="collection"><div className="section-heading"><div><span className="eyebrow">{s.collectionEyebrow}</span><h2>{s.collectionTitle}</h2><p>{s.collectionText}</p></div><Link to="/menu" className="text-link">VIEW THE FULL MENU <ArrowUpRight size={16}/></Link></div><div className="product-grid">{featured.map((product, i) => <ProductCard key={product.id} product={product} index={i}/>)}</div><p className="sample-note">{s.collectionNote}</p></section>
    <section className="custom-feature"><div className="custom-copy"><span className="eyebrow">{s.customEyebrow}</span><h2 className="editorial-heading">{s.customTitle}</h2><p className="body-copy">{s.customText}</p><Link to="/custom-cakes" className="button mt-8">CREATE YOUR DREAM CAKE <ArrowUpRight size={16}/></Link><div className="custom-footnote"><span>YOUR OCCASION.</span><span>YOUR STORY.</span><span>YOUR CAKE.</span></div></div><div className="custom-picture"><img src={s.customImage} alt="An ivory tiered wedding cake with delicate fresh floral decoration, design inspiration" loading="lazy"/><span className="image-label">{s.customImageCaption}</span></div></section>
    {favourites.length > 0 && <section className="favourites-section section-pad"><div className="section-heading"><div><span className="eyebrow">{s.favouritesEyebrow}</span><h2>{s.favouritesTitle}</h2></div><Link to="/menu" search={{ kind: 'snacks' }} className="text-link">DISCOVER OUR SNACKS <ArrowUpRight size={16}/></Link></div><div className="favourite-grid">{favourites.map(p => <Link key={p.id} to="/product/$slug" params={{ slug: p.slug }} className="favourite-item"><img src={p.image} alt={p.name} loading="lazy"/><div><span className="eyebrow">THE MOST LOVED</span><h3>{p.name}</h3><p>{p.description}</p><span className="text-link">FROM {money(Math.min(...p.variants.map(v => v.price)))} <ArrowUpRight size={15}/></span></div></Link>)}</div></section>}
    <section className="values-section section-pad"><div className="values-intro"><span className="eyebrow">{s.valuesEyebrow}</span><h2 className="whitespace-pre-line">{s.valuesTitle}</h2></div><div className="values-grid">{([1,2,3,4] as const).map((n) => <div className="value-item" key={n}><span className="value-number">0{n}</span><h3>{s[`highlight${n}Title`]}</h3><p>{s[`highlight${n}Text`]}</p></div>)}</div></section>
    <section className="story-section section-pad" id="our-story"><div className="story-picture"><img src={s.storyImage} alt="A pastry chef finishing a cream cake by hand in a warm, sunlit kitchen" loading="lazy"/></div><div className="story-copy"><span className="eyebrow">{s.storyEyebrow}</span><h2 className="editorial-heading">{s.storyTitle}</h2><p className="body-copy">{s.storyText}</p><Link to="/contact" className="text-link mt-8">LET'S MAKE SOMETHING BEAUTIFUL <ArrowRight size={15}/></Link></div></section>
    <section className="celebration-banner"><span className="tiny-star">✳</span><p>{s.promotion}</p><Link to="/menu" className="text-link">FIND YOUR SOMETHING SWEET <ArrowUpRight size={16}/></Link></section>
  </main>
}

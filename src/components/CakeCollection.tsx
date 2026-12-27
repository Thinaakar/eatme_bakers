import { Link } from '@tanstack/react-router'
import { ArrowUpRight } from 'lucide-react'
import { money } from '@/lib/bakery'
import type { Product } from '@/db/schema'
import { useStore } from '@/components/storefront'

type CollectionItem = {
  title: string
  description: string
  image: string
  priceLabel: string
  view:
    | { to: '/product/$slug'; params: { slug: string } }
    | { to: '/menu'; search: { kind: 'cakes' | 'snacks'; category?: string } }
    | { to: '/custom-cakes' }
  order:
    | { to: '/product/$slug'; params: { slug: string } }
    | { to: '/custom-cakes' }
    | { to: '/contact' }
}

function startingPrice(product?: Product) {
  if (!product?.variants.length) return 'Price on enquiry'
  return `From ${money(Math.min(...product.variants.map((variant) => variant.price)))}`
}

function findProduct(products: Product[], slug: string) {
  return products.find((product) => product.slug === slug)
}

export function CakeCollection() {
  const { products, settings } = useStore()
  const strawberry = findProduct(products, 'strawberry')
  const chocolate = findProduct(products, 'chocolate-truffle-cake')
  const blackForest = findProduct(products, 'black-forest')
  const whiteForest = findProduct(products, 'white-forest')
  const pastry = findProduct(products, 'brownie')

  const items: CollectionItem[] = [
    {
      title: 'Birthday Cakes',
      description: 'Soft fruit layers and cream, made for the candles and the photographs.',
      image: strawberry?.image || settings.introImage,
      priceLabel: startingPrice(strawberry),
      view: strawberry ? { to: '/product/$slug', params: { slug: strawberry.slug } } : { to: '/menu', search: { kind: 'cakes' } },
      order: strawberry ? { to: '/product/$slug', params: { slug: strawberry.slug } } : { to: '/contact' },
    },
    {
      title: 'Chocolate Cakes',
      description: 'Deep cocoa crumb with a glossy truffle finish.',
      image: chocolate?.image || settings.heroImage,
      priceLabel: startingPrice(chocolate),
      view: chocolate ? { to: '/product/$slug', params: { slug: chocolate.slug } } : { to: '/menu', search: { kind: 'cakes', category: 'chocolate-base' } },
      order: chocolate ? { to: '/product/$slug', params: { slug: chocolate.slug } } : { to: '/contact' },
    },
    {
      title: 'Black Forest Cakes',
      description: 'Chocolate sponge, cream, and the classic forest finish.',
      image: blackForest?.image || settings.heroImage,
      priceLabel: startingPrice(blackForest),
      view: blackForest ? { to: '/product/$slug', params: { slug: blackForest.slug } } : { to: '/menu', search: { kind: 'cakes' } },
      order: blackForest ? { to: '/product/$slug', params: { slug: blackForest.slug } } : { to: '/contact' },
    },
    {
      title: 'White Forest Cakes',
      description: 'Vanilla sponge, whipped cream, and white chocolate curls.',
      image: whiteForest?.image || settings.heroImage,
      priceLabel: startingPrice(whiteForest),
      view: whiteForest ? { to: '/product/$slug', params: { slug: whiteForest.slug } } : { to: '/menu', search: { kind: 'cakes' } },
      order: whiteForest ? { to: '/product/$slug', params: { slug: whiteForest.slug } } : { to: '/contact' },
    },
    {
      title: 'Wedding Cakes',
      description: 'Tiered celebration cakes designed around the day.',
      image: settings.customImage,
      priceLabel: 'Price on enquiry',
      view: { to: '/custom-cakes' },
      order: { to: '/custom-cakes' },
    },
    {
      title: 'Customised Cakes',
      description: 'A cake drawn from your occasion, colours, and flavour.',
      image: settings.customImage,
      priceLabel: 'Price on enquiry',
      view: { to: '/custom-cakes' },
      order: { to: '/custom-cakes' },
    },
    {
      title: 'Pastries',
      description: 'Small bakery pieces for the everyday table.',
      image: pastry?.image || settings.introImage,
      priceLabel: startingPrice(pastry),
      view: pastry ? { to: '/product/$slug', params: { slug: pastry.slug } } : { to: '/menu', search: { kind: 'snacks', category: 'dessert' } },
      order: pastry ? { to: '/product/$slug', params: { slug: pastry.slug } } : { to: '/contact' },
    },
  ]

  return (
    <section className="cake-collection section-pad" id="cake-collection">
      <div className="section-heading">
        <div>
          <span className="eyebrow">THE CAKE COLLECTION</span>
          <h2>Made for the moment.</h2>
          <p>Signature cakes, celebration designs, and pastries from the EATME BAKERS kitchen.</p>
        </div>
        <Link to="/menu" className="text-link">VIEW THE FULL MENU <ArrowUpRight size={16} /></Link>
      </div>
      <div className="cake-collection-grid">
        {items.map((item) => (
          <article className="cake-collection-card" key={item.title}>
            <Link {...item.view} className="cake-collection-image">
              <img src={item.image} alt={item.title} loading="lazy" />
            </Link>
            <div className="cake-collection-copy">
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              <span>{item.priceLabel}</span>
              <div className="cake-collection-actions">
                <Link {...item.view} className="text-link">VIEW CAKE <ArrowUpRight size={14} /></Link>
                <Link {...item.order} className="button button-small">ORDER NOW <ArrowUpRight size={14} /></Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

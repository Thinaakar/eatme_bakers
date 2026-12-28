import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { useState } from 'react'
import { ArrowLeft, Minus, Plus, ArrowUpRight, MessageCircle } from 'lucide-react'
import { getStore } from '@/server/store'
import { ProductCard, useStore } from '@/components/storefront'
import { money } from '@/lib/bakery'

export const Route = createFileRoute('/product/$slug')({
  loader: async ({ params }) => {
    const store = await getStore()
    const product = store.products.find(p => p.slug === params.slug)
    if (!product) throw notFound()
    return {
      product,
      businessName: store.settings.businessName,
      related: store.products.filter(p => p.kind === product.kind && p.id !== product.id).slice(0, 3),
    }
  },
  head: ({ loaderData }) => ({
    meta: loaderData ? [{ title: `${loaderData.product.name} · ${loaderData.businessName}` }] : [],
  }),
  component: ProductPage,
})

function ProductPage() {
  const { product, related } = Route.useLoaderData()
  return (
    <main className="product-page">
      <Link to={product.kind === 'snacks' ? '/snacks' : '/menu'} className="text-link mb-8">
        <ArrowLeft size={14} /> BACK TO {product.kind === 'snacks' ? 'SNACKS' : 'DEFAULT CAKES'}
      </Link>
      <ProductDetails key={product.id} product={product} />
      {related.length > 0 && (
        <section className="related-products">
          <div className="section-heading">
            <div>
              <span className="eyebrow">A LITTLE MORE TO LOVE</span>
              <h2>Perhaps a little of this?</h2>
            </div>
          </div>
          <div className="product-grid">
            {related.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </section>
      )}
    </main>
  )
}

function ProductDetails({ product }: { product: Awaited<ReturnType<typeof getStore>>['products'][number] }) {
  const { settings } = useStore()
  const [variant, setVariant] = useState(product.variants[0]?.label ?? '')
  const [quantity, setQuantity] = useState(1)
  const [image, setImage] = useState(product.image)

  const current = product.variants.find(v => v.label === variant) ?? product.variants[0]
  const unitPrice = current?.price ?? 0
  const totalPrice = unitPrice * quantity
  const validWhatsApp = /^[1-9]\d{7,14}$/.test(settings.whatsapp)
  const message = `Hello ${settings.businessName}! I would like to order:\n\n${product.kind === 'cakes' ? 'Cake' : 'Item'}: ${product.name}\n${product.kind === 'cakes' ? 'Weight' : 'Serving'}: ${variant}\nQuantity: ${quantity}\nPrice: ${money(unitPrice)} × ${quantity} = ${money(totalPrice)}\n\nPlease confirm availability and delivery details.`
  const whatsappUrl = validWhatsApp ? `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(message)}` : ''

  return (
    <div className="product-detail">
      <div>
        <div className="detail-image">
          <img src={image} alt={product.name} />
        </div>
        {product.additionalImages.length > 0 && (
          <div className="image-thumbnails">
            {[product.image, ...product.additionalImages].map((url, i) => (
              <button
                key={url}
                onClick={() => setImage(url)}
                aria-label={`View ${product.name} image ${i + 1}`}
                aria-pressed={image === url}
              >
                <img src={url} alt={`${product.name}, view ${i + 1}`} />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="detail-copy">
        <span className="eyebrow">
          {product.kind === 'snacks' ? 'A LITTLE INDULGENCE' : 'THE SIGNATURE COLLECTION'}
        </span>
        <h1>{product.name}</h1>
        <p className="body-copy">{product.description}</p>
        <div className="detail-price">
          {money(totalPrice)}{' '}
          <span>
            INR · {variant}
            {quantity > 1 ? ` × ${quantity}` : ''}
          </span>
        </div>
        <fieldset className="variant-picker">
          <legend>{product.kind === 'cakes' ? 'CHOOSE YOUR WEIGHT' : 'CHOOSE YOUR SERVING'}</legend>
          <div>
            {product.variants.map(v => (
              <button
                type="button"
                key={v.label}
                aria-pressed={variant === v.label}
                className={variant === v.label ? 'selected' : ''}
                onClick={() => setVariant(v.label)}
              >
                {v.label}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="detail-order">
          <div className="quantity">
            <button aria-label="Decrease quantity" onClick={() => setQuantity(Math.max(1, quantity - 1))}>
              <Minus size={15} />
            </button>
            <span>{quantity}</span>
            <button aria-label="Increase quantity" onClick={() => setQuantity(Math.min(99, quantity + 1))}>
              <Plus size={15} />
            </button>
          </div>
          {product.available && whatsappUrl ? (
            <a className="button" href={whatsappUrl} target="_blank" rel="noreferrer">
              <MessageCircle size={17} /> ORDER ON WHATSAPP <ArrowUpRight size={16} />
            </a>
          ) : (
            <button className="button" type="button" disabled>
              {!product.available ? 'CURRENTLY UNAVAILABLE' : 'WHATSAPP UNAVAILABLE'}
            </button>
          )}
        </div>
        <p className="detail-note">
          Clicking Order on WhatsApp sends your selected {product.kind === 'cakes' ? 'cake, weight and quantity' : 'item and quantity'} straight to {settings.businessName}. Availability and delivery are confirmed personally on WhatsApp.
        </p>
        <div className="ingredient-note">
          <span className="eyebrow">A NOTE BEFORE YOU INDULGE</span>
          <p>
            {product.kind === 'cakes' ? 'Eggless charge extra ₹200 per kg. ' : ''}
            Please ask us about ingredients, allergens and dietary requirements before ordering. Product images are illustrative; your handmade creation may vary.
          </p>
        </div>
        <Link to="/custom-cakes" className="text-link mt-6">
          MAKE IT UNIQUELY YOURS <ArrowUpRight size={15} />
        </Link>
      </div>
    </div>
  )
}

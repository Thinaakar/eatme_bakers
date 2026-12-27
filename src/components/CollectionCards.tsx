import { ArrowUpRight } from 'lucide-react'

const CDN = 'https://files.monstarx.app/oka9p50oyh/public/images'
const defaultCakesImg = `${CDN}/white-forest-signature.webp`
const customizedCakesImg = `${CDN}/birthday-inspiration.webp`
const snacksImg = `${CDN}/fudge-brownies.webp`

export const collectionCardItems = {
  cakes: {
    index: '01',
    label: 'DEFAULT CAKES',
    meta: 'SIGNATURE MENU',
    image: defaultCakesImg,
    alt: 'Rich dark chocolate truffle cake with glossy ganache curls and an ivory cream swirl on a sage ceramic plate',
  },
  custom: {
    index: '02',
    label: 'CUSTOMIZED CAKES',
    meta: 'BESPOKE DESIGN',
    image: customizedCakesImg,
    alt: 'Handcrafted ivory buttercream celebration cake with delicate piped vintage borders and fresh dusty rose florals',
  },
  snacks: {
    index: '03',
    label: 'SNACKS',
    meta: 'FRESH DAILY',
    image: snacksImg,
    alt: 'Flaky golden pastries and fudgy dark chocolate brownie squares with glossy chocolate dip and fresh strawberries',
  },
} as const

export type CollectionCardKey = keyof typeof collectionCardItems

export function CollectionCardContent({ itemKey }: { itemKey: CollectionCardKey }) {
  const item = collectionCardItems[itemKey]
  return (
    <>
      <span className="collection-card-media">
        <img src={item.image} alt={item.alt} loading="eager" />
        <span className="collection-card-index" aria-hidden="true">{item.index}</span>
        <span className="collection-card-arrow" aria-hidden="true">
          <ArrowUpRight size={17} strokeWidth={1.75} />
        </span>
      </span>
      <span className="collection-card-meta">
        <strong>{item.label}</strong>
        <span>{item.meta}</span>
      </span>
    </>
  )
}

// Search and AI-answer-engine settings for this app, written by MonstarX's SEO/GEO settings.
//
// Change them in Preview → SEO/GEO or through the authorized builder SEO tools, not here: every save replaces this file. The managed helper
// src/lib/monstarx/seo.ts turns them into the <head> of every page, /robots.txt, /sitemap.xml and /llms.txt.

import type { SeoConfig } from '@/lib/monstarx/seo'

export const seo: SeoConfig = {
  "siteUrl": "",
  "siteName": "PROJECT EATME BAKERS",
  "defaultTitle": "EATEME Bakers — The Art of Sweet Perfection",
  "titleTemplate": "%s · EATEME Bakers",
  "defaultDescription": "Discover thoughtfully crafted celebration cakes, custom cake inspiration and little bakery indulgences. Every layer tells a story at EATEME Bakers.",
  "keywords": [],
  "locale": "en",
  "themeColor": "",
  "image": "https://files.monstarx.app/oka9p50oyh/public/images/white-forest-hero.webp",
  "imageAlt": "Signature White Forest cake with fresh strawberries and white chocolate curls, EATEME Bakers",
  "twitterSite": "",
  "twitterCard": "summary_large_image",
  "indexable": false,
  "robots": {
    "mode": "allow",
    "disallow": [
      "/admin",
      "/api/admin-reference/",
      "/login",
      "/reset-password"
    ],
    "aiCrawlers": "allow",
    "custom": ""
  },
  "sitemap": {
    "enabled": true,
    "exclude": [
      "/admin",
      "/admin/categories",
      "/admin/content",
      "/admin/enquiries",
      "/admin/gallery",
      "/admin/products",
      "/admin/settings",
      "/login",
      "/reset-password"
    ],
    "extra": []
  },
  "llms": {
    "enabled": true,
    "summary": "",
    "notes": ""
  },
  "organization": {
    "name": "PROJECT EATME BAKERS",
    "type": "Organization",
    "logo": null,
    "sameAs": [],
    "email": "",
    "phone": "",
    "address": ""
  },
  "verification": {
    "google": "",
    "bing": "",
    "yandex": "",
    "pinterest": ""
  },
  "faq": [],
  "pages": [
    {
      "path": "/",
      "title": "EATEME Bakers — Every Layer Tells a Story",
      "description": "Extraordinary cakes, thoughtful details and a little magic in every moment. Explore the signature EATEME collection.",
      "summary": "EATEME Bakers presents signature cakes, snacks and custom cake design enquiries. Sample collection and prices are illustrative."
    },
    {
      "path": "/admin",
      "title": "Bakery Workspace",
      "noindex": true
    },
    {
      "path": "/admin/categories",
      "title": "Manage Categories",
      "noindex": true
    },
    {
      "path": "/admin/content",
      "title": "Website Content",
      "noindex": true
    },
    {
      "path": "/admin/enquiries",
      "title": "Private Cake Enquiries",
      "noindex": true
    },
    {
      "path": "/admin/gallery",
      "title": "Manage Inspiration Gallery",
      "noindex": true
    },
    {
      "path": "/admin/products",
      "title": "Manage Cakes & Snacks",
      "noindex": true
    },
    {
      "path": "/admin/settings",
      "title": "Brand & Contact Settings",
      "noindex": true
    },
    {
      "path": "/contact",
      "title": "Contact EATEME Bakers",
      "description": "Start a sweet conversation about your next celebration, custom cake or bakery order."
    },
    {
      "path": "/custom-cakes",
      "title": "Customized Cakes & Design Inspiration",
      "description": "Discover custom cake inspiration and share your occasion, design ideas and reference image with EATEME Bakers."
    },
    {
      "path": "/llms.txt"
    },
    {
      "path": "/login",
      "title": "Administrator Sign In",
      "noindex": true
    },
    {
      "path": "/menu",
      "title": "Our Cake & Snacks Collection",
      "description": "Explore EATEME cakes and bakery snacks. Choose your cake weight, discover flavours and build your order enquiry."
    },
    {
      "path": "/product/$slug",
      "title": "A Creation to Remember",
      "description": "Explore the flavours, available weights and prices of this EATEME creation."
    },
    {
      "path": "/reset-password",
      "title": "Reset Your Password",
      "noindex": true
    },
    {
      "path": "/robots.txt"
    },
    {
      "path": "/sitemap.xml"
    }
  ],
  "paths": [
    "/",
    "/admin",
    "/admin/categories",
    "/admin/content",
    "/admin/enquiries",
    "/admin/gallery",
    "/admin/products",
    "/admin/settings",
    "/contact",
    "/custom-cakes",
    "/llms.txt",
    "/login",
    "/menu",
    "/product/$slug",
    "/reset-password",
    "/robots.txt",
    "/sitemap.xml"
  ],
  "privatePaths": [
    "/admin",
    "/admin/categories",
    "/admin/content",
    "/admin/enquiries",
    "/admin/gallery",
    "/admin/products",
    "/admin/settings"
  ]
}

export default seo

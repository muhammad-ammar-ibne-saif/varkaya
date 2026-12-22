/** Shown until an admin saves their own version, so no page is ever empty. */

export const DEFAULT_SETTINGS: Record<string, unknown> = {
  brand_name: "VARKAYA",
  tagline: "AI-Powered Pakistani Fashion",
  logo_url: "/logo.png",
  contact: {
    email: "support@varkaya.com",
    phone: "",
    whatsapp: "",
    hours: "Monday – Saturday, 10:00 AM – 7:00 PM (PKT)",
    address: "Lahore, Punjab, Pakistan",
  },
  social: { instagram: "", facebook: "", tiktok: "", youtube: "" },
  footer: {
    about: "AI-powered women's formal fashion from Pakistan. Tailored suits, blazers and formal wear with virtual try-on.",
    note: "Designed in Pakistan",
  },
  size_charts: [
    {
      name: "Women",
      rows: [
        ["Size", "Bust", "Waist", "Hips", "Shoulder", "Sleeve", "Length"],
        ["XS", "32", "26", "35", "14", "22", "38"],
        ["S", "34", "28", "37", "14.5", "22.5", "39"],
        ["M", "36", "30", "39", "15", "23", "40"],
        ["L", "38", "32", "41", "15.5", "23.5", "41"],
        ["XL", "40", "34", "43", "16", "24", "42"],
        ["XXL", "42", "36", "45", "16.5", "24.5", "43"],
      ],
      tips: [
        "Bust: Measure around the fullest part of your chest, keeping the tape level.",
        "Waist: Measure around your natural waistline, the narrowest part of your torso.",
        "Hips: Measure around the widest part of your hips.",
        "Shoulder: Measure from one shoulder point to the other across the back.",
        "For a relaxed fit, go one size up. For tailored styles, use exact measurements.",
      ],
    },
    {
      name: "Men",
      rows: [
        ["Size", "Chest", "Waist", "Hips", "Shoulder", "Sleeve", "Length"],
        ["S", "36", "30", "37", "16.5", "24", "28"],
        ["M", "38", "32", "39", "17", "24.5", "29"],
        ["L", "40", "34", "41", "17.5", "25", "30"],
        ["XL", "42", "36", "43", "18", "25.5", "31"],
        ["XXL", "44", "38", "45", "18.5", "26", "32"],
      ],
      tips: [
        "Chest: Measure around the widest part of your chest, under your arms.",
        "Waist: Measure around your natural waist, at the belly button level.",
        "For shalwar kameez, the length is measured from the shoulder to the desired hemline.",
      ],
    },
  ],
};

export const DEFAULT_PAGES: Record<string, { title: string; content: string }> = {
  about: {
    title: "About Varkaya",
    content: `Where tradition meets innovation. Where emerging designers meet the world.

## Our Mission

Varkaya is a Pakistani fashion marketplace built to empower student designers and bring their creations to a wider audience. We believe the next generation of Pakistani fashion talent deserves a platform that matches their ambition, one that combines technology with the richness of our textile heritage.

## AI-Powered Shopping

Our Virtual Try-On lets you upload a photo and see how an outfit could look on you before you buy. Our search understands everyday language, so you can type "red formal dress under 5000" and find what you need.

## Supporting Student Designers

The designers on Varkaya are students and recent graduates of Pakistan's design institutions. We give them a storefront, logistics support and access to customers across Pakistan, so they can focus on creating beautiful fashion.

[Meet our designers](/designers)

## Custom Sizing

One size does not fit all. You can order in your own measurements: bust, waist, hips, shoulder, length and sleeves. It takes a few extra days, but the fit is worth it.

[See the size guide](/size-guide)`,
  },
  privacy: {
    title: "Privacy Policy",
    content: `## Information We Collect

When you use Varkaya, we collect the information you give us: your name, email address, phone number and delivery address when you place an order or create an account.

## How We Use Your Information

- To process and deliver your orders
- To send order confirmations and delivery updates
- To answer your questions
- To send news and offers, if you signed up for them

## AI Try-On Photos

When you use Virtual Try-On, your photo is sent securely to Replicate, the company that runs the AI model for us, which creates the picture. Varkaya does not save your photo. Replicate keeps submitted photos and results for a limited time under its own privacy policy. Please only upload photos of yourself, or of someone who has agreed.

## Who We Share Information With

We do not sell your personal information. We share only what is needed with the companies that help us run the shop, such as couriers, our email service, and our hosting and image providers.

## Data Protection

The website uses encrypted connections (HTTPS) and passwords are stored in scrambled (hashed) form. No online service can promise complete security, so please use a password that you do not use anywhere else.

## Browser Storage

We use your browser's storage to keep your cart and to keep you signed in. Clearing your browser data removes it.

## Contact

To ask about your data, or to have it corrected or deleted, use our [contact page](/contact).`,
  },
  terms: {
    title: "Terms of Service",
    content: `## Acceptance of Terms

By using Varkaya, you agree to these Terms of Service. If you do not agree with any part of them, please do not use the website.

## Products and Pricing

All prices are in Pakistani Rupees (PKR). We may change prices without notice, but a price change never affects an order that you have already placed. Actual colours may vary slightly from the pictures because of screen settings.

## Orders

Placing an order is an offer to buy. We may accept or decline any order. You will receive an email when we receive your order. Orders paid by JazzCash or EasyPaisa are confirmed once the payment arrives.

## Custom-Sized Items

Items made to your measurements need a 50% advance payment. They are made for you and cannot be returned unless they are faulty.

## Shipping and Delivery

Delivery options and prices are shown at checkout. Delivery times are estimates. See our [shipping policy](/shipping).

## Intellectual Property

The designs, text, images and logos on this website belong to Varkaya and its designers. Please do not copy or distribute them without permission.

## Limitation of Liability

Varkaya is not liable for indirect or consequential damages arising from the use of the website or products. Our total liability will not exceed the amount you paid for the product in question.

## Contact

For questions about these terms, use our [contact page](/contact).`,
  },
  refund: {
    title: "Refund & Return Policy",
    content: `## Return Window

You may return items within 7 days of delivery. Items must be unused, unwashed and in their original packaging with all tags attached. Sale items and custom-made products cannot be returned unless they are faulty.

## How to Start a Return

1. Send us your order number through the [contact page](/contact)
2. Include photos of the item and the reason for the return
3. Wait for our approval and shipping instructions
4. Send the item back as instructed

## Refunds

Once we have received and checked the item, we process your refund within 5–7 business days. Shipping costs are not refunded unless the return is due to our mistake.

## Exchanges

We offer exchanges for a different size or colour, subject to availability. The same 7-day window and conditions apply.

## Damaged or Faulty Items

If an item arrives damaged or faulty, contact us within 48 hours of delivery with photos. We will arrange the return and send a replacement or a full refund at no extra cost.`,
  },
  shipping: {
    title: "Shipping Policy",
    content: `## Where We Deliver

We deliver across Pakistan.

## Delivery Times and Costs

The available delivery options, with their prices and estimated times, are shown at checkout before you pay. Delivery times are estimates and can take longer during sales and public holidays.

## Custom-Sized Orders

Items made to your measurements need about 7–10 extra business days before they are shipped.

## Tracking

We email you when your order is shipped. You can check any order on the [track order](/track-order) page with your order number and email address.`,
  },
};

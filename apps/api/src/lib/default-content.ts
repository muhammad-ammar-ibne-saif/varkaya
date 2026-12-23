/** Shown until an admin saves their own version, so no page is ever empty. */

export const DEFAULT_SETTINGS: Record<string, unknown> = {
  brand_name: "VARKAYA",
  tagline: "Contemporary dressing, designed for every season",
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
    about: "A contemporary women's fashion label. Everyday essentials, distinctive silhouettes and modern tailoring for every season.",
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
  ],
};

export const DEFAULT_PAGES: Record<string, { title: string; content: string }> = {
  about: {
    title: "A different way to dress.",
    content: `Varkaya is a contemporary women's fashion label built around thoughtful design, modern silhouettes and everyday versatility.

We believe clothing should move with the woman wearing it. From the ease of a summer polo to the structure of a tailored trouser, every piece should have a purpose beyond simply looking good.

Our collections bring together structure, comfort and expression, creating a wardrobe that works across seasons, settings and occasions.

**Designed in Pakistan. Made for the modern wardrobe.**

## Our philosophy

Everyday clothing deserves the same care as clothing for a special day. We would rather make a few pieces you reach for every week than many you wear once.

## How we design

We begin with the silhouette: how a sleeve stands, where a waist sits, how a leg falls. Then we ask what it goes with. Every piece should work with several others in the collection.

## Fabric and fit

We choose fabric for the season and for the way it falls. Product pages tell you what a piece is made of, how it fits and, where we have them, the measurements of the finished garment.

## Made to your measure

Coats and selected pieces can be made to your own measurements. You see the price before anything begins.`,
  },
  "custom-tailoring": {
    title: "Made to your measure.",
    content: "Thoughtful tailoring, shaped around your measurements and your personal style. We make coats and selected pieces to order, and you approve the design and the price before anything begins.",
  },
  "custom-order-policy": {
    title: "Custom Order Policy",
    content: `## Quotation

Every custom piece starts with a request. We reply with a quotation that lists the design, fabric, colour, measurements, final price and expected time. Nothing is ordered until you approve it.

## Advance payment

Work begins after you approve the quotation and pay a 50% advance by JazzCash or EasyPaisa. The remaining amount is due as agreed in the quotation.

## Changes and cancellation

You can change or cancel your order free of charge until you have paid the advance. After that, tell us as soon as possible. If we have already cut the fabric, the advance covers the work and material and may not be refundable.

## Your measurements

We make the piece to the measurements you send us. Please check them twice, or ask us for help. We use them only for your order.

## If something is wrong

Custom pieces cannot be returned because of a change of mind. This does not apply if a piece is faulty, damaged or not what we agreed in the quotation. In that case, contact us within 48 hours of delivery with photos and we will alter it, make it again or refund you. Nothing here limits the rights you have under the law.

## Questions

Use our [contact page](/contact).`,
  },
  privacy: {
    title: "Privacy Policy",
    content: `## Information We Collect

When you use Varkaya, we collect the information you give us: your name, email address, phone number and delivery address when you place an order or create an account, and your measurements when you ask for a custom piece.

## How We Use Your Information

- To process and deliver your orders
- To make custom pieces to your measurements
- To send order confirmations and delivery updates
- To answer your questions
- To send news and offers, if you signed up for them

## AI Try-On Photos

When you use “Preview on me”, your photo is sent securely to Replicate, the company that runs the AI model for us, which creates the picture. Varkaya does not save your photo. Replicate keeps submitted photos and results for a limited time under its own privacy policy. Please only upload photos of yourself, or of someone who has agreed.

## Who We Share Information With

We do not sell your personal information. We share only what is needed with the companies that help us run the shop, such as couriers, our email service, and our hosting and image providers.

## Data Protection

The website uses encrypted connections (HTTPS) and passwords are stored in scrambled (hashed) form. No online service can promise complete security, so please use a password that you do not use anywhere else.

## Browser Storage

We use your browser's storage to keep your bag, to keep you signed in, and to remember the measurements you enter in the size guide. Clearing your browser data removes it. Measurements leave your browser only when you send us a custom tailoring request.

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

## Custom Pieces

Pieces made to your measurements follow our [custom order policy](/custom-order-policy). You approve a quotation and pay a 50% advance before we begin.

## Shipping and Delivery

Delivery options and prices are shown at checkout. Delivery times are estimates. See our [shipping policy](/shipping).

## Intellectual Property

The designs, text, images and logos on this website belong to Varkaya. Please do not copy or distribute them without permission.

## Limitation of Liability

Varkaya is not liable for indirect or consequential damages arising from the use of the website or products. Our total liability will not exceed the amount you paid for the product in question.

## Contact

For questions about these terms, use our [contact page](/contact).`,
  },
  refund: {
    title: "Returns & Exchanges",
    content: `## Return Window

You may return items within 7 days of delivery. Items must be unused, unwashed and in their original packaging with all tags attached. Sale items cannot be returned unless they are faulty, damaged or not what you ordered. Custom pieces follow our [custom order policy](/custom-order-policy).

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

## Custom Pieces

The time we need for a custom piece is written in your quotation.

## Tracking

We email you when your order is shipped. You can check any order on the [track order](/track-order) page with your order number and email address.`,
  },
};

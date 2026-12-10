import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const updates = [
    {
      slug: "formal-wear",
      imageUrl: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=600&h=400&fit=crop",
      description: "Elegant formal attire for weddings, events, and special occasions",
    },
    {
      slug: "casual-chic",
      imageUrl: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&h=400&fit=crop",
      description: "Effortlessly stylish everyday wear that blends comfort with fashion",
    },
    {
      slug: "bridal",
      imageUrl: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=600&h=400&fit=crop",
      description: "Exquisite bridal ensembles for your most special day",
    },
    {
      slug: "street-style",
      imageUrl: "https://images.unsplash.com/photo-1596783074918-c84cb06531ca?w=600&h=400&fit=crop",
      description: "Contemporary fusion wear for the modern Pakistani fashionista",
    },
    {
      slug: "eastern-fusion",
      imageUrl: "https://images.unsplash.com/photo-1445205170230-053b83016050?w=600&h=400&fit=crop",
      description: "Traditional craftsmanship meets modern design sensibility",
    },
  ];

  for (const { slug, imageUrl, description } of updates) {
    await prisma.collection.update({
      where: { slug },
      data: { imageUrl, description },
    });
    console.log(`Updated collection: ${slug}`);
  }

  // Also update designer count stats in homepage sections
  const designerCount = await prisma.designer.count();
  const productCount = await prisma.product.count();

  console.log(`\nStats: ${designerCount} designers, ${productCount} products`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

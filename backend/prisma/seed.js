require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const CATEGORIES = [
  { name: 'Alimentos', slug: 'alimentos', icon: 'wheat', color: '#10B981' },
  { name: 'Bebidas', slug: 'bebidas', icon: 'cup-soda', color: '#3B82F6' },
  { name: 'Higiene pessoal', slug: 'higiene-pessoal', icon: 'sparkles', color: '#8B5CF6' },
  { name: 'Limpeza', slug: 'limpeza', icon: 'spray-can', color: '#06B6D4' },
  { name: 'Hortifruti', slug: 'hortifruti', icon: 'apple', color: '#22C55E' },
  { name: 'Carnes', slug: 'carnes', icon: 'beef', color: '#EF4444' },
  { name: 'Padaria', slug: 'padaria', icon: 'croissant', color: '#F59E0B' },
  { name: 'Outros', slug: 'outros', icon: 'package', color: '#64748B' },
];

async function main() {
  for (const cat of CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, icon: cat.icon, color: cat.color },
      create: cat,
    });
  }
  console.log('Categorias predefinidas sincronizadas com sucesso.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
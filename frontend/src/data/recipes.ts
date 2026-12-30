/**
 * Data dummy resep SOP barista (statis lokal — backend belum punya tabel resep).
 */

export type RecipeCategory = 'espresso' | 'non-kopi' | 'pastry'

export interface RecipeIngredient {
  name: string
  amount: string
}

export interface Recipe {
  id: string
  name: string
  image: string
  category: RecipeCategory
  categoryLabel: 'Espresso' | 'Non-Kopi' | 'Pastry'
  meta: string
  ingredients: RecipeIngredient[]
}

export const RECIPE_CATEGORIES: { key: 'semua' | RecipeCategory; label: string }[] = [
  { key: 'semua', label: 'Semua' },
  { key: 'espresso', label: 'Espresso' },
  { key: 'non-kopi', label: 'Non-Kopi' },
  { key: 'pastry', label: 'Pastry' },
]

export const RECIPES: Recipe[] = [
  {
    id: 'resep-oat-cappuccino',
    name: 'Oat Cappuccino',
    image: '/assets/menu/oat-cappuccino.webp',
    category: 'espresso',
    categoryLabel: 'Espresso',
    meta: '240 ml • Panas / Dingin',
    ingredients: [
      { name: 'Double Espresso', amount: '36 ml' },
      { name: 'Susu Oat (Oatside)', amount: '140 ml' },
      { name: 'Microfoam tipis', amount: '1 cm' },
    ],
  },
  {
    id: 'resep-es-kopi-susu',
    name: 'Es Kopi Susu',
    image: '/assets/menu/es-kopi-susu.webp',
    category: 'espresso',
    categoryLabel: 'Espresso',
    meta: '260 ml • Dingin',
    ingredients: [
      { name: 'Single Espresso', amount: '18 ml' },
      { name: 'Susu Fresh', amount: '110 ml' },
      { name: 'Gula Aren Muara', amount: '25 ml' },
    ],
  },
  {
    id: 'resep-matcha-latte',
    name: 'Matcha Latte',
    image: '/assets/menu/matcha-latte.webp',
    category: 'non-kopi',
    categoryLabel: 'Non-Kopi',
    meta: '240 ml • Panas / Dingin',
    ingredients: [
      { name: 'Bubuk Matcha Uji', amount: '4 gr' },
      { name: 'Air Hangat 75°C', amount: '30 ml' },
      { name: 'Susu Fresh / Oat', amount: '150 ml' },
    ],
  },
  {
    id: 'resep-iced-americano',
    name: 'Iced Americano',
    image: '/assets/menu/iced-americano.webp',
    category: 'espresso',
    categoryLabel: 'Espresso',
    meta: '260 ml • Dingin',
    ingredients: [
      { name: 'Double Espresso', amount: '36 ml' },
      { name: 'Air Mineral Dingin', amount: '140 ml' },
      { name: 'Es Batu Kristal', amount: '120 gr' },
    ],
  },
  {
    id: 'resep-butter-croissant',
    name: 'Butter Croissant',
    image: '/assets/menu/butter-croissant.webp',
    category: 'pastry',
    categoryLabel: 'Pastry',
    meta: '1 Porsi • Hangat',
    ingredients: [
      { name: 'Panggang Oven 180°C', amount: '3 mnt' },
      { name: 'Sajikan Piring Keramik', amount: '1 pcs' },
    ],
  },
]

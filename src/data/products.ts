// Категорії та продукти з програми харчування.
// portion — повна порція (100% категорії), kcal і protein — на всю порцію.

export type Unit = 'г' | 'шт'

export interface Product {
  id: string
  name: string
  portion: number
  unit: Unit
  kcal: number
  protein: number
  note?: string
}

export interface Category {
  id: string
  letter: string
  color: string
  products: Product[]
}

export const CATEGORIES: Category[] = [
  {
    id: 'a',
    letter: 'А',
    color: '#8db7ed',
    products: [
      { id: 'a-beans', name: 'Бобові', portion: 115, unit: 'г', kcal: 357, protein: 23 },
      { id: 'a-groats', name: 'Будь-яка крупа', portion: 110, unit: 'г', kcal: 363, protein: 11 },
      { id: 'a-potato', name: 'Картопля', portion: 470, unit: 'г', kcal: 362, protein: 9.4 },
      { id: 'a-corn', name: 'Кукурудза свіжа', portion: 420, unit: 'г', kcal: 361, protein: 13.9 },
      { id: 'a-lavash', name: 'Лаваш', portion: 150, unit: 'г', kcal: 360, protein: 12 },
      { id: 'a-pasta', name: 'Макарони т.с.', portion: 105, unit: 'г', kcal: 357, protein: 12.6 },
      { id: 'a-rice', name: 'Рис (не шліфований)', portion: 110, unit: 'г', kcal: 363, protein: 8.3 },
      { id: 'a-crispbread', name: 'Хлібці', portion: 115, unit: 'г', kcal: 368, protein: 11.5 },
      { id: 'a-flour', name: 'Цільнозернове борошно', portion: 115, unit: 'г', kcal: 368, protein: 12.6 },
      { id: 'a-bread', name: 'Цільнозерновий хліб', portion: 145, unit: 'г', kcal: 363, protein: 13.1 },
    ],
  },
  {
    id: 'b',
    letter: 'Б',
    color: '#eb9c99',
    products: [
      { id: 'b-chicken', name: 'Куряче або індиче філе', portion: 455, unit: 'г', kcal: 501, protein: 100.1 },
      { id: 'b-seafood', name: 'Морепродукти', portion: 500, unit: 'г', kcal: 500, protein: 100 },
      { id: 'b-liver', name: 'Печінка', portion: 385, unit: 'г', kcal: 501, protein: 69.3 },
      { id: 'b-fish-fat', name: 'Риба (від 5% жиру)', portion: 295, unit: 'г', kcal: 502, protein: 53.1 },
      { id: 'b-fish-lean', name: 'Риба (до 5% жиру)', portion: 455, unit: 'г', kcal: 501, protein: 91 },
      { id: 'b-veal', name: 'Телятина', portion: 295, unit: 'г', kcal: 502, protein: 59 },
      { id: 'b-eggs', name: 'Яйця (цілі)', portion: 6, unit: 'шт', kcal: 471, protein: 37.5 },
    ],
  },
  {
    id: 'v',
    letter: 'В',
    color: '#82c5a8',
    products: [
      { id: 'v-mushrooms', name: 'Гриби', portion: 600, unit: 'г', kcal: 120, protein: 21 },
      { id: 'v-veggies', name: 'Овочі (квашені також і зелень)', portion: 600, unit: 'г', kcal: 120, protein: 9 },
    ],
  },
  {
    id: 'g',
    letter: 'Г',
    color: '#d4b771',
    products: [
      { id: 'g-avocado', name: 'Авокадо', portion: 135, unit: 'г', kcal: 216, protein: 2.7 },
      { id: 'g-oil', name: 'Будь-яка олія', note: 'рекомендуємо лляну', portion: 24, unit: 'г', kcal: 216, protein: 0 },
      { id: 'g-mustard', name: 'Гірчиця', portion: 170, unit: 'г', kcal: 111, protein: 8.5 },
      { id: 'g-ketchup', name: 'Кетчуп', portion: 110, unit: 'г', kcal: 110, protein: 1.1 },
      { id: 'g-mayo', name: 'Майонез', portion: 35, unit: 'г', kcal: 210, protein: 0.4 },
      { id: 'g-olives', name: 'Оливки', portion: 190, unit: 'г', kcal: 219, protein: 1.9 },
    ],
  },
  {
    id: 'd',
    letter: 'Д',
    color: '#c1a6e3',
    products: [
      { id: 'd-kefir', name: 'Кефір 1%', portion: 625, unit: 'г', kcal: 260, protein: 19.3 },
      { id: 'd-milk', name: 'Молоко 1%', portion: 645, unit: 'г', kcal: 260, protein: 22.6 },
      { id: 'd-yogurt', name: 'Несолодкий йогурт 1% жиру', portion: 600, unit: 'г', kcal: 260, protein: 24.5 },
      { id: 'd-cottage', name: 'Сир кисломолочний нежирний (0,2% жиру)', portion: 325, unit: 'г', kcal: 260, protein: 58.5 },
      { id: 'd-cheese', name: "Сири м'які, тверді, плавлені", portion: 75, unit: 'г', kcal: 260, protein: 14.8 },
      { id: 'd-sourcream', name: 'Сметана 15%', portion: 170, unit: 'г', kcal: 255, protein: 5 },
    ],
  },
  {
    id: 'e',
    letter: 'Е',
    color: '#e09eb7',
    products: [
      { id: 'e-sweet-fruit', name: 'Банани, виноград, хурма', portion: 295, unit: 'г', kcal: 280, protein: 3 },
      { id: 'e-fruit', name: 'Фрукти та ягоди', portion: 580, unit: 'г', kcal: 290, protein: 5.8 },
    ],
  },
  {
    id: 'ye',
    letter: 'Є',
    color: '#afb9c3',
    products: [
      { id: 'ye-nuts', name: 'Будь-які горіхи', note: 'рекомендуємо грецькі', portion: 20, unit: 'г', kcal: 120, protein: 4 },
      { id: 'ye-seeds', name: 'Насіння', portion: 20, unit: 'г', kcal: 120, protein: 4 },
    ],
  },
  {
    id: 'zh',
    letter: 'Ж',
    color: '#e1a675',
    products: [
      { id: 'zh-sweet-fruit', name: 'Банани, виноград, хурма, манго', portion: 450, unit: 'г', kcal: 428, protein: 4.5 },
      { id: 'zh-anything', name: 'Будь-що', note: 'солодощі, снеки, ковбаса тощо', portion: 90, unit: 'г', kcal: 450, protein: 4.5 },
      { id: 'zh-spirits', name: 'Міцні алкогольні напої', note: 'не кожного дня!', portion: 100, unit: 'г', kcal: 220, protein: 0 },
      { id: 'zh-beer', name: 'Пиво', note: 'не кожного дня!', portion: 500, unit: 'г', kcal: 216, protein: 0 },
      { id: 'zh-wine', name: 'Сухе вино', note: 'не кожного дня!', portion: 300, unit: 'г', kcal: 208, protein: 0 },
      { id: 'zh-fruit', name: 'Фрукти та ягоди', portion: 850, unit: 'г', kcal: 425, protein: 8.5 },
    ],
  },
]

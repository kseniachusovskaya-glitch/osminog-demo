// Демонстрационные данные. В рабочей версии каталог, цены и остатки
// приходят из кассовой/учётной системы магазина (касса АТОЛ: облако АТОЛ Sigma или подключённая товароучётка).
//
// type:
//   "kg"  — весовой товар: покупатель выбирает вес, цена за кг, точная сумма после взвешивания
//   "pcw" — штучный, но цена по весу (рыба целиком, краб): ~вес одной штуки, цена за кг
//   "pc"  — фиксированная цена за штуку/упаковку
// stock: "in" — в наличии, "low" — мало, "out" — нет
window.SHOP = {
  name: "Осьминог",
  tagline: "Фирменный магазин морепродуктов",
  address: "Москва, ул. Примерная, 1 (адрес демо)",
  hours: "Ежедневно 10:00–22:00",
  phone: "+7 (900) 000-00-00",
  open: 10, close: 22, prepMinutes: 60
};

window.CATEGORIES = [
  { id: "caviar",  name: "Икра",        icon: "caviar" },
  { id: "fish",    name: "Рыба",        icon: "fish" },
  { id: "shrimp",  name: "Креветки",    icon: "shrimp" },
  { id: "crab",    name: "Крабы",       icon: "crab" },
  { id: "mollusc", name: "Моллюски",    icon: "shell" },
  { id: "deli",    name: "Деликатесы",  icon: "octo" }
];

window.PRODUCTS_DEFAULT = [
  // Икра
  { id: 1,  cat: "caviar", name: "Икра горбуши", note: "Камчатка, 1 сорт, развесная", type: "kg", price: 7900, weights: [100, 250, 500, 1000], def: 250, stock: "in", fresh: true },
  { id: 2,  cat: "caviar", name: "Икра кеты", note: "Крупное зерно, развесная", type: "kg", price: 9900, weights: [100, 250, 500, 1000], def: 250, stock: "in", fresh: true },
  { id: 3,  cat: "caviar", name: "Икра нерки", note: "Мелкое яркое зерно, развесная", type: "kg", price: 11500, weights: [100, 250, 500], def: 100, stock: "low" },
  { id: 4,  cat: "caviar", name: "Икра форели", note: "Развесная", type: "kg", price: 8500, weights: [100, 250, 500, 1000], def: 250, stock: "in" },
  { id: 5,  cat: "caviar", name: "Икра щуки", note: "Пробойная, развесная", type: "kg", price: 6900, weights: [100, 250, 500], def: 100, stock: "out" },
  { id: 6,  cat: "caviar", name: "Икра осетровая", note: "Банка 56 г", type: "pc", price: 8500, stock: "low" },

  // Рыба
  { id: 10, cat: "fish", name: "Нерка холодного копчения", note: "Пласт", type: "kg", price: 3900, weights: [300, 500, 1000], def: 500, stock: "in" },
  { id: 11, cat: "fish", name: "Форель слабосолёная", note: "Филе на коже", type: "kg", price: 3400, weights: [300, 500, 1000], def: 500, stock: "in", fresh: true },
  { id: 12, cat: "fish", name: "Палтус холодного копчения", note: "Куском", type: "kg", price: 4200, weights: [300, 500, 1000], def: 500, stock: "in" },
  { id: 13, cat: "fish", name: "Дорадо охлаждённая", note: "Целиком, ~400 г/шт", type: "pcw", price: 1690, approx: 400, stock: "in", fresh: true },
  { id: 14, cat: "fish", name: "Сибас охлаждённый", note: "Целиком, ~450 г/шт", type: "pcw", price: 1590, approx: 450, stock: "in", fresh: true },
  { id: 15, cat: "fish", name: "Скумбрия холодного копчения", note: "~350 г/шт", type: "pcw", price: 1290, approx: 350, stock: "in" },
  { id: 16, cat: "fish", name: "Стейк лосося охлаждённый", note: "~250 г/шт", type: "pcw", price: 3290, approx: 250, stock: "low" },

  // Креветки
  { id: 20, cat: "shrimp", name: "Креветки магаданские", note: "Варёно-мороженые", type: "kg", price: 4900, weights: [500, 1000, 2000], def: 1000, stock: "in" },
  { id: 21, cat: "shrimp", name: "Креветки-ботан", note: "Крупные, в/м", type: "kg", price: 6500, weights: [500, 1000], def: 500, stock: "low" },
  { id: 22, cat: "shrimp", name: "Тигровые креветки 16/20", note: "Сыромороженые, без головы", type: "kg", price: 2400, weights: [500, 1000, 2000], def: 1000, stock: "in" },
  { id: 23, cat: "shrimp", name: "Королевские креветки очищенные", note: "Упаковка 500 г", type: "pc", price: 1290, stock: "in" },

  // Крабы
  { id: 30, cat: "crab", name: "Фаланга камчатского краба", note: "Варёно-мороженая", type: "kg", price: 11900, weights: [500, 1000], def: 500, stock: "in", fresh: true },
  { id: 31, cat: "crab", name: "Краб-стригун опилио", note: "Целиком, ~700 г/шт", type: "pcw", price: 5900, approx: 700, stock: "in" },
  { id: 32, cat: "crab", name: "Мясо краба", note: "Банка 200 г", type: "pc", price: 1950, stock: "in" },

  // Моллюски
  { id: 40, cat: "mollusc", name: "Устрицы Жиллардо №2", note: "Живые, поштучно", type: "pc", price: 690, stock: "in", fresh: true },
  { id: 41, cat: "mollusc", name: "Гребешок магаданский", note: "Филе, в/м", type: "kg", price: 5900, weights: [300, 500, 1000], def: 500, stock: "in" },
  { id: 42, cat: "mollusc", name: "Мидии в раковинах", note: "Варёно-мороженые", type: "kg", price: 690, weights: [500, 1000, 2000], def: 1000, stock: "in" },
  { id: 43, cat: "mollusc", name: "Щупальца осьминога", note: "Отварные", type: "kg", price: 6900, weights: [300, 500, 1000], def: 500, stock: "low" },
  { id: 44, cat: "mollusc", name: "Кальмар, тушка", note: "Очищенный, в/м", type: "kg", price: 690, weights: [500, 1000], def: 1000, stock: "in" },

  // Деликатесы
  { id: 50, cat: "deli", name: "Строганина из муксуна", note: "Нарезка", type: "kg", price: 3900, weights: [200, 300, 500], def: 300, stock: "in" },
  { id: 51, cat: "deli", name: "Сельдь бочковая", note: "Пряного посола, ~350 г/шт", type: "pcw", price: 890, approx: 350, stock: "in" },
  { id: 52, cat: "deli", name: "Тартар из лосося", note: "150 г, готово к подаче", type: "pc", price: 690, stock: "in", fresh: true }
];

import { RECIPES, type AppState, type MarketTier, type Recipe } from "./ritual";

export type RecipeKind = "comida" | "bebida" | "snack" | "infusion";

export type CatalogIngredient = {
  id: string;
  n: string;
  a: string;
  aisle: string;
  q: string;
  /** Precio base realista en pesos colombianos (plaza / D1 / Ara). */
  cop: number;
  synonyms?: string[];
  basic?: boolean;
};

export type PantryItem = { id: string; n: string; a: string; q: string };

export type EnrichedRecipe = Recipe & {
  key: string;
  kind: RecipeKind;
  badge?: string;
  fastSafe?: boolean;
};

export const AISLES = [
  "Proteínas",
  "Frutas y verduras",
  "Lácteos y huevos",
  "Despensa",
  "Bebidas y extras",
  "Grasas saludables",
  "Otros",
] as const;

export const CATALOG: CatalogIngredient[] = [
  // Lácteos y huevos
  { id: "huevos", n: "Huevos", a: "Lácteos y huevos", aisle: "Lácteos y huevos", q: "15 unidades", cop: 8200, synonyms: ["huevo", "claras", "cubeta de huevos"], basic: true },
  { id: "yogur", n: "Yogur griego", a: "Lácteos y huevos", aisle: "Lácteos y huevos", q: "1 pote (450 g)", cop: 7900, synonyms: ["yogur", "yogurt", "yogurt griego", "kumis"] },
  { id: "queso", n: "Queso campesino", a: "Lácteos y huevos", aisle: "Lácteos y huevos", q: "250 g", cop: 5800, synonyms: ["queso", "queso fresco", "cuajada", "mozzarella", "queso rallado"] },
  { id: "leche", n: "Leche", a: "Lácteos y huevos", aisle: "Lácteos y huevos", q: "1 L", cop: 3600, synonyms: ["leche entera", "leche deslactosada", "leche descremada", "leche de almendra", "bebida vegetal"] },

  // Proteínas
  { id: "pollo", n: "Pechuga de pollo", a: "Proteínas", aisle: "Proteínas", q: "500 g (1 lb)", cop: 8900, synonyms: ["pollo", "pechuga", "gallina", "muslos de pollo", "contramuslo"], basic: true },
  { id: "res", n: "Carne de res", a: "Proteínas", aisle: "Proteínas", q: "500 g (1 lb)", cop: 12800, synonyms: ["carne", "posta", "sobrebarriga", "molida", "carne molida"] },
  { id: "pescado", n: "Pescado (tilapia/trucha)", a: "Proteínas", aisle: "Proteínas", q: "2 filetes", cop: 10500, synonyms: ["pescado", "mojarra", "tilapia", "salmón", "trucha", "pescado blanco"] },
  { id: "atun", n: "Atún en agua", a: "Proteínas", aisle: "Proteínas", q: "2 latas", cop: 8400, synonyms: ["atun", "atún", "lata de atún", "atún en lata"] },
  { id: "cerdo", n: "Lomo de cerdo", a: "Proteínas", aisle: "Proteínas", q: "500 g (1 lb)", cop: 9800, synonyms: ["cerdo", "chuleta de cerdo", "pierna de cerdo"] },
  { id: "proteina", n: "Proteína en polvo", a: "Proteínas", aisle: "Proteínas", q: "4 porciones / sobres", cop: 14000, synonyms: ["proteina", "whey", "proteina vegetal", "batido de proteina"] },

  // Frutas y verduras
  { id: "aguacate", n: "Aguacate", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "2 unidades", cop: 5200, synonyms: ["aguacate hass", "palta"], basic: true },
  { id: "ensalada", n: "Espinaca, tomate y pepino", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "Mix semanal", cop: 6200, synonyms: ["espinaca", "tomate", "pepino", "lechuga", "ensalada", "hojas verdes"], basic: true },
  { id: "manzana", n: "Manzana o frutos rojos", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "4–5 porciones", cop: 6500, synonyms: ["manzana", "manzana verde", "frutos rojos", "fresas", "fresa", "mora", "moras", "arándanos", "arandanos"] },
  { id: "banano", n: "Banano", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "6 unidades", cop: 2800, synonyms: ["banana", "plátano", "platano", "guineo"], basic: true },
  { id: "naranja", n: "Naranja", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "1 kg (5 uds)", cop: 3000, synonyms: ["china", "naranjas", "mandarina"] },
  { id: "limon", n: "Limón", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "500 g", cop: 2200, synonyms: ["limones", "limón tahití", "limon tahiti"], basic: true },
  { id: "pina", n: "Piña", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "1 unidad mediana", cop: 4200, synonyms: ["piña oro miel", "pina", "rodajas de piña"] },
  { id: "mango", n: "Mango", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "2 unidades", cop: 3600, synonyms: ["mangos", "mango tommy"] },
  { id: "papaya", n: "Papaya", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "1/2 o 1 pequeña", cop: 4000, synonyms: ["melón", "melon", "sandía", "patilla"] },
  { id: "lulo", n: "Lulo o maracuyá", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "500 g", cop: 3800, synonyms: ["lulo", "maracuya", "maracuyá", "guayaba", "tomate de arbol", "tomate de árbol", "curuba"] },
  { id: "apio", n: "Apio y jengibre", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "1 manojo + raíz", cop: 2600, synonyms: ["apio", "jengibre", "hierbabuena", "menta", "perejil"] },
  { id: "papa", n: "Papa", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "1 kg", cop: 2800, synonyms: ["papas", "papa criolla", "pastusa", "yuca"], basic: true },
  { id: "zanahoria", n: "Zanahoria", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "500 g", cop: 2000, synonyms: ["zanahorias", "remolacha"] },
  { id: "brocoli", n: "Brócoli o coliflor", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "1 unidad", cop: 3400, synonyms: ["brócoli", "brocoli", "coliflor", "habichuela", "calabacín", "zucchini"] },
  { id: "pimenton", n: "Pimentón y cebolla", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "Combo guiso", cop: 3000, synonyms: ["pimentón", "cebolla", "cebolla cabezona", "cebolla larga", "ajo"] },

  // Despensa
  { id: "avena", n: "Avena en hojuelas", a: "Despensa", aisle: "Despensa", q: "500 g", cop: 3200, synonyms: ["avena"], basic: true },
  { id: "arroz", n: "Arroz (o quinoa)", a: "Despensa", aisle: "Despensa", q: "500 g (1 lb)", cop: 2400, synonyms: ["arroz", "quinoa", "arroz integral"], basic: true },
  { id: "pasta", n: "Pasta", a: "Despensa", aisle: "Despensa", q: "500 g", cop: 2900, synonyms: ["espagueti", "espaguetis", "fideos", "pasta integral"] },
  { id: "lentejas", n: "Lentejas o fríjoles", a: "Despensa", aisle: "Despensa", q: "500 g", cop: 3600, synonyms: ["lentejas", "frijoles", "fríjoles", "garbanzos", "arvejas", "legumbres"] },
  { id: "pan", n: "Pan integral o arepas", a: "Despensa", aisle: "Despensa", q: "1 paquete", cop: 4500, synonyms: ["pan", "tortillas", "arepa", "arepas", "pan de molde"] },
  { id: "tostadas", n: "Galletas o tostadas de arroz", a: "Despensa", aisle: "Despensa", q: "1 paquete", cop: 4200, synonyms: ["galletas de arroz", "tostadas", "tostadas integrales", "galletas integrales"] },

  // Bebidas y extras
  { id: "cafe", n: "Café molido", a: "Bebidas y extras", aisle: "Bebidas y extras", q: "250 g", cop: 7200, synonyms: ["cafe", "café", "tinto", "café instantáneo"] },
  { id: "te", n: "Té verde o aromática", a: "Bebidas y extras", aisle: "Bebidas y extras", q: "1 caja x 20", cop: 3500, synonyms: ["te", "té", "té verde", "manzanilla", "aromatica", "aromática", "infusion"] },
  { id: "chia", n: "Semillas de chía o linaza", a: "Bebidas y extras", aisle: "Bebidas y extras", q: "150 g", cop: 4200, synonyms: ["chia", "chía", "linaza", "ajonjolí", "semillas"] },
  { id: "cacao", n: "Cacao puro sin azúcar", a: "Bebidas y extras", aisle: "Bebidas y extras", q: "150 g", cop: 5500, synonyms: ["cacao", "cocoa", "chocolate amargo"] },

  // Grasas saludables
  { id: "nueces", n: "Maní natural o almendras", a: "Grasas saludables", aisle: "Grasas saludables", q: "150 g", cop: 5900, synonyms: ["almendras", "nueces", "aceite de oliva", "maní", "mani", "frutos secos"], basic: true },
  { id: "mani_crema", n: "Mantequilla de maní", a: "Grasas saludables", aisle: "Grasas saludables", q: "1 frasco (250 g)", cop: 7900, synonyms: ["crema de mani", "crema de maní", "mantequilla de mani", "peanut butter"] },
  { id: "aceite", n: "Aceite para cocinar", a: "Grasas saludables", aisle: "Grasas saludables", q: "500 ml", cop: 5400, synonyms: ["aceite", "aceite de girasol", "aceite de coco", "mantequilla"] },
];

export const BASIC_IDS = CATALOG.filter((item) => item.basic).map((item) => item.id);

export const SUGGESTED_MARKET_PLANS = [
  {
    id: "esencial",
    title: "Mercado Esencial (5 días)",
    subtitle: "Comidas completas y rendidoras",
    ids: ["huevos", "pollo", "atun", "arroz", "lentejas", "avena", "papa", "banano", "ensalada", "pimenton", "aguacate", "limon"],
  },
  {
    id: "batidos",
    title: "Frutas, Jugos y Batidos",
    subtitle: "Batidos verdes, jugos y snacks",
    ids: ["ensalada", "pina", "mango", "naranja", "limon", "apio", "banano", "yogur", "chia"],
  },
  {
    id: "completo",
    title: "Mercado Completo (7 días)",
    subtitle: "Comidas + batidos + snacks saludables",
    ids: [
      "huevos", "pollo", "pescado", "atun", "yogur", "queso", "leche",
      "aguacate", "ensalada", "manzana", "banano", "naranja", "limon", "pina", "apio",
      "brocoli", "papa", "zanahoria", "pimenton", "avena", "arroz", "lentejas", "pan", "nueces", "te",
    ],
  },
] as const;

export type SuggestedPlanId = (typeof SUGGESTED_MARKET_PLANS)[number]["id"];

export function tierMultiplier(tier: MarketTier = "economico"): number {
  return tier === "supermercado" ? 1.18 : 1;
}

export function getItemPriceCop(
  id: string,
  baseCop: number,
  priceOverrides: Record<string, number> = {},
  tier: MarketTier = "economico",
): number {
  if (priceOverrides[id] !== undefined) return Math.max(0, Math.round(priceOverrides[id]));
  return Math.max(0, Math.round((baseCop * tierMultiplier(tier)) / 100) * 100);
}

const copFormatter = new Intl.NumberFormat("es-CO", {
  maximumFractionDigits: 0,
});

export function formatCop(amount: number, withCode = false): string {
  const safe = Math.max(0, Math.round(amount));
  return `$${copFormatter.format(safe)}${withCode ? " COP" : ""}`;
}

type PantryRecipe = Omit<Recipe, "r"> & {
  key: string;
  kind: RecipeKind;
  badge?: string;
  fastSafe?: boolean;
  r: string[];
};

const EXTRA_RECIPES: PantryRecipe[] = [
  // COMIDAS
  {
    key: "omelette-verduras", kind: "comida", c: "Primera comida", t: "Omelette de verduras y queso", k: 320, p: "22 g", r: ["huevos", "pimenton", "queso"], time: 12, servings: 1,
    ingredients: ["2 huevos", "1/4 de cebolla picada", "1/4 de pimentón", "2 cucharadas de queso campesino", "Sal, pimienta y un toque de aceite"],
    steps: ["Bate los huevos con sal y pimienta.", "Sofríe la cebolla y el pimentón en sartén antiadherente.", "Vierte los huevos, agrega el queso y cocina tapado a fuego bajo hasta cuajar."],
    tip: "Acompaña con una fruta o té verde para un desayuno muy saciante.",
  },
  {
    key: "huevo-arroz", kind: "comida", c: "Cena", t: "Arroz con huevo y aguacate", k: 410, p: "18 g", r: ["huevos", "arroz", "aguacate"], time: 12, servings: 1,
    ingredients: ["2 huevos", "1/2 taza de arroz cocido", "1/2 aguacate", "Sal y pimienta"],
    steps: ["Calienta el arroz cocido.", "Prepara los huevos revueltos o al gusto.", "Sirve con aguacate en láminas y un toque de limón."],
    tip: "Económica, rápida y perfecta para aprovechar arroz del almuerzo.",
  },
  {
    key: "huevos-sencillos", kind: "comida", c: "Primera comida", t: "Huevos revueltos o tibios", k: 170, p: "13 g", r: ["huevos"], time: 6, servings: 1, badge: "Rápido",
    ingredients: ["2 huevos", "Pizca de sal y pimienta", "1/2 cucharadita de aceite opcional"],
    steps: ["Cocina los huevos en agua hirviendo (7–9 min) o revueltos a fuego suave.", "Sazona al gusto y disfruta caliente."],
    tip: "Una forma muy económica de romper el ayuno con proteína real.",
  },
  {
    key: "pollo-papa", kind: "comida", c: "Almuerzo", t: "Pollo salteado con papa y guiso", k: 500, p: "39 g", r: ["pollo", "papa", "pimenton"], time: 30, servings: 1,
    ingredients: ["140 g de pechuga de pollo", "2 papas medianas", "1/2 cebolla y pimentón", "Especias y sal"],
    steps: ["Corta las papas en cubos y cocínalas en agua o al vapor.", "Sofríe cebolla y pimentón, añade el pollo en trozos y dora bien.", "Mezcla las papas cocidas y ajusta la sazón."],
    tip: "Si tienes ensalada, suma medio plato fresco al lado.",
  },
  {
    key: "pasta-pollo", kind: "comida", c: "Almuerzo", t: "Pasta con pollo y brócoli", k: 540, p: "41 g", r: ["pasta", "pollo", "brocoli"], time: 22, servings: 1,
    ingredients: ["80 g de pasta", "120 g de pollo", "1 taza de brócoli", "Sal, ajo y pimienta"],
    steps: ["Cocina la pasta según el empaque; los últimos 3 min agrega el brócoli.", "Dora el pollo en tiras en sartén.", "Escurre e integra todo con un chorrito de aceite."],
    tip: "Espolvorea queso campesino rallado si tienes en nevera.",
  },
  {
    key: "lentejas-guiso", kind: "comida", c: "Almuerzo", t: "Guiso casero de lentejas", k: 410, p: "24 g", r: ["lentejas", "zanahoria", "pimenton"], time: 30, servings: 2, badge: "Económico",
    ingredients: ["1 taza de lentejas", "1 zanahoria en cubos", "1/2 cebolla y pimentón", "Sal y comino"],
    steps: ["Lava las lentejas.", "Sofríe cebolla, pimentón y zanahoria.", "Agrega las lentejas y 3 tazas de agua; cocina 25 min hasta suavizar."],
    tip: "Rinde 2 porciones: guarda una en recipiente hermético para llevar a la oficina.",
  },
  {
    key: "arroz-lentejas", kind: "comida", c: "Almuerzo", t: "Arroz con lentejas", k: 430, p: "20 g", r: ["arroz", "lentejas"], time: 25, servings: 1, badge: "Económico",
    ingredients: ["1/2 taza de arroz cocido", "1 taza de lentejas cocidas", "Sal y especias al gusto"],
    steps: ["Cocina las lentejas en agua con sal hasta ablandar.", "Mezcla con el arroz caliente y agrega un toque de limón o aguacate si tienes."],
    tip: "Excelente proteína vegetal muy rendidora.",
  },
  {
    key: "pescado-verduras", kind: "comida", c: "Cena", t: "Pescado a la plancha con brócoli y papa", k: 380, p: "34 g", r: ["pescado", "brocoli", "papa"], time: 22, servings: 1,
    ingredients: ["1 filete de pescado", "1 taza de brócoli", "1 papa mediana", "Limón y sal"],
    steps: ["Cocina la papa en rodajas y el brócoli al vapor.", "Asa el pescado 4 min por lado hasta que se desmenuce fácil.", "Sirve con gotas de limón."],
    tip: "Cena ligera ideal 1 hora antes de iniciar tu ayuno.",
  },
  {
    key: "pan-aguacate", kind: "comida", c: "Primera comida", t: "Arepa o pan integral con aguacate y huevo", k: 350, p: "17 g", r: ["pan", "aguacate", "huevos"], time: 8, servings: 1,
    ingredients: ["1 arepa o rebanada de pan integral", "1/2 aguacate", "1 huevo", "Sal y limón"],
    steps: ["Calienta el pan o la arepa.", "Aplasta el aguacate con sal y unas gotas de limón.", "Corona con el huevo cocido o revuelto."],
    tip: "Te mantiene con energía estable toda la mañana.",
  },
  {
    key: "res-ensalada", kind: "comida", c: "Almuerzo", t: "Carne de res a la plancha con ensalada", k: 460, p: "36 g", r: ["res", "ensalada", "papa"], time: 22, servings: 1,
    ingredients: ["120 g de res", "2 tazas de ensalada fresca", "1 papa cocida", "Sal, pimienta y limón"],
    steps: ["Cocina la papa.", "Sella la carne en sartén caliente al punto deseado.", "Sirve con ensalada fresca aliñada con limón."],
    tip: "Puedes cortarla en tiras para llevar en tu lonchera.",
  },
  {
    key: "cerdo-verduras", kind: "comida", c: "Cena", t: "Lomo de cerdo salteado con verduras", k: 440, p: "32 g", r: ["cerdo", "pimenton", "zanahoria"], time: 20, servings: 1,
    ingredients: ["120 g de lomo de cerdo", "1/2 zanahoria en tiras", "Pimentón y cebolla", "Sal y pimienta"],
    steps: ["Corta el cerdo en tiras finas y sazona.", "Saltea con cebolla, pimentón y zanahoria hasta cocción completa."],
    tip: "El lomo de cerdo es magro y mucho más económico que otros cortes.",
  },
  {
    key: "sopa-verduras", kind: "comida", c: "Cena", t: "Sopa casera de verduras con res", k: 340, p: "26 g", r: ["res", "zanahoria", "papa", "pimenton"], time: 30, servings: 2,
    ingredients: ["100 g de res", "1 zanahoria", "1 papa", "Cebolla larga y cilantro"],
    steps: ["Hierve la res con cebolla en 4 tazas de agua.", "Agrega papa y zanahoria en cubos y cocina 20 min."],
    tip: "Reconfortante, ligera y rendidora para dos noches.",
  },
  {
    key: "papa-huevo", kind: "comida", c: "Cena", t: "Papa guisada con huevo", k: 370, p: "16 g", r: ["papa", "huevos", "pimenton"], time: 18, servings: 1,
    ingredients: ["2 papas", "2 huevos", "Cebolla y pimentón", "Sal"],
    steps: ["Cocina las papas en cubos con el guiso y poca agua.", "Agrega los huevos batidos y revuelve hasta cuajar."],
    tip: "Súper económica y llena bastante.",
  },
  {
    key: "leche-avena", kind: "comida", c: "Primera comida", t: "Avena caliente con leche y banano", k: 325, p: "15 g", r: ["avena", "leche", "banano"], time: 7, servings: 1,
    ingredients: ["1/2 taza de avena", "1 taza de leche", "1/2 o 1 banano", "Canela opcional"],
    steps: ["Calienta la leche con la avena 5 min a fuego medio.", "Sirve con el banano en rodajas y canela."],
    tip: "El banano maduro endulza natural sin necesidad de azúcar.",
  },
  {
    key: "atun-ensalada-rapida", kind: "comida", c: "Almuerzo", t: "Ensalada fresca de atún y limón", k: 290, p: "28 g", r: ["atun", "ensalada"], time: 6, servings: 1, badge: "Sin fogón",
    ingredients: ["1 lata de atún en agua escurrida", "2 tazas de espinaca, tomate y pepino", "Limón y sal"],
    steps: ["Lava y pica las verduras.", "Mezcla con el atún escurrido, sal y limón."],
    tip: "Ideal para días ocupados en oficina.",
  },

  // BATIDOS VERDES, JUGOS NATURALES Y BATIDOS DE PROTEÍNA
  {
    key: "batido-verde-pina", kind: "bebida", c: "Batido verde", t: "Batido verde de piña, espinaca y limón", k: 135, p: "3 g", r: ["ensalada", "pina", "limon"], time: 5, servings: 1, badge: "Digestivo",
    ingredients: ["1 taza de espinaca fresca y 4 rodajas de pepino", "1 taza de piña en cubos", "Jugo de 1/2 limón", "1 vaso de agua fría y hielo"],
    steps: ["Lava muy bien la espinaca y el pepino.", "Licúa todos los ingredientes con el agua fría por 45 segundos.", "Tómalo sin colar para aprovechar toda la fibra."],
    tip: "Agrégalo en tu primera comida o a media mañana; no necesita azúcar.",
  },
  {
    key: "batido-verde-manzana", kind: "bebida", c: "Batido verde", t: "Batido verde detox de manzana y apio", k: 120, p: "3 g", r: ["ensalada", "manzana", "apio"], time: 5, servings: 1, badge: "Alto en fibra",
    ingredients: ["1 puñado de espinaca", "1 manzana verde en trozos", "1 tallo de apio y un trocito de jengibre", "1 vaso de agua fría"],
    steps: ["Lava y trocea todo (sin semillas de la manzana).", "Licúa hasta lograr textura suave y bebe de inmediato sin colar."],
    tip: "Unas gotas de limón evitan que se oxide y realzan el sabor.",
  },
  {
    key: "batido-pepino-apio", kind: "bebida", c: "Batido verde", t: "Jugo verde ligero de pepino, apio y limón", k: 55, p: "2 g", r: ["ensalada", "apio", "limon"], time: 4, servings: 1, badge: "Muy ligero",
    ingredients: ["1/2 pepino con cáscara lavada", "1 tallo de apio", "1 rodajita de jengibre", "Jugo de 1 limón y 1 vaso de agua"],
    steps: ["Licúa todo con agua bien fría y hielo.", "Sirve al instante."],
    tip: "Refrescante y muy bajo en calorías para hidratarte en la tarde.",
  },
  {
    key: "batido-proteina-banano", kind: "bebida", c: "Batido de proteína", t: "Batido de proteína con banano y leche", k: 295, p: "30 g", r: ["proteina", "banano", "leche"], time: 3, servings: 1, badge: "Alto en proteína",
    ingredients: ["1 scoop (porción) de proteína en polvo", "1 banano congelado o fresco", "1 taza de leche (o agua)", "Hielo y canela al gusto"],
    steps: ["Coloca primero el líquido en la licuadora.", "Agrega la proteína, el banano y hielo; licúa 30 segundos."],
    tip: "Excelente para romper ayuno con prisa o después de entrenar.",
  },
  {
    key: "batido-proteico-yogur-avena", kind: "bebida", c: "Batido de proteína", t: "Batido proteico natural (sin polvo)", k: 310, p: "20 g", r: ["yogur", "banano", "avena"], time: 4, servings: 1, badge: "Saciante",
    ingredients: ["3/4 de taza de yogur griego natural", "1 banano", "2 cucharadas de avena", "1/2 taza de agua fría o leche y canela"],
    steps: ["Licúa todo 40 segundos hasta que quede cremoso.", "Ajusta el agua según lo espeso que te guste."],
    tip: "Alternativa económica cuando no tienes proteína en polvo.",
  },
  {
    key: "batido-proteico-frutos", kind: "bebida", c: "Batido de proteína", t: "Smoothie proteico de frutos rojos y chía", k: 245, p: "18 g", r: ["yogur", "manzana", "chia"], time: 4, servings: 1, badge: "Antioxidante",
    ingredients: ["3/4 de taza de yogur griego", "1 taza de fresas/mora o manzana", "1 cucharadita de chía", "1/2 vaso de agua o leche"],
    steps: ["Licúa el yogur, la fruta y el líquido.", "Sirve con la chía por encima y deja reposar 5 min."],
    tip: "Rico en fibra, proteína y muy bueno para cuidar la piel.",
  },
  {
    key: "batido-cacao-mani", kind: "bebida", c: "Batido de proteína", t: "Batido cremoso de cacao, banano y maní", k: 330, p: "14 g", r: ["banano", "leche", "mani_crema", "cacao"], time: 4, servings: 1, badge: "Quita antojos",
    ingredients: ["1 banano maduro", "1 taza de leche", "1 cucharada de mantequilla de maní", "1 cucharadita de cacao puro sin azúcar"],
    steps: ["Licúa todos los ingredientes con 3 cubos de hielo hasta espumar.", "Sirve frío."],
    tip: "Sabe a malteada de chocolate saludable, sin azúcar añadida.",
  },
  {
    key: "batido-yogur-mango", kind: "bebida", c: "Batido natural", t: "Lassi / batido cremoso de mango y yogur", k: 220, p: "14 g", r: ["mango", "yogur"], time: 4, servings: 1,
    ingredients: ["1 taza de mango maduro en cubos", "1/2 taza de yogur griego", "1/2 vaso de agua fría y hielo"],
    steps: ["Licúa todo hasta que quede sedoso.", "Tómalo bien frío como snack o desayuno ligero."],
    tip: "También queda delicioso con papaya o piña.",
  },
  {
    key: "jugo-naranja-zanahoria", kind: "bebida", c: "Jugo natural", t: "Jugo de naranja y zanahoria (vitamina C)", k: 135, p: "2 g", r: ["naranja", "zanahoria"], time: 5, servings: 1, badge: "Defensas y piel",
    ingredients: ["2 naranjas exprimidas", "1/2 zanahoria pelada y picada", "1/2 vaso de agua fría"],
    steps: ["Exprime las naranjas.", "Licúa el jugo con la zanahoria y el agua; sirve enseguida sin azúcar."],
    tip: "Preferible acompañar con una proteína (como huevo o queso) para evitar picos de glucosa.",
  },
  {
    key: "jugo-naranja", kind: "bebida", c: "Jugo natural", t: "Jugo natural de naranja recién exprimida", k: 95, p: "1 g", r: ["naranja"], time: 3, servings: 1,
    ingredients: ["2 naranjas frescas", "Hielo opcional"],
    steps: ["Corta y exprime las naranjas.", "Conserva la pulpa y tómalo sin agregar azúcar."],
    tip: "Comer los gajos enteros aporta aún más fibra.",
  },
  {
    key: "jugo-mango", kind: "bebida", c: "Jugo natural", t: "Jugo natural de mango en agua (sin azúcar)", k: 115, p: "1 g", r: ["mango"], time: 4, servings: 1,
    ingredients: ["1 taza de mango maduro", "1 vaso de agua fría y hielo", "Gotas de limón opcional"],
    steps: ["Pela y corta el mango.", "Licúa con agua fría y hielo. No requiere azúcar."],
    tip: "Las gotas de limón lo hacen súper refrescante.",
  },
  {
    key: "jugo-papaya", kind: "bebida", c: "Jugo natural", t: "Batido digestivo de papaya en agua", k: 90, p: "1 g", r: ["papaya"], time: 4, servings: 1, badge: "Digestivo",
    ingredients: ["1 taza de papaya madura", "1 vaso de agua fría", "1 cucharadita de chía o limón opcional"],
    steps: ["Retira las semillas y licúa la papaya con agua fría.", "Bebe sin colar."],
    tip: "Muy suave para el estómago en la mañana.",
  },
  {
    key: "jugo-lulo", kind: "bebida", c: "Jugo natural", t: "Jugo refrescante de lulo o maracuyá", k: 70, p: "1 g", r: ["lulo"], time: 4, servings: 1,
    ingredients: ["2 lulos o pulpa de 1 maracuyá", "1 vaso de agua fría y hielo"],
    steps: ["Licúa suavemente con agua fría (poco tiempo si es maracuyá).", "Cuela solo las semillas duras si lo prefieres y sirve bien frío."],
    tip: "Bajo en calorías y delicioso para acompañar el almuerzo.",
  },
  {
    key: "jugo-pina-natural", kind: "bebida", c: "Jugo natural", t: "Agua fresca de piña natural", k: 95, p: "1 g", r: ["pina"], time: 4, servings: 1,
    ingredients: ["1 taza de piña fresca", "1 vaso grande de agua fría y hielo"],
    steps: ["Licúa la piña con el agua fría y hielo.", "Sirve sin azúcar."],
    tip: "Si tienes hierbabuena o limón, queda espectacular.",
  },
  {
    key: "limonada-chia", kind: "bebida", c: "Bebida fresca", t: "Limonada fresca con chía", k: 60, p: "2 g", r: ["limon", "chia"], time: 3, servings: 1, badge: "Hidratante",
    ingredients: ["Jugo de 1 limón", "1 cucharadita de semillas de chía", "1 vaso grande de agua fría"],
    steps: ["Disuelve la chía en el agua y deja hidratar 10 minutos.", "Agrega el jugo de limón, hielo y mezcla."],
    tip: "Te da saciedad y ayuda a cumplir tu meta diaria de agua.",
  },

  // INFUSIONES Y BEBIDAS PARA AYUNO
  {
    key: "agua-limon-jengibre", kind: "infusion", c: "Para ayuno", t: "Agua tibia o fría de limón y jengibre", k: 10, p: "0 g", r: ["limon", "apio"], time: 3, servings: 1, badge: "No rompe ayuno", fastSafe: true,
    ingredients: ["1 vaso de agua", "Unas gotas de limón fresco", "2 láminas finas de jengibre"],
    steps: ["Infusiona el jengibre en agua tibia 5 min (o fría con hielo).", "Añade las gotas de limón sin endulzante."],
    tip: "Ideal en la mañana para hidratarte durante tu ventana de ayuno.",
  },
  {
    key: "limonada-natural-ayuno", kind: "infusion", c: "Para ayuno", t: "Agua con gotas de limón (sin azúcar)", k: 5, p: "0 g", r: ["limon"], time: 1, servings: 1, badge: "No rompe ayuno", fastSafe: true,
    ingredients: ["1 vaso grande de agua", "Jugo de 1/4 o 1/2 limón", "Pizca mínima de sal opcional"],
    steps: ["Mezcla el agua fría o al clima con las gotas de limón.", "No agregues miel ni azúcar."],
    tip: "Ayuda a controlar la sed en oficina.",
  },
  {
    key: "te-verde-limon", kind: "infusion", c: "Para ayuno", t: "Té verde o aromática fría con limón", k: 5, p: "0 g", r: ["te"], time: 4, servings: 1, badge: "No rompe ayuno", fastSafe: true,
    ingredients: ["1 bolsita de té verde o aromática", "1 taza de agua caliente", "Hielo y gotas de limón opcional"],
    steps: ["Infusiona la bolsita 3 minutos sin hervir de más.", "Disfruta caliente o sobre un vaso con hielo."],
    tip: "Aporta foco suave y calma antojos entre comidas.",
  },
  {
    key: "cafe-frio-ayuno", kind: "infusion", c: "Para ayuno", t: "Café negro o iced coffee sin azúcar", k: 5, p: "0 g", r: ["cafe"], time: 4, servings: 1, badge: "No rompe ayuno", fastSafe: true,
    ingredients: ["1 taza de café negro recién preparado", "Hielo opcional", "Pizca de canela opcional"],
    steps: ["Prepara el café filtrado o en prensa.", "Tómalo caliente o viértelo sobre hielo sin leche ni azúcar."],
    tip: "Evita tomarlo muy tarde si quieres proteger tu descanso nocturno.",
  },

  // SNACKS SALUDABLES
  {
    key: "snack-banano-mani", kind: "snack", c: "Snack saludable", t: "Banano con mantequilla de maní", k: 205, p: "6 g", r: ["banano", "mani_crema"], time: 2, servings: 1, badge: "Energía",
    ingredients: ["1 banano mediano", "1 cucharada de mantequilla de maní natural", "Canela opcional"],
    steps: ["Corta el banano en rodajas.", "Unta la mantequilla de maní y espolvorea canela."],
    tip: "Excelente antes de caminar o cuando llega el antojo dulce de las 4 pm.",
  },
  {
    key: "snack-tostada-aguacate", kind: "snack", c: "Snack saludable", t: "Tostadas de arroz con aguacate", k: 185, p: "4 g", r: ["tostadas", "aguacate"], time: 3, servings: 1, badge: "Crujiente",
    ingredients: ["2 tostadas de arroz", "1/3 de aguacate", "Sal, pimienta y limón"],
    steps: ["Machaca el aguacate con sal y limón.", "Unta sobre las tostadas justo antes de comer."],
    tip: "Suma 1 huevo cocido o atún si quieres volverlo comida completa.",
  },
  {
    key: "snack-zanahoria-limon", kind: "snack", c: "Snack saludable", t: "Bastones de zanahoria con limón y sal", k: 65, p: "1 g", r: ["zanahoria", "limon"], time: 4, servings: 1, badge: "Oficina",
    ingredients: ["1 zanahoria grande", "Jugo de 1/2 limón", "Pizca de sal o pimienta"],
    steps: ["Pela y corta la zanahoria en palitos.", "Agrega limón y sal para picar frente al computador."],
    tip: "Calma las ganas de masticar algo crocante con muy pocas calorías.",
  },
  {
    key: "snack-yogur-banano-nueces", kind: "snack", c: "Snack saludable", t: "Yogur griego con banano y maní", k: 250, p: "16 g", r: ["yogur", "banano", "nueces"], time: 3, servings: 1, badge: "Alto en proteína",
    ingredients: ["3/4 de taza de yogur griego", "1/2 banano", "1 puñado pequeño de maní o almendras"],
    steps: ["Sirve el yogur en un vaso o bol.", "Añade el banano picado y los frutos secos."],
    tip: "Si tienes alergia al maní o frutos secos, cámbialo por chía.",
  },
  {
    key: "snack-queso-fruta", kind: "snack", c: "Snack saludable", t: "Queso campesino con manzana", k: 200, p: "13 g", r: ["queso", "manzana"], time: 3, servings: 1,
    ingredients: ["60 g de queso campesino", "1 manzana o porción de fruta"],
    steps: ["Corta en cubos el queso y la manzana.", "Disfruta despacio en tu pausa de la tarde."],
    tip: "Muy buena combinación de proteína y fibra.",
  },
  {
    key: "snack-pan-queso", kind: "snack", c: "Snack saludable", t: "Arepa o pan integral con queso fresco", k: 230, p: "12 g", r: ["pan", "queso"], time: 4, servings: 1,
    ingredients: ["1 arepa delgada o 1 rebanada de pan integral", "50 g de queso campesino"],
    steps: ["Calienta el pan o arepa en sartén con el queso encima hasta tibiar."],
    tip: "Acompaña con café negro o aromática sin azúcar.",
  },
  {
    key: "snack-nueces", kind: "snack", c: "Snack saludable", t: "Puñado de maní natural o almendras", k: 160, p: "6 g", r: ["nueces"], time: 1, servings: 1, badge: "Para llevar",
    ingredients: ["25 g (un puñado cerrado) de maní natural o almendras"],
    steps: ["Sirve una porción medida en un recipiente pequeño."],
    tip: "Práctico para tener en el bolso o cajón del escritorio.",
  },
  {
    key: "snack-fruta-banano", kind: "snack", c: "Snack saludable", t: "Banano con canela", k: 105, p: "1 g", r: ["banano"], time: 1, servings: 1,
    ingredients: ["1 banano mediano", "Canela en polvo opcional"],
    steps: ["Pela y disfruta tal cual o en rodajas con canela."],
    tip: "Rápido, económico y rico en potasio.",
  },
  {
    key: "snack-fruta-manzana", kind: "snack", c: "Snack saludable", t: "Gajos de manzana con canela", k: 85, p: "0 g", r: ["manzana"], time: 2, servings: 1,
    ingredients: ["1 manzana lavada", "Pizca de canela"],
    steps: ["Corta en gajos y espolvorea canela."],
    tip: "Si tienes yogur griego, úsalo como dip.",
  },
];

export const PANTRY_RECIPES: EnrichedRecipe[] = [
  ...RECIPES.map((recipe, index) => ({
    ...recipe,
    key: `base-${index}`,
    kind: (recipe.c === "Entre horas" ? "snack" : "comida") as RecipeKind,
  })),
  ...EXTRA_RECIPES,
];

function normalize(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function singularize(value: string) {
  if (value.endsWith("ces")) return `${value.slice(0, -3)}z`;
  if (value.endsWith("s") && value.length > 3 && !value.endsWith("es")) return value.slice(0, -1);
  if (value.endsWith("es") && value.length > 4) return value.slice(0, -2);
  return value;
}

export function matchCatalogItem(raw: string): CatalogIngredient | undefined {
  const text = normalize(raw);
  if (!text) return undefined;
  const singular = singularize(text);
  return CATALOG.find((item) => {
    const names = [item.n, item.id, ...(item.synonyms ?? [])].map((entry) => normalize(entry));
    return names.some((name) => name === text || name === singular || singularize(name) === singular || (text.includes(name) && name.length > 3));
  });
}

export type PantryIngredient = { id: string; n: string; a: string; q: string; custom?: boolean };

export function getPantry(state: AppState): PantryIngredient[] {
  const custom = state.customFoods
    .filter((food) => state.foods.includes(food.id))
    .map((food) => ({ id: food.id, n: food.n, a: food.a || "Otros", q: food.q || "", custom: true }));
  const catalog = state.foods
    .map((id) => CATALOG.find((item) => item.id === id))
    .filter((item): item is CatalogIngredient => Boolean(item))
    .map((item) => ({ id: item.id, n: item.n, a: item.a, q: item.q }));
  return [...catalog, ...custom];
}

export type RecipeMatch = {
  recipe: EnrichedRecipe;
  have: string[];
  missing: string[];
  matchedCustom: boolean;
};

export function recipeName(id: string): string {
  return CATALOG.find((item) => item.id === id)?.n ?? id;
}

export function matchRecipes(pantry: PantryIngredient[]): RecipeMatch[] {
  const pantryIds = new Set(pantry.map((item) => item.id));
  return PANTRY_RECIPES.map((recipe) => {
    const missing = recipe.r.filter((id) => !pantryIds.has(id));
    const have = recipe.r.filter((id) => pantryIds.has(id));
    const matchedCustom =
      missing.length > 0 &&
      pantry.some((item) => item.custom && item.n && recipe.r.some((id) => normalize(item.n).includes(normalize(recipeName(id)))));
    return { recipe, have, missing, matchedCustom };
  });
}

export function partitionRecipes(pantry: PantryIngredient[]) {
  const matches = matchRecipes(pantry);
  const ready = matches
    .filter((match) => match.missing.length === 0)
    // Priorizar platos más completos primero sobre snacks de 1 ingrediente
    .sort((a, b) => b.have.length - a.have.length);
  const maxMissing = pantry.length === 0 ? 3 : 2;
  const almost = matches
    .filter((match) => match.missing.length > 0 && match.missing.length <= maxMissing)
    .sort((a, b) => a.missing.length - b.missing.length || b.have.length - a.have.length);
  return { ready, almost, all: matches };
}

export type MarketItem = {
  id: string;
  n: string;
  a: string;
  q: string;
  cop: number;
  checked: boolean;
  source: string;
  custom?: boolean;
};

export function buildMarketList(
  pantry: PantryIngredient[],
  recipeKeys: string[],
  checkedIds: string[],
  plannedItems: { id: string; source?: string }[] = [],
  customItems: { id: string; n: string; a: string; q: string; cop: number }[] = [],
  priceOverrides: Record<string, number> = {},
  tier: MarketTier = "economico",
): MarketItem[] {
  const pantryIds = new Set(pantry.map((item) => item.id));
  const needed = new Map<string, MarketItem>();

  const upsertCatalogItem = (id: string, source: string) => {
    if (pantryIds.has(id)) return;
    const catalog = CATALOG.find((item) => item.id === id);
    if (!catalog) return;
    const cop = getItemPriceCop(id, catalog.cop, priceOverrides, tier);
    const existing = needed.get(id);
    if (existing) {
      if (source && !existing.source.includes(source)) {
        existing.source = existing.source ? `${existing.source}, ${source}` : source;
      }
    } else {
      needed.set(id, {
        id,
        n: catalog.n,
        a: catalog.a,
        q: catalog.q,
        cop,
        checked: checkedIds.includes(id),
        source: source || "Lista sugerida",
      });
    }
  };

  plannedItems.forEach((entry) => upsertCatalogItem(entry.id, entry.source ?? "Lista para mercar"));

  recipeKeys.forEach((key) => {
    const recipe = PANTRY_RECIPES.find((item) => item.key === key);
    recipe?.r.forEach((id) => upsertCatalogItem(id, recipe.t));
  });

  customItems.forEach((custom) => {
    const cop = priceOverrides[custom.id] !== undefined ? priceOverrides[custom.id] : custom.cop;
    needed.set(custom.id, {
      id: custom.id,
      n: custom.n,
      a: custom.a || "Otros",
      q: custom.q || "1 unidad",
      cop: Math.max(0, cop || 0),
      checked: checkedIds.includes(custom.id),
      source: "Agregado por ti",
      custom: true,
    });
  });

  return Array.from(needed.values()).sort((a, b) => {
    const leftIdx = AISLES.indexOf(a.a as (typeof AISLES)[number]);
    const rightIdx = AISLES.indexOf(b.a as (typeof AISLES)[number]);
    const aisleDiff = (leftIdx === -1 ? 99 : leftIdx) - (rightIdx === -1 ? 99 : rightIdx);
    return aisleDiff !== 0 ? aisleDiff : a.n.localeCompare(b.n, "es");
  });
}

export function summarizeMarketCosts(items: MarketItem[]) {
  const totalCop = items.reduce((sum, item) => sum + item.cop, 0);
  const inCartCop = items.filter((item) => item.checked).reduce((sum, item) => sum + item.cop, 0);
  const pendingCop = Math.max(0, totalCop - inCartCop);
  const lowRangeCop = Math.round((totalCop * 0.9) / 500) * 500;
  const highRangeCop = Math.round((totalCop * 1.12) / 500) * 500;
  return { totalCop, pendingCop, inCartCop, lowRangeCop, highRangeCop };
}

const AISLE_ICONS: Record<string, string> = {
  "Proteínas": "🥩",
  "Frutas y verduras": "🥬",
  "Lácteos y huevos": "🥚",
  "Despensa": "🌾",
  "Bebidas y extras": "🍵",
  "Grasas saludables": "🥑",
  "Otros": "🛍️",
};

export function formatWhatsAppMarketMessage(
  items: MarketItem[],
  options: { onlyPending?: boolean; profileName?: string; tier?: MarketTier } = {},
): string {
  const filtered = options.onlyPending ? items.filter((item) => !item.checked) : items;
  const dateLabel = new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
  const header = options.profileName
    ? `🛒 *Lista de Mercado · ${options.profileName} (Mi Ritual)*`
    : "🛒 *Lista de Mercado · Mi Ritual*";
  const lines: string[] = [header, `📅 ${dateLabel}`];

  AISLES.forEach((aisleName) => {
    const group = filtered.filter((item) => item.a === aisleName);
    if (!group.length) return;
    lines.push("");
    lines.push(`${AISLE_ICONS[aisleName] ?? "•"} *${aisleName}*`);
    group.forEach((item) => {
      const box = item.checked ? "☑️" : "⬜";
      const priceText = item.cop > 0 ? ` — ~${formatCop(item.cop)}` : "";
      lines.push(`${box} ${item.n} (${item.q})${priceText}`);
    });
  });

  const { totalCop, pendingCop, lowRangeCop, highRangeCop } = summarizeMarketCosts(filtered);
  const tierLabel = options.tier === "supermercado" ? "Supermercado" : "Plaza / D1 / Ara";
  lines.push("");
  lines.push(`💰 *Total estimado (${tierLabel}):* ~${formatCop(totalCop, true)}`);
  if (!options.onlyPending && pendingCop !== totalCop) {
    lines.push(`🛍️ *Pendiente por comprar:* ~${formatCop(pendingCop, true)}`);
  }
  if (totalCop > 0) {
    lines.push(`📊 _Rango aprox. en Colombia: ${formatCop(lowRangeCop)} – ${formatCop(highRangeCop)} COP_`);
  }

  return lines.join("\n");
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function suggestMissingIngredients(pantry: PantryIngredient[]): string[] {
  const missingCount = new Map<string, number>();
  partitionRecipes(pantry).almost.forEach((match) =>
    match.missing.forEach((id) => missingCount.set(id, (missingCount.get(id) ?? 0) + 1)),
  );
  return Array.from(missingCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([id]) => id);
}

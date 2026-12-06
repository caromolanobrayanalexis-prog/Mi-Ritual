import { RECIPES, type AppState, type Recipe } from "./ritual";

/**
 * La despensa es la fuente de la verdad: las ideas de comida se derivan de lo que
 * realmente hay en casa. Un ingrediente de catálogo agrupa sinónimos de uso cotidiano
 * para que escribir "pechuga", "gallina" o "pollo" reconozca lo mismo.
 */
export type CatalogIngredient = {
  id: string;
  n: string;
  a: string;
  aisle: string;
  q: string;
  /** Precio estimado promedio en pesos colombianos (COP). */
  cop: number;
  synonyms?: string[];
  basic?: boolean;
};

export type PantryItem = { id: string; n: string; a: string; q: string };

export type EnrichedRecipe = Recipe & { key: string };

export const AISLES = ["Proteínas", "Frutas y verduras", "Despensa", "Grasas saludables", "Lácteos y huevos", "Otros"] as const;

export const CATALOG: CatalogIngredient[] = [
  { id: "huevos", n: "Huevos", a: "Lácteos y huevos", aisle: "Lácteos y huevos", q: "1 cubeta x 30", cop: 18500, synonyms: ["huevo", "claras"], basic: true },
  { id: "pollo", n: "Pollo", a: "Proteínas", aisle: "Proteínas", q: "1 kg", cop: 19500, synonyms: ["pechuga", "gallina", "muslos de pollo", "contramuslo"], basic: true },
  { id: "res", n: "Carne de res", a: "Proteínas", aisle: "Proteínas", q: "500 g", cop: 18000, synonyms: ["carne", "posta", "sobrebarriga", "molida", "carne molida"] },
  { id: "pescado", n: "Pescado", a: "Proteínas", aisle: "Proteínas", q: "2 filetes", cop: 17500, synonyms: ["mojarra", "tilapia", "salmón", "trucha", "pescado blanco"] },
  { id: "atun", n: "Atún en lata", a: "Proteínas", aisle: "Proteínas", q: "2 latas", cop: 13000, synonyms: ["lata de atún", "atún en agua"] },
  { id: "cerdo", n: "Cerdo", a: "Proteínas", aisle: "Proteínas", q: "500 g", cop: 14500, synonyms: ["lomo de cerdo", "chuleta de cerdo", "pierna de cerdo"] },
  { id: "yogur", n: "Yogur griego", a: "Lácteos y huevos", aisle: "Lácteos y huevos", q: "1 pote", cop: 14500, synonyms: ["yogur", "yogurt", "yogurt griego", "kumis"] },
  { id: "queso", n: "Queso", a: "Lácteos y huevos", aisle: "Lácteos y huevos", q: "250 g", cop: 9500, synonyms: ["queso fresco", "cuajada", "queso mozzarella", "queso rallado"] },
  { id: "leche", n: "Leche", a: "Lácteos y huevos", aisle: "Lácteos y huevos", q: "1 L", cop: 4800, synonyms: ["leche entera", "leche deslactosada", "leche de almendra"] },
  { id: "aguacate", n: "Aguacate", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "3 unidades", cop: 9500, synonyms: ["aguacate hass", "palta"], basic: true },
  { id: "ensalada", n: "Espinaca, tomate y pepino", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "Mix para 5 días", cop: 11500, synonyms: ["espinaca", "tomate", "pepino", "lechuga", "ensalada verde"], basic: true },
  { id: "manzana", n: "Manzanas y frutos rojos", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "5 porciones", cop: 13500, synonyms: ["manzana", "frutos rojos", "fresas", "mora", "arándanos", "moras"] },
  { id: "banano", n: "Banano", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "6 unidades", cop: 4500, synonyms: ["banana", "plátano", "guineo"], basic: true },
  { id: "naranja", n: "Naranja", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "4 unidades", cop: 4200, synonyms: ["china", "naranjas"] },
  { id: "papa", n: "Papa", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "1 kg", cop: 4500, synonyms: ["papas", "papa criolla", "pastusa"], basic: true },
  { id: "zanahoria", n: "Zanahoria", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "1 paquete", cop: 3500, synonyms: ["zanahorias", "culantro", "verduras para sopas"] },
  { id: "brocoli", n: "Brócoli y coliflor", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "1 unidad", cop: 6500, synonyms: ["brócoli", "coliflor", "habichuela", "judía"] },
  { id: "pimenton", n: "Pimentón y cebolla", a: "Frutas y verduras", aisle: "Frutas y verduras", q: "Combo guiso", cop: 5500, synonyms: ["pimentón", "cebolla", "cebolla cabezona", "cebolla larga", "ajo"] },
  { id: "avena", n: "Avena en hojuelas", a: "Despensa", aisle: "Despensa", q: "500 g", cop: 5200, synonyms: ["avena"], basic: true },
  { id: "arroz", n: "Arroz o quinoa", a: "Despensa", aisle: "Despensa", q: "1 paquete", cop: 5200, synonyms: ["arroz", "quinoa", "arroz integral"], basic: true },
  { id: "pasta", n: "Pasta", a: "Despensa", aisle: "Despensa", q: "500 g", cop: 4800, synonyms: ["espagueti", "espaguetis", "fideos", "pasta integral", "lasaña"] },
  { id: "lentejas", n: "Lentejas y legumbres", a: "Despensa", aisle: "Despensa", q: "500 g", cop: 5500, synonyms: ["lentejas", "frijoles", "fríjoles", "garbanzos", "arvejas", "legumbres"] },
  { id: "pan", n: "Pan integral o arepas", a: "Despensa", aisle: "Despensa", q: "1 paquete", cop: 7800, synonyms: ["pan", "tortillas", "arepa", "arepas", "pan de molde"] },
  { id: "nueces", n: "Almendras y aceite de oliva", a: "Grasas saludables", aisle: "Grasas saludables", q: "200 g", cop: 22000, synonyms: ["almendras", "nueces", "aceite de oliva", "maní", "mani", "nueces y semillas"], basic: true },
  { id: "aceite", n: "Aceite para cocinar", a: "Grasas saludables", aisle: "Grasas saludables", q: "1 botella", cop: 9800, synonyms: ["aceite de girasol", "aceite de coco", "mantequilla", "margarina"], basic: true },
];

export const SUGGESTED_MARKET_PLANS = [
  {
    id: "esencial",
    title: "Mercado Esencial (5 días)",
    subtitle: "Desayunos, almuerzos y cenas rendidoras",
    ids: ["huevos", "pollo", "atun", "arroz", "lentejas", "avena", "papa", "banano", "ensalada", "pimenton", "aguacate"],
  },
  {
    id: "completo",
    title: "Mercado Completo (7 días)",
    subtitle: "Más variedad de proteínas, lácteos y frutas",
    ids: ["huevos", "pollo", "pescado", "atun", "yogur", "queso", "aguacate", "ensalada", "manzana", "banano", "brocoli", "papa", "pimenton", "avena", "arroz", "lentejas", "pan", "nueces"],
  },
] as const;

const copFormatter = new Intl.NumberFormat("es-CO", {
  maximumFractionDigits: 0,
});

export function formatCop(amount: number, withCode = false): string {
  const safe = Math.max(0, Math.round(amount));
  return `$${copFormatter.format(safe)}${withCode ? " COP" : ""}`;
}

export const BASIC_IDS = CATALOG.filter((item) => item.basic).map((item) => item.id);

/** Recetario ampliado. `r` usa ids del catálogo; `core` son los ingredientes que definen el plato. */
type PantryRecipe = Omit<Recipe, "r"> & { key: string; r: string[]; core?: string[] };

const EXTRA_RECIPES: PantryRecipe[] = [
  {
    key: "omelette-verduras", c: "Primera comida", t: "Omelette de verduras", k: 320, p: "22 g", r: ["huevos", "pimenton", "queso"], core: ["huevos"], time: 12, servings: 1,
    ingredients: ["2 huevos", "1/4 de cebolla picada", "1/4 de pimentón", "2 cucharadas de queso rallado", "Sal, pimienta y aceite"],
    steps: ["Bate los huevos con sal y pimienta.", "Sofríe la cebolla y el pimentón en una sartén con poco aceite.", "Vierte los huevos, agrega el queso y cocina a fuego bajo hasta cuajar."],
    tip: "Acompaña con una fruta para una comida más completa.",
  },
  {
    key: "huevo-arroz", c: "Cena", t: "Arroz con huevo y aguacate", k: 410, p: "18 g", r: ["huevos", "arroz", "aguacate"], core: ["huevos", "arroz"], time: 15, servings: 1,
    ingredients: ["2 huevos", "1/2 taza de arroz cocido", "1/2 aguacate", "Sal y aceite"],
    steps: ["Calienta el arroz cocido.", "Fríe o revuelve los huevos al gusto.", "Sirve el arroz con los huevos y el aguacate en trozos."],
    tip: "Una cena sencilla para usar sobrantes de arroz.",
  },
  {
    key: "pollo-papa", c: "Almuerzo", t: "Pollo al horno con papas", k: 520, p: "40 g", r: ["pollo", "papa", "pimenton"], core: ["pollo", "papa"], time: 40, servings: 1,
    ingredients: ["150 g de pollo", "2 papas medianas", "1/2 cebolla", "1 cucharadita de aceite", "Sal, pimienta y especias"],
    steps: ["Precalienta el horno a 200 °C.", "Corta las papas y la cebolla, mézclalas con aceite y sal.", "Sazona el pollo y hornea todo junto por 35 minutos o hasta que esté bien cocido."],
    tip: "Si no tienes horno, cocina todo tapado en una sartén a fuego bajo.",
  },
  {
    key: "pasta-pollo", c: "Almuerzo", t: "Pasta con pollo y brócoli", k: 560, p: "42 g", r: ["pasta", "pollo", "brocoli"], core: ["pasta", "pollo"], time: 25, servings: 1,
    ingredients: ["80 g de pasta", "120 g de pollo", "1 taza de brócoli", "1 cucharada de aceite", "Sal y pimienta"],
    steps: ["Cocina la pasta según el paquete.", "Cocina el pollo en trozos y agrega el brócoli.", "Mezcla con la pasta escurrida y ajusta la sal."],
    tip: "Un toque de queso rallado le va muy bien si tienes.",
  },
  {
    key: "lentejas-guiso", c: "Almuerzo", t: "Guiso de lentejas", k: 430, p: "24 g", r: ["lentejas", "zanahoria", "pimenton"], core: ["lentejas"], time: 35, servings: 2,
    ingredients: ["1 taza de lentejas", "1 zanahoria", "1/2 cebolla", "1 diente de ajo", "Sal y aceite"],
    steps: ["Lava las lentejas.", "Sofríe cebolla, ajo y zanahoria.", "Agrega las lentejas y 3 tazas de agua; cocina 25 minutos hasta que estén suaves."],
    tip: "Rinde dos porciones: guarda una para otro día.",
  },
  {
    key: "atun-ensalada", c: "Almuerzo", t: "Ensalada de atún y banano", k: 390, p: "30 g", r: ["atun", "ensalada", "banano"], core: ["atun", "ensalada"], time: 8, servings: 1,
    ingredients: ["1 lata de atún", "2 tazas de hojas verdes", "1 tomate", "1 banano", "Limón y aceite"],
    steps: ["Lava y corta los vegetales.", "Agrega el atún escurrido.", "Sirve con el banano en rodajas y aliña con limón y aceite."],
    tip: "Una comida rápida sin encender el fogón.",
  },
  {
    key: "pescado-verduras", c: "Cena", t: "Pescado a la plancha con verduras", k: 380, p: "34 g", r: ["pescado", "brocoli", "papa"], core: ["pescado"], time: 25, servings: 1,
    ingredients: ["1 filete de pescado", "1 taza de brócoli", "1 papa", "Limón, sal y aceite"],
    steps: ["Cocina la papa en trozos y el brócoli al vapor.", "Sazona el pescado y cocínalo a fuego medio, 4 minutos por lado.", "Sirve con limón."],
    tip: "Verifica que el pescado esté bien cocido por dentro.",
  },
  {
    key: "yogur-frutas", c: "Entre horas", t: "Yogur con banano y almendras", k: 260, p: "16 g", r: ["yogur", "banano", "nueces"], core: ["yogur", "banano"], time: 3, servings: 1,
    ingredients: ["3/4 de taza de yogur griego", "1 banano", "8 almendras"],
    steps: ["Corta el banano en rodajas.", "Sirve el yogur con el banano y las almendras."],
    tip: "Si tienes alergia a los frutos secos, usa semillas o omítelos.",
  },
  {
    key: "pan-aguacate", c: "Primera comida", t: "Tostada de aguacate y huevo", k: 350, p: "17 g", r: ["pan", "aguacate", "huevos"], core: ["pan", "aguacate"], time: 8, servings: 1,
    ingredients: ["1 pan integral o arepa", "1/2 aguacate", "1 huevo", "Sal y limón"],
    steps: ["Tuesta el pan o la arepa.", "Machaca el aguacate con limón y sal.", "Agrega el huevo cocido o revuelto encima."],
    tip: "Un desayuno rápido que combina proteína y grasa buena.",
  },
  {
    key: "res-ensalada", c: "Almuerzo", t: "Res a la plancha con ensalada", k: 470, p: "36 g", r: ["res", "ensalada", "papa"], core: ["res"], time: 25, servings: 1,
    ingredients: ["120 g de carne de res", "2 tazas de ensalada", "1 papa", "Sal, pimienta y aceite"],
    steps: ["Cocina la papa y resérvala.", "Sella la carne en una sartén caliente al punto que prefieras.", "Sirve con la ensalada aliñada."],
    tip: "Corta la carne en tiras para una cocción más rápida.",
  },
  {
    key: "cerdo-verduras", c: "Cena", t: "Cerdo salteado con verduras", k: 450, p: "32 g", r: ["cerdo", "pimenton", "zanahoria"], core: ["cerdo"], time: 20, servings: 1,
    ingredients: ["120 g de cerdo", "1/2 cebolla", "1 zanahoria", "1 cucharada de aceite", "Salsa de soya opcional"],
    steps: ["Corta el cerdo en tiras y sazónalo.", "Saltea a fuego alto con la cebolla y la zanahoria.", "Cocina hasta que el cerdo esté completamente hecho."],
    tip: "Acompaña con arroz si lo tienes.",
  },
  {
    key: "sopa-verduras", c: "Cena", t: "Sopa de verduras con res", k: 340, p: "26 g", r: ["res", "zanahoria", "papa", "pimenton"], core: ["res"], time: 30, servings: 2,
    ingredients: ["100 g de res", "1 zanahoria", "1 papa", "1/2 cebolla", "Sal y especias"],
    steps: ["Cocina la res en 4 tazas de agua con la cebolla.", "Agrega zanahoria y papa en trozos.", "Cocina 20 minutos más hasta que todo esté suave."],
    tip: "Deja enfriar y guarda una porción para mañana.",
  },
  {
    key: "arroz-lentejas", c: "Almuerzo", t: "Arroz con lentejas", k: 440, p: "20 g", r: ["arroz", "lentejas", "pimenton"], core: ["arroz", "lentejas"], time: 25, servings: 1,
    ingredients: ["1/2 taza de arroz", "1 taza de lentejas cocidas", "1/2 cebolla", "Sal y aceite"],
    steps: ["Sofríe la cebolla.", "Agrega las lentejas y el arroz cocido.", "Mezcla y ajusta la sal."],
    tip: "Una combinación económica y completa.",
  },
  {
    key: "papa-huevo", c: "Cena", t: "Papa guisada con huevo", k: 380, p: "16 g", r: ["papa", "huevos", "pimenton"], core: ["papa", "huevos"], time: 20, servings: 1,
    ingredients: ["2 papas", "2 huevos", "1/2 cebolla", "Sal y aceite"],
    steps: ["Cocina las papas en trozos con la cebolla y poco agua.", "Cuando estén suaves, agrega los huevos batidos.", "Revuelve hasta que cuajen."],
    tip: "Agrega tomate si tienes.",
  },
  {
    key: "leche-avena", c: "Primera comida", t: "Avena cocida con leche y fruta", k: 330, p: "15 g", r: ["avena", "leche", "banano"], core: ["avena", "leche"], time: 8, servings: 1,
    ingredients: ["1/2 taza de avena", "1 taza de leche", "1 banano", "Canela"],
    steps: ["Calienta la leche con la avena a fuego medio.", "Cocina 5 minutos revolviendo.", "Sirve con el banano y canela."],
    tip: "Usa la fruta que tengas: manzana o frutos rojos también funcionan.",
  },
  {
    key: "queso-frutas", c: "Entre horas", t: "Queso fresco con frutas", k: 210, p: "14 g", r: ["queso", "manzana"], core: ["queso"], time: 3, servings: 1,
    ingredients: ["100 g de queso fresco", "1 manzana o puñado de frutos rojos"],
    steps: ["Corta la fruta.", "Sirve con el queso fresco."],
    tip: "Una pausa ligera para la tarde.",
  },
];

export const PANTRY_RECIPES: EnrichedRecipe[] = [
  ...RECIPES.map((recipe, index) => ({ ...recipe, key: `base-${index}` })),
  ...EXTRA_RECIPES.map((recipe) => ({ ...recipe, time: recipe.time, servings: recipe.servings })),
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

/** Busca un ingrediente del catálogo a partir de un texto libre escrito por la persona. */
export function matchCatalogItem(raw: string): CatalogIngredient | undefined {
  const text = normalize(raw);
  if (!text) return undefined;
  const singular = singularize(text);
  return CATALOG.find((item) => {
    const names = [item.n, item.id, ...(item.synonyms ?? [])].map((entry) => normalize(entry));
    return names.some((name) => name === text || name === singular || singularize(name) === singular || text.includes(name) && name.length > 3);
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

/**
 * Clasifica las recetas según la despensa. `matchedCustom` indica que alguna receta
 * podría prepararse con un ingrediente propio que la persona escribió con nombre distinto.
 */
export function matchRecipes(pantry: PantryIngredient[]): RecipeMatch[] {
  const pantryIds = new Set(pantry.map((item) => item.id));
  return PANTRY_RECIPES.map((recipe) => {
    const missing = recipe.r.filter((id) => !pantryIds.has(id));
    const have = recipe.r.filter((id) => pantryIds.has(id));
    const matchedCustom = missing.length > 0 && pantry.some((item) => item.custom && item.n && recipe.r.some((id) => normalize(item.n).includes(normalize(recipeName(id)))));
    return { recipe, have, missing, matchedCustom };
  });
}

export function partitionRecipes(pantry: PantryIngredient[]) {
  const matches = matchRecipes(pantry);
  const ready = matches.filter((match) => match.missing.length === 0);
  const maxMissing = pantry.length === 0 ? 3 : 2;
  const almost = matches
    .filter((match) => match.missing.length > 0 && match.missing.length <= maxMissing)
    .sort((a, b) => a.missing.length - b.missing.length);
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

/** Arma la lista de mercado por pasillos combinando el plan de compra, recetas e ítems propios. */
export function buildMarketList(
  pantry: PantryIngredient[],
  recipeKeys: string[],
  checkedIds: string[],
  plannedItems: { id: string; source?: string }[] = [],
  customItems: { id: string; n: string; a: string; q: string; cop: number }[] = [],
  priceOverrides: Record<string, number> = {},
): MarketItem[] {
  const pantryIds = new Set(pantry.map((item) => item.id));
  const needed = new Map<string, MarketItem>();

  const upsertCatalogItem = (id: string, source: string) => {
    if (pantryIds.has(id)) return;
    const catalog = CATALOG.find((item) => item.id === id);
    if (!catalog) return;
    const cop = priceOverrides[id] !== undefined ? priceOverrides[id] : catalog.cop;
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
  const lowRangeCop = Math.round((totalCop * 0.88) / 500) * 500;
  const highRangeCop = Math.round((totalCop * 1.12) / 500) * 500;
  return { totalCop, pendingCop, inCartCop, lowRangeCop, highRangeCop };
}

const AISLE_ICONS: Record<string, string> = {
  "Proteínas": "🥩",
  "Frutas y verduras": "🥬",
  "Despensa": "🌾",
  "Grasas saludables": "🥑",
  "Lácteos y huevos": "🥚",
  "Otros": "🛍️",
};

export function formatWhatsAppMarketMessage(
  items: MarketItem[],
  options: { onlyPending?: boolean; profileName?: string } = {},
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
  lines.push("");
  lines.push(`💰 *Total estimado:* ~${formatCop(totalCop, true)}`);
  if (!options.onlyPending && pendingCop !== totalCop) {
    lines.push(`🛍️ *Pendiente por comprar:* ~${formatCop(pendingCop, true)}`);
  }
  if (totalCop > 0) {
    lines.push(`📊 _Rango aprox. en Colombia: ${formatCop(lowRangeCop)} – ${formatCop(highRangeCop)} COP (según D1, Ara, Éxito o plaza)_`);
  }

  return lines.join("\n");
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function suggestMissingIngredients(pantry: PantryIngredient[]): string[] {
  const missingCount = new Map<string, number>();
  partitionRecipes(pantry).almost.forEach((match) => match.missing.forEach((id) => missingCount.set(id, (missingCount.get(id) ?? 0) + 1)));
  return Array.from(missingCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([id]) => id);
}

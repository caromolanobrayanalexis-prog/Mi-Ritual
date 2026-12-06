import { useMemo, useState, type FormEvent } from "react";
import {
  Apple,
  Check,
  ChevronDown,
  ChevronRight,
  Coffee,
  Copy,
  CupSoda,
  MessageCircle,
  PackagePlus,
  Plus,
  Share2,
  ShoppingBasket,
  Sparkles,
  Trash2,
  Utensils,
  Wallet,
  Wand2,
  X,
} from "lucide-react";
import type { MarketTier } from "../lib/ritual";
import {
  AISLES,
  BASIC_IDS,
  CATALOG,
  SUGGESTED_MARKET_PLANS,
  buildMarketList,
  buildWhatsAppUrl,
  formatCop,
  formatWhatsAppMarketMessage,
  getItemPriceCop,
  matchCatalogItem,
  partitionRecipes,
  recipeName,
  suggestMissingIngredients,
  summarizeMarketCosts,
  type PantryIngredient,
  type RecipeKind,
  type SuggestedPlanId,
} from "../lib/pantry";

type Props = {
  profileName: string;
  pantry: PantryIngredient[];
  selectedRecipes: string[];
  marketIds: string[];
  marketPlan: { id: string; source?: string }[];
  marketCustom: { id: string; n: string; a: string; q: string; cop: number }[];
  marketPrices: Record<string, number>;
  marketTier: MarketTier;
  onMarketTier: (tier: MarketTier) => void;
  onAddToPantry: (name: string, aisle: string) => void;
  onRemoveFromPantry: (id: string) => void;
  onAddBasics: () => void;
  onToggleRecipe: (key: string) => void;
  onPlanMarketItems: (ids: string[], source: string) => void;
  onApplySuggestedPlan: (planId: SuggestedPlanId) => void;
  onAddCustomMarketItem: (name: string, aisle: string, cop: number) => void;
  onUpdateMarketPrice: (id: string, cop: number) => void;
  onToggleMarket: (id: string) => void;
  onRemoveFromMarket: (id: string) => void;
  onClearMarket: () => void;
  onSendCheckedToPantry: (ids: string[]) => void;
  onCopyWhatsApp: (text: string) => void;
  onShareWhatsApp: (text: string) => void;
  onOpenRecipe: (key: string) => void;
  onAddRecipeToDay: (key: string) => void;
};

const QUICK_FRUITS_DRINKS = ["pina", "mango", "naranja", "papaya", "lulo", "apio", "yogur", "proteina", "chia", "te", "cafe", "mani_crema"];

const IDEA_FILTERS: { id: "all" | RecipeKind; label: string; Icon?: typeof Utensils }[] = [
  { id: "all", label: "Todo" },
  { id: "comida", label: "Comidas", Icon: Utensils },
  { id: "bebida", label: "Jugos y batidos", Icon: CupSoda },
  { id: "infusion", label: "Para ayuno", Icon: Coffee },
  { id: "snack", label: "Snacks", Icon: Apple },
];

function normalizeText(value: string) {
  return value.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function PantryKitchen({
  profileName,
  pantry,
  selectedRecipes,
  marketIds,
  marketPlan,
  marketCustom,
  marketPrices,
  marketTier,
  onMarketTier,
  onAddToPantry,
  onRemoveFromPantry,
  onAddBasics,
  onToggleRecipe,
  onPlanMarketItems,
  onApplySuggestedPlan,
  onAddCustomMarketItem,
  onUpdateMarketPrice,
  onToggleMarket,
  onRemoveFromMarket,
  onClearMarket,
  onSendCheckedToPantry,
  onCopyWhatsApp,
  onShareWhatsApp,
  onOpenRecipe,
  onAddRecipeToDay,
}: Props) {
  const [draft, setDraft] = useState("");
  const [aisle, setAisle] = useState("Otros");
  const [showAllIdeas, setShowAllIdeas] = useState(false);
  const [missingExpanded, setMissingExpanded] = useState(pantry.length === 0);
  const [panelTab, setPanelTab] = useState<"pantry" | "market">("pantry");
  const [quickGroup, setQuickGroup] = useState<"basicos" | "frutas">("basicos");
  const [ideaFilter, setIdeaFilter] = useState<"all" | RecipeKind>("all");
  const [onlyPendingWa, setOnlyPendingWa] = useState(false);
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [editingPriceValue, setEditingPriceValue] = useState("");
  const [extraName, setExtraName] = useState("");
  const [extraAisle, setExtraAisle] = useState("Despensa");
  const [extraCop, setExtraCop] = useState("");

  const { ready, almost } = useMemo(() => partitionRecipes(pantry), [pantry]);
  const filteredReady = useMemo(
    () => (ideaFilter === "all" ? ready : ready.filter((m) => m.recipe.kind === ideaFilter)),
    [ready, ideaFilter],
  );
  const filteredAlmost = useMemo(
    () => (ideaFilter === "all" ? almost : almost.filter((m) => m.recipe.kind === ideaFilter)),
    [almost, ideaFilter],
  );

  const market = useMemo(
    () => buildMarketList(pantry, selectedRecipes, marketIds, marketPlan, marketCustom, marketPrices, marketTier),
    [pantry, selectedRecipes, marketIds, marketPlan, marketCustom, marketPrices, marketTier],
  );
  const costs = useMemo(() => summarizeMarketCosts(market), [market]);
  const missingSuggestions = useMemo(() => suggestMissingIngredients(pantry), [pantry]);
  const checkedItems = market.filter((item) => item.checked);
  const marketChecked = checkedItems.length;
  const uniqueName = (name: string) => normalizeText(name);
  const draftMatch = draft.trim() ? matchCatalogItem(draft) : undefined;
  const draftAlready = draft.trim() && pantry.some((item) => uniqueName(item.n) === uniqueName(draftMatch?.n ?? draft.trim()));

  const whatsappItems = onlyPendingWa && marketChecked < market.length ? market.filter((item) => !item.checked) : market;
  const whatsappText = useMemo(
    () => formatWhatsAppMarketMessage(whatsappItems, { onlyPending: false, profileName, tier: marketTier }),
    [whatsappItems, profileName, marketTier],
  );
  const whatsappUrl = useMemo(() => buildWhatsAppUrl(whatsappText), [whatsappText]);

  const pantryIds = useMemo(() => new Set(pantry.map((item) => item.id)), [pantry]);
  const marketIdSet = useMemo(() => new Set(market.map((item) => item.id)), [market]);

  function submitPantry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || draftAlready) return;
    onAddToPantry(draft.trim(), draftMatch?.aisle ?? aisle);
    setDraft("");
  }

  function submitExtraMarket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!extraName.trim()) return;
    const matched = matchCatalogItem(extraName);
    if (matched && !pantryIds.has(matched.id)) {
      onPlanMarketItems([matched.id], "Agregado por ti");
      if (extraCop.trim() && Number(extraCop) > 0) {
        onUpdateMarketPrice(matched.id, Math.round(Number(extraCop)));
      }
    } else {
      const parsedCop = Math.max(0, Math.round(Number(extraCop) || 4000));
      onAddCustomMarketItem(extraName.trim(), extraAisle, parsedCop);
    }
    setExtraName("");
    setExtraCop("");
  }

  function startEditPrice(id: string, currentCop: number) {
    setEditingPriceId(id);
    setEditingPriceValue(String(currentCop));
  }

  function commitEditPrice(id: string) {
    const parsed = Number(editingPriceValue);
    if (Number.isFinite(parsed) && parsed >= 0) {
      onUpdateMarketPrice(id, Math.round(parsed));
    }
    setEditingPriceId(null);
  }

  function estimatePlanCost(ids: readonly string[]) {
    return ids
      .filter((id) => !pantryIds.has(id))
      .reduce((sum, id) => {
        const item = CATALOG.find((entry) => entry.id === id);
        if (!item) return sum;
        return sum + getItemPriceCop(id, item.cop, marketPrices, marketTier);
      }, 0);
  }

  const readyToShow = showAllIdeas ? filteredReady : filteredReady.slice(0, 7);
  const quickIds = quickGroup === "basicos" ? BASIC_IDS : QUICK_FRUITS_DRINKS;

  return (
    <div className="pantry-kitchen">
      <div className="pantry-topline">
        <div>
          <span className="eyebrow">DESPENSA · COMIDAS, JUGOS, BATIDOS Y MERCADO</span>
          <h2>Cocina y prepara bebidas con lo que tienes</h2>
        </div>
        <div className="pantry-topline-badges">
          <span className="pantry-counter">{pantry.length} {pantry.length === 1 ? "alimento" : "alimentos"} en casa</span>
          {market.length > 0 && (
            <button type="button" className="pantry-market-badge" onClick={() => setPanelTab("market")}>
              <Wallet size={13} /> Mercado: ~{formatCop(costs.totalCop, true)}
            </button>
          )}
        </div>
      </div>
      <p className="pantry-intro">
        Agrega alimentos, frutas o bebidas a tu despensa y obtén ideas al instante (comidas, jugos naturales, batidos verdes, batidos de proteína, infusiones para ayuno y snacks). Precios ajustados a <b>Colombia (Plaza / D1 / Ara)</b>.
      </p>

      <div className="pantry-columns">
        <section className="pantry-card">
          <div className="pantry-tabs" role="tablist" aria-label="Despensa y mercado">
            <button role="tab" aria-selected={panelTab === "pantry"} className={panelTab === "pantry" ? "active" : ""} onClick={() => setPanelTab("pantry")}>
              <Utensils size={15} /> Mi despensa <span>{pantry.length}</span>
            </button>
            <button role="tab" aria-selected={panelTab === "market"} className={panelTab === "market" ? "active" : ""} onClick={() => setPanelTab("market")}>
              <ShoppingBasket size={15} /> Lista de mercado {market.length > 0 && <span>{market.length - marketChecked}/{market.length}</span>}
            </button>
          </div>

          {panelTab === "pantry" ? (
            <>
              <form className="pantry-add-form" onSubmit={submitPantry}>
                <label className="sr-only" htmlFor="pantry-input">Añadir a la despensa</label>
                <input
                  id="pantry-input"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="Ej: huevos, piña, mango, pollo, proteína, café…"
                  maxLength={48}
                  autoComplete="off"
                />
                <button type="submit" aria-label="Añadir a la despensa" disabled={!draft.trim() || Boolean(draftAlready)}><Plus size={17} /></button>
              </form>
              {draft.trim() && !draftAlready && (
                <p className="pantry-hint">
                  {draftMatch ? <>Se guardará como <b>{draftMatch.n}</b> · {draftMatch.aisle}</> : <>No está en el catálogo: se guardará en <b>{aisle}</b>.</>}
                </p>
              )}
              {draftAlready && <p className="pantry-hint">Ese alimento ya está en tu despensa.</p>}
              {!draftMatch && draft.trim() && (
                <div className="pantry-aisle-picker" role="group" aria-label="Pasillo del alimento">
                  {AISLES.map((option) => <button type="button" key={option} className={aisle === option ? "active" : ""} onClick={() => setAisle(option)}>{option}</button>)}
                </div>
              )}

              <div className="pantry-quick-header">
                <span>Toque rápido:</span>
                <div className="pantry-quick-switch">
                  <button type="button" className={quickGroup === "basicos" ? "active" : ""} onClick={() => setQuickGroup("basicos")}>Básicos</button>
                  <button type="button" className={quickGroup === "frutas" ? "active" : ""} onClick={() => setQuickGroup("frutas")}>Frutas y batidos</button>
                </div>
              </div>
              <div className="pantry-quick-row">
                {quickIds.map((id) => {
                  const item = CATALOG.find((entry) => entry.id === id);
                  if (!item || pantry.some((entry) => entry.id === id)) return null;
                  return <button type="button" key={id} className="pantry-quick-chip" onClick={() => onAddToPantry(item.n, item.aisle)}>+ {item.n}</button>;
                })}
                {pantry.length === 0 && quickGroup === "basicos" && (
                  <button type="button" className="pantry-quick-all" onClick={onAddBasics}>Tengo los básicos</button>
                )}
              </div>

              {pantry.length === 0 ? (
                <div className="pantry-empty">
                  <span className="pantry-empty-icon"><ShoppingBasket size={22} /></span>
                  <strong>Tu despensa está vacía</strong>
                  <p>Agrega incluso una sola fruta (como mango, naranja o limón) o tus comidas de casa para ver recetas, jugos y batidos al instante.</p>
                  <button
                    type="button"
                    className="button button-primary"
                    onClick={() => {
                      onApplySuggestedPlan("esencial");
                      setPanelTab("market");
                    }}
                  >
                    <Wand2 size={15} /> Ayúdame a mercar (precios COP)
                  </button>
                </div>
              ) : (
                <>
                  <ul className="pantry-list">
                    {pantry.map((item) => (
                      <li key={item.id} className="pantry-item">
                        <span className="pantry-item-dot" aria-hidden="true" />
                        <span className="pantry-item-name">{item.n}</span>
                        <small>{item.a}</small>
                        <button type="button" onClick={() => onRemoveFromPantry(item.id)} aria-label={`Quitar ${item.n} de la despensa`}><X size={14} /></button>
                      </li>
                    ))}
                  </ul>
                  <div className="pantry-footer-bar">
                    <span>¿Te toca hacer mercado?</span>
                    <button type="button" className="text-button" onClick={() => setPanelTab("market")}>
                      Armar lista y ver COP <ChevronRight size={14} />
                    </button>
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <div className="market-helper-box">
                <div className="market-helper-head">
                  <Wand2 size={15} />
                  <div>
                    <strong>¿Quieres que la app te ayude a mercar?</strong>
                    <small>Elige un plan y solo agregamos lo que aún no tienes en tu despensa.</small>
                  </div>
                </div>
                <div className="market-tier-switch" role="group" aria-label="Referencia de precios">
                  <span>Precios tipo:</span>
                  <button type="button" className={marketTier === "economico" ? "active" : ""} onClick={() => onMarketTier("economico")}>Plaza / D1 / Ara</button>
                  <button type="button" className={marketTier === "supermercado" ? "active" : ""} onClick={() => onMarketTier("supermercado")}>Supermercado</button>
                </div>
                <div className="market-plan-buttons market-plan-three">
                  {SUGGESTED_MARKET_PLANS.map((plan) => {
                    const missingCount = plan.ids.filter((id) => !pantryIds.has(id)).length;
                    const planCop = estimatePlanCost(plan.ids);
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        className="market-plan-btn"
                        disabled={missingCount === 0}
                        onClick={() => onApplySuggestedPlan(plan.id)}
                      >
                        <strong>{plan.title}</strong>
                        <small>{missingCount === 0 ? "Ya lo tienes todo" : `${missingCount} ítems · ~${formatCop(planCop)}`}</small>
                      </button>
                    );
                  })}
                </div>
              </div>

              {market.length === 0 ? (
                <div className="pantry-empty">
                  <span className="pantry-empty-icon"><Wallet size={22} /></span>
                  <strong>Aún no tienes productos por comprar</strong>
                  <p>Toca uno de los planes de arriba, agrega los faltantes de cualquier comida o batido, o escribe abajo lo que necesites.</p>
                </div>
              ) : (
                <>
                  <div className="market-budget-card" aria-live="polite">
                    <div className="market-budget-top">
                      <div>
                        <span className="eyebrow">ESTIMADO · {marketTier === "economico" ? "PLAZA / D1 / ARA" : "SUPERMERCADO"}</span>
                        <strong className="market-total-cop">~{formatCop(costs.totalCop)} <small>COP</small></strong>
                        <span className="market-range-cop">
                          Rango aprox.: {formatCop(costs.lowRangeCop)} – {formatCop(costs.highRangeCop)} COP (toca cualquier precio para ajustarlo)
                        </span>
                      </div>
                      <button type="button" className="market-clear-btn" onClick={onClearMarket} title="Vaciar toda la lista">
                        Vaciar
                      </button>
                    </div>

                    <div className="market-budget-split">
                      <span>Falta comprar: <b>{formatCop(costs.pendingCop)}</b></span>
                      <span>En carrito ({marketChecked}/{market.length}): <b>{formatCop(costs.inCartCop)}</b></span>
                    </div>

                    <div className="whatsapp-bar">
                      <a
                        className="button whatsapp-button"
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MessageCircle size={16} /> Enviar por WhatsApp
                      </a>
                      <button
                        type="button"
                        className="button button-outline"
                        onClick={() => onCopyWhatsApp(whatsappText)}
                        title="Copiar mensaje listo para pegar en WhatsApp"
                      >
                        <Copy size={15} /> Copiar
                      </button>
                      <button
                        type="button"
                        className="icon-button market-share-btn"
                        onClick={() => onShareWhatsApp(whatsappText)}
                        title="Compartir con otra aplicación"
                        aria-label="Compartir lista de mercado"
                      >
                        <Share2 size={16} />
                      </button>
                    </div>

                    {marketChecked > 0 && marketChecked < market.length && (
                      <label className="whatsapp-filter-check">
                        <input
                          type="checkbox"
                          checked={onlyPendingWa}
                          onChange={(event) => setOnlyPendingWa(event.target.checked)}
                        />
                        <span>Enviar solo lo que falta comprar ({market.length - marketChecked})</span>
                      </label>
                    )}
                  </div>

                  <div className="market-progress-line">
                    <span>Marca lo que vayas metiendo al carrito</span>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => onSendCheckedToPantry(checkedItems.map((item) => item.id))}
                      disabled={marketChecked === 0}
                    >
                      <PackagePlus size={14} /> Ya lo compré → a despensa ({marketChecked})
                    </button>
                  </div>

                  <div className="market-aisles">
                    {AISLES.map((aisleName) => {
                      const items = market.filter((item) => item.a === aisleName);
                      if (!items.length) return null;
                      const aisleSubtotal = items.reduce((sum, item) => sum + item.cop, 0);
                      return (
                        <div className="market-aisle" key={aisleName}>
                          <div className="market-aisle-head">
                            <h3>{aisleName}</h3>
                            <span>~{formatCop(aisleSubtotal)}</span>
                          </div>
                          {items.map((item) => (
                            <div className="market-item-row market-item-row-priced" key={item.id}>
                              <button
                                type="button"
                                className={`market-check ${item.checked ? "checked" : ""}`}
                                onClick={() => onToggleMarket(item.id)}
                                aria-pressed={item.checked}
                                aria-label={`Marcar ${item.n} como comprado`}
                              >
                                {item.checked && <Check size={13} />}
                              </button>
                              <span className="market-item-copy">
                                <strong>{item.n}</strong>
                                <small>{item.q} · {item.source}</small>
                              </span>
                              {editingPriceId === item.id ? (
                                <input
                                  type="number"
                                  min="0"
                                  step="200"
                                  className="market-price-input"
                                  value={editingPriceValue}
                                  onChange={(event) => setEditingPriceValue(event.target.value)}
                                  onBlur={() => commitEditPrice(item.id)}
                                  onKeyDown={(event) => {
                                    if (event.key === "Enter") commitEditPrice(item.id);
                                    if (event.key === "Escape") setEditingPriceId(null);
                                  }}
                                  autoFocus
                                  aria-label={`Precio en COP para ${item.n}`}
                                />
                              ) : (
                                <button
                                  type="button"
                                  className="market-price-pill"
                                  onClick={() => startEditPrice(item.id, item.cop)}
                                  title="Toca para ajustar el precio en COP"
                                >
                                  ~{formatCop(item.cop)}
                                </button>
                              )}
                              <button
                                type="button"
                                className="market-item-remove"
                                onClick={() => onRemoveFromMarket(item.id)}
                                aria-label={`Quitar ${item.n} de la lista`}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              <form className="market-extra-form" onSubmit={submitExtraMarket}>
                <input
                  value={extraName}
                  onChange={(event) => setExtraName(event.target.value)}
                  placeholder="Otro producto (ej. cilantro, canela…)"
                  maxLength={44}
                />
                <select value={extraAisle} onChange={(event) => setExtraAisle(event.target.value)} aria-label="Pasillo">
                  {AISLES.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
                <input
                  type="number"
                  min="0"
                  step="500"
                  value={extraCop}
                  onChange={(event) => setExtraCop(event.target.value)}
                  placeholder="$ COP"
                  aria-label="Precio aproximado en pesos colombianos"
                />
                <button type="submit" aria-label="Agregar a la lista de mercado" disabled={!extraName.trim()}>
                  <Plus size={16} />
                </button>
              </form>
            </>
          )}
        </section>

        <section className="ideas-card">
          <div className="ideas-heading">
            <div>
              <span className="eyebrow">COMIDAS, BEBIDAS Y SNACKS</span>
              <h3>
                {pantry.length === 0
                  ? "Aún no hay ideas (despensa vacía)"
                  : ready.length > 0
                    ? `Puedes preparar ${ready.length} ${ready.length === 1 ? "opción hoy" : "opciones hoy"}`
                    : "Te falta 1 o 2 ingredientes"}
              </h3>
            </div>
            <span className="ideas-spark"><Sparkles size={18} /></span>
          </div>

          <div className="idea-filter-bar" role="tablist" aria-label="Filtrar ideas por tipo">
            {IDEA_FILTERS.map((filter) => {
              const Icon = filter.Icon;
              const count = filter.id === "all" ? ready.length : ready.filter((m) => m.recipe.kind === filter.id).length;
              return (
                <button
                  key={filter.id}
                  type="button"
                  role="tab"
                  aria-selected={ideaFilter === filter.id}
                  className={`idea-filter-pill ${ideaFilter === filter.id ? "active" : ""}`}
                  onClick={() => {
                    setIdeaFilter(filter.id);
                    setShowAllIdeas(false);
                  }}
                >
                  {Icon && <Icon size={12} />}
                  <span>{filter.label}</span>
                  {pantry.length > 0 && count > 0 && <b>{count}</b>}
                </button>
              );
            })}
          </div>

          {pantry.length === 0 ? (
            <div className="ideas-empty">
              <strong>Sin alimentos en tu despensa no hay ideas.</strong>
              <p>Escribe lo que tienes en casa (comidas, frutas, café, té o proteína) y aquí saldrán platos, jugos, batidos verdes y snacks. Si aún no has mercado, abre abajo para armar tu lista.</p>
            </div>
          ) : filteredReady.length === 0 ? (
            <div className="ideas-empty">
              <strong>
                {ideaFilter === "all"
                  ? "Con lo que tienes todavía falta completar una receta."
                  : "Todavía no tienes los ingredientes para esta categoría."}
              </strong>
              <p>
                {ideaFilter === "bebida"
                  ? "Agrega frutas (piña, mango, naranja, lulo, papaya) o espinaca/yogur para ver jugos y batidos verdes o de proteína."
                  : ideaFilter === "infusion"
                    ? "Agrega café, té verde, aromática o limón para ver bebidas que no rompen tu ayuno."
                    : "Mira abajo qué te falta agregar al mercado (con precio aproximado en COP) o cambia a “Todo”."}
              </p>
            </div>
          ) : (
            <>
              <div className="ideas-list">
                {readyToShow.map(({ recipe }) => (
                  <article className="idea-row idea-row-clean" key={recipe.key}>
                    <button type="button" className="idea-copy" onClick={() => onOpenRecipe(recipe.key)}>
                      <div className="idea-tag-line">
                        <span className={`idea-category kind-${recipe.kind}`}>{recipe.c}</span>
                        {recipe.badge && (
                          <span className={`idea-badge ${recipe.fastSafe ? "is-fast-safe" : ""}`}>
                            {recipe.badge}
                          </span>
                        )}
                      </div>
                      <strong>{recipe.t}</strong>
                      <small>{recipe.time} min <span>·</span> ~{recipe.k} kcal <span>·</span> {recipe.p} prot <span>·</span> Ver preparación <ChevronRight size={12} /></small>
                      <em>Con lo que tienes: {recipe.r.map((id) => recipeName(id)).join(", ")}</em>
                    </button>
                    <button type="button" className="recipe-add" onClick={() => onAddRecipeToDay(recipe.key)} title="Sumar a mi día" aria-label={`Registrar ${recipe.t} en mi día`}>
                      <Plus size={16} />
                    </button>
                  </article>
                ))}
              </div>
              {filteredReady.length > 7 && (
                <button type="button" className="ideas-more" onClick={() => setShowAllIdeas((value) => !value)}>
                  {showAllIdeas ? "Ver menos" : `Ver ${filteredReady.length - 7} opciones más`} <ChevronDown size={15} className={showAllIdeas ? "rotated" : ""} />
                </button>
              )}
            </>
          )}

          {filteredAlmost.length > 0 && (
            <div className={`ideas-missing ${missingExpanded ? "expanded" : ""}`}>
              <button type="button" className="ideas-missing-toggle" onClick={() => setMissingExpanded((value) => !value)} aria-expanded={missingExpanded}>
                <span>
                  {pantry.length === 0 ? "Ideas saludables para armar tu mercado" : "Casi lo tienes · agrega lo que falta"}
                  <small>{filteredAlmost.length} opciones</small>
                </span>
                <ChevronDown size={16} className={missingExpanded ? "rotated" : ""} />
              </button>
              {missingExpanded && (
                <>
                  <ul className="ideas-missing-list">
                    {filteredAlmost.slice(0, 8).map(({ recipe, missing }) => {
                      const selected = selectedRecipes.includes(recipe.key) || missing.every((id) => marketIdSet.has(id));
                      const missingCop = missing.reduce((sum, id) => {
                        const cat = CATALOG.find((entry) => entry.id === id);
                        return sum + (cat ? getItemPriceCop(id, cat.cop, marketPrices, marketTier) : 0);
                      }, 0);
                      return (
                        <li key={recipe.key}>
                          <div onClick={() => onOpenRecipe(recipe.key)} style={{ cursor: "pointer" }}>
                            <span className="missing-cat">{recipe.c}</span>
                            <strong>{recipe.t}</strong>
                            <small>Falta: {missing.map((id) => recipeName(id)).join(", ")} · ~{formatCop(missingCop)} COP</small>
                          </div>
                          <button
                            type="button"
                            className={`button ${selected ? "button-primary" : "button-outline"}`}
                            onClick={() => {
                              if (selectedRecipes.includes(recipe.key)) {
                                onToggleRecipe(recipe.key);
                              } else {
                                onPlanMarketItems(missing, recipe.t);
                                setPanelTab("market");
                              }
                            }}
                          >
                            {selected ? "En lista ✓" : "+ Al mercado"}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  {missingSuggestions.length > 0 && (
                    <div className="ideas-missing-suggest">
                      <span>Compras económicas que desbloquean más platos y bebidas:</span>
                      <div className="pantry-suggest-chips">
                        {missingSuggestions.map((id) => {
                          const item = CATALOG.find((entry) => entry.id === id);
                          if (!item) return null;
                          const inMarket = marketIdSet.has(id);
                          const price = getItemPriceCop(id, item.cop, marketPrices, marketTier);
                          return (
                            <button
                              type="button"
                              key={id}
                              className={`pantry-quick-chip ${inMarket ? "in-market" : ""}`}
                              onClick={() => {
                                onPlanMarketItems([id], "Para desbloquear más ideas");
                                setPanelTab("market");
                              }}
                            >
                              {inMarket ? "✓ " : "+ "}{item.n} · ~{formatCop(price)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

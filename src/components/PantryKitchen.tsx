import { useMemo, useState, type FormEvent } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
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
import {
  AISLES,
  BASIC_IDS,
  CATALOG,
  SUGGESTED_MARKET_PLANS,
  buildMarketList,
  buildWhatsAppUrl,
  formatCop,
  formatWhatsAppMarketMessage,
  matchCatalogItem,
  partitionRecipes,
  recipeName,
  suggestMissingIngredients,
  summarizeMarketCosts,
  type PantryIngredient,
} from "../lib/pantry";

type Props = {
  profileName: string;
  pantry: PantryIngredient[];
  selectedRecipes: string[];
  marketIds: string[];
  marketPlan: { id: string; source?: string }[];
  marketCustom: { id: string; n: string; a: string; q: string; cop: number }[];
  marketPrices: Record<string, number>;
  onAddToPantry: (name: string, aisle: string) => void;
  onRemoveFromPantry: (id: string) => void;
  onAddBasics: () => void;
  onToggleRecipe: (key: string) => void;
  onPlanMarketItems: (ids: string[], source: string) => void;
  onApplySuggestedPlan: (planId: "esencial" | "completo") => void;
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
  const [onlyPendingWa, setOnlyPendingWa] = useState(false);
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [editingPriceValue, setEditingPriceValue] = useState("");
  const [extraName, setExtraName] = useState("");
  const [extraAisle, setExtraAisle] = useState("Despensa");
  const [extraCop, setExtraCop] = useState("");

  const { ready, almost } = useMemo(() => partitionRecipes(pantry), [pantry]);
  const market = useMemo(
    () => buildMarketList(pantry, selectedRecipes, marketIds, marketPlan, marketCustom, marketPrices),
    [pantry, selectedRecipes, marketIds, marketPlan, marketCustom, marketPrices],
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
    () => formatWhatsAppMarketMessage(whatsappItems, { onlyPending: false, profileName }),
    [whatsappItems, profileName],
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
      const parsedCop = Math.max(0, Math.round(Number(extraCop) || 6000));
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
        return sum + (marketPrices[id] ?? item?.cop ?? 0);
      }, 0);
  }

  const readyToShow = showAllIdeas ? ready : ready.slice(0, 6);

  return (
    <div className="pantry-kitchen">
      <div className="pantry-topline">
        <div>
          <span className="eyebrow">TU DESPENSA, TUS IDEAS Y TU BOLSILLO</span>
          <h2>Cocina con lo que tienes o arma tu mercado</h2>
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
        Agrega lo que tienes en tu despensa para ver ideas al instante, o pídele a la app una lista para mercar con costo estimado en pesos colombianos (COP) lista para enviar por WhatsApp.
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
                  placeholder="Escribe lo que tienes: huevos, pollo, arroz, lentejas…"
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

              <div className="pantry-quick-row">
                <span>Toque rápido:</span>
                {BASIC_IDS.map((id) => {
                  const item = CATALOG.find((entry) => entry.id === id);
                  if (!item || pantry.some((entry) => entry.id === id)) return null;
                  return <button type="button" key={id} className="pantry-quick-chip" onClick={() => onAddToPantry(item.n, item.aisle)}>+ {item.n}</button>;
                })}
                {pantry.length === 0 && <button type="button" className="pantry-quick-all" onClick={onAddBasics}>Tengo los básicos</button>}
              </div>

              {pantry.length === 0 ? (
                <div className="pantry-empty">
                  <span className="pantry-empty-icon"><ShoppingBasket size={22} /></span>
                  <strong>Tu despensa está vacía</strong>
                  <p>Escribe arriba los alimentos que ya tienes en casa para ver ideas de comida, o pídele a la app que te arme una lista para ir a mercar.</p>
                  <button
                    type="button"
                    className="button button-primary"
                    onClick={() => {
                      onApplySuggestedPlan("esencial");
                      setPanelTab("market");
                    }}
                  >
                    <Wand2 size={15} /> Ayúdame a mercar (con precios COP)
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
                    <span>¿Vas a hacer mercado?</span>
                    <button type="button" className="text-button" onClick={() => setPanelTab("market")}>
                      Ir a mi lista y precios COP <ChevronRight size={14} />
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
                    <strong>¿Quieres que la app te arme el mercado?</strong>
                    <small>Solo agrega lo que aún no tienes en tu despensa, con estimado en pesos colombianos.</small>
                  </div>
                </div>
                <div className="market-plan-buttons">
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
                        <small>{missingCount === 0 ? "Ya tienes todo en casa" : `${missingCount} productos · ~${formatCop(planCop)} COP`}</small>
                      </button>
                    );
                  })}
                </div>
              </div>

              {market.length === 0 ? (
                <div className="pantry-empty">
                  <span className="pantry-empty-icon"><Wallet size={22} /></span>
                  <strong>Aún no tienes productos por comprar</strong>
                  <p>Pulsa uno de los planes de arriba, agrega los faltantes de una receta o escribe abajo cualquier producto.</p>
                </div>
              ) : (
                <>
                  <div className="market-budget-card" aria-live="polite">
                    <div className="market-budget-top">
                      <div>
                        <span className="eyebrow">ESTIMADO EN PESOS COLOMBIANOS</span>
                        <strong className="market-total-cop">~{formatCop(costs.totalCop)} <small>COP</small></strong>
                        <span className="market-range-cop">
                          Rango aprox.: {formatCop(costs.lowRangeCop)} – {formatCop(costs.highRangeCop)} COP (D1, Ara, Éxito o plaza)
                        </span>
                      </div>
                      {market.length > 0 && (
                        <button type="button" className="market-clear-btn" onClick={onClearMarket} title="Vaciar toda la lista">
                          Vaciar
                        </button>
                      )}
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
                        <MessageCircle size={16} /> Enviar lista por WhatsApp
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
                        <span>Enviar por WhatsApp solo lo que falta comprar ({market.length - marketChecked})</span>
                      </label>
                    )}
                  </div>

                  <div className="market-progress-line">
                    <span>Toca el precio de cualquier producto si quieres ajustarlo</span>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => onSendCheckedToPantry(checkedItems.map((item) => item.id))}
                      disabled={marketChecked === 0}
                    >
                      <PackagePlus size={14} /> Ya lo compré → pasar a despensa ({marketChecked})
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
                                  step="500"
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
                                  title="Toca para ajustar el precio en pesos colombianos"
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
                  placeholder="Agregar otro producto (ej. café, limón…)"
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
              <span className="eyebrow">IDEAS PARA COMER BIEN</span>
              <h3>
                {pantry.length === 0
                  ? "Aún no hay ideas (despensa vacía)"
                  : ready.length > 0
                    ? `Puedes preparar ${ready.length} ${ready.length === 1 ? "plato hoy" : "platos hoy"}`
                    : "Te falta 1 o 2 ingredientes"}
              </h3>
            </div>
            <span className="ideas-spark"><Sparkles size={18} /></span>
          </div>

          {pantry.length === 0 ? (
            <div className="ideas-empty">
              <strong>Sin alimentos en tu despensa no hay ideas.</strong>
              <p>Apenas escribas lo que tienes en casa, aquí aparecerán platos reales que puedes cocinar. Y si aún no has mercado, abre abajo las ideas sugeridas para armar tu compra.</p>
            </div>
          ) : ready.length === 0 ? (
            <div className="ideas-empty">
              <strong>Con lo que tienes todavía falta completar un plato.</strong>
              <p>Mira abajo qué ingrediente te falta comprar (con precio aproximado en COP) o agrega otro alimento que ya tengas en casa.</p>
            </div>
          ) : (
            <>
              <div className="ideas-list">
                {readyToShow.map(({ recipe }) => (
                  <article className="idea-row idea-row-clean" key={recipe.key}>
                    <button type="button" className="idea-copy" onClick={() => onOpenRecipe(recipe.key)}>
                      <span className="idea-category">{recipe.c}</span>
                      <strong>{recipe.t}</strong>
                      <small>{recipe.time} min <span>·</span> ~{recipe.k} kcal <span>·</span> {recipe.p} proteína <span>·</span> Ver receta <ChevronRight size={12} /></small>
                      <em>En tu despensa: {recipe.r.map((id) => recipeName(id)).join(", ")}</em>
                    </button>
                    <button type="button" className="recipe-add" onClick={() => onAddRecipeToDay(recipe.key)} title="Sumar a mis comidas de hoy" aria-label={`Registrar ${recipe.t} en mi día`}>
                      <Plus size={16} />
                    </button>
                  </article>
                ))}
              </div>
              {ready.length > 6 && (
                <button type="button" className="ideas-more" onClick={() => setShowAllIdeas((value) => !value)}>
                  {showAllIdeas ? "Ver menos" : `Ver ${ready.length - 6} ideas más`} <ChevronDown size={15} className={showAllIdeas ? "rotated" : ""} />
                </button>
              )}
            </>
          )}

          {almost.length > 0 && (
            <div className={`ideas-missing ${missingExpanded ? "expanded" : ""}`}>
              <button type="button" className="ideas-missing-toggle" onClick={() => setMissingExpanded((value) => !value)} aria-expanded={missingExpanded}>
                <span>
                  {pantry.length === 0 ? "Ideas para armar tu mercado" : "Casi lo tienes · agrega lo que falta al mercado"}
                  <small>{almost.length} ideas</small>
                </span>
                <ChevronDown size={16} className={missingExpanded ? "rotated" : ""} />
              </button>
              {missingExpanded && (
                <>
                  <ul className="ideas-missing-list">
                    {almost.slice(0, 8).map(({ recipe, missing }) => {
                      const selected = selectedRecipes.includes(recipe.key) || missing.every((id) => marketIdSet.has(id));
                      const missingCop = missing.reduce((sum, id) => {
                        const cat = CATALOG.find((entry) => entry.id === id);
                        return sum + (marketPrices[id] ?? cat?.cop ?? 0);
                      }, 0);
                      return (
                        <li key={recipe.key}>
                          <div onClick={() => onOpenRecipe(recipe.key)} style={{ cursor: "pointer" }}>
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
                            {selected ? "En tu lista" : "+ Al mercado"}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  {missingSuggestions.length > 0 && (
                    <div className="ideas-missing-suggest">
                      <span>Compras clave que desbloquean más platos:</span>
                      <div className="pantry-suggest-chips">
                        {missingSuggestions.map((id) => {
                          const item = CATALOG.find((entry) => entry.id === id);
                          if (!item) return null;
                          const inMarket = marketIdSet.has(id);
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
                              {inMarket ? "✓ " : "+ "}{item.n} · ~{formatCop(marketPrices[id] ?? item.cop)}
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

import { useState, type FormEvent, type ReactNode } from "react";
import {
  Activity,
  Award,
  Bell,
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Columns2,
  Droplets,
  Flame,
  Info,
  LockKeyhole,
  Moon,
  Plus,
  Ruler,
  Search,
  Settings2,
  ShoppingBasket,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Utensils,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { loadAccounts, type AppState, type MealCategory, type MealLog, type Recipe } from "../lib/ritual";
import { recipeName } from "../lib/pantry";
import {
  MEAL_CATEGORIES,
  QUICK_FOODS_CO,
  computeHydrationProgressImpact,
  computeSleepProgressImpact,
  computeStreakAndHeatmap,
} from "../lib/insights";
import type { DevicePermState } from "../lib/native";

export type ProfileFormValues = {
  u: string;
  pin: string;
  n: string;
  age: number;
  sex: "F" | "M";
  w: number;
  gw: number;
  h: number;
  officeStart: string;
  officeEnd: string;
  bf: string;
  sf: string;
  sn: string;
  allergies: string;
};

export type AlertFormValues = {
  bf: string;
  sf: string;
  sn: string;
  lead: number;
  oMin: number;
  officeStart: string;
  officeEnd: string;
};

export function ModalFrame({
  title,
  eyebrow,
  children,
  onClose,
  className = "",
}: {
  title: string;
  eyebrow?: string;
  children: ReactNode;
  onClose: () => void;
  className?: string;
}) {
  return (
    <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={`app-dialog ${className}`} role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <div className="dialog-heading">
          <div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h2 id="dialog-title">{title}</h2></div>
          <button className="icon-button" onClick={onClose} aria-label="Cerrar ventana"><X size={18} /></button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function ProfileDialog({
  state,
  onSave,
  onLogin,
  onClose,
}: {
  state: AppState;
  onSave: (values: ProfileFormValues) => Promise<void>;
  onLogin: (username: string, pin: string) => Promise<void>;
  onClose: () => void;
}) {
  const [view, setView] = useState<"profile" | "accounts">("profile");
  const [accountKey, setAccountKey] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [values, setValues] = useState<ProfileFormValues>({
    u: state.acc.u,
    pin: "",
    n: state.prof.n,
    age: state.prof.age,
    sex: state.prof.sex,
    w: state.prof.w,
    gw: state.prof.gw,
    h: state.prof.h,
    officeStart: state.ofi.s,
    officeEnd: state.ofi.e,
    bf: state.al.bf,
    sf: state.al.sf,
    sn: state.al.sn,
    allergies: state.prof.allergies ?? "",
  });
  const accounts = Object.values(loadAccounts());

  function update<K extends keyof ProfileFormValues>(key: K, value: ProfileFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function submitProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!values.n.trim()) {
      setError("Escribe un nombre para tu perfil.");
      return;
    }
    if (values.pin && !/^\d{4,8}$/.test(values.pin)) {
      setError("El PIN debe tener entre 4 y 8 números.");
      return;
    }
    setBusy(true);
    try {
      await onSave(values);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "No se pudo guardar el perfil.");
    } finally {
      setBusy(false);
    }
  }

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accountKey) return;
    setBusy(true);
    setError("");
    try {
      await onLogin(accountKey, pin);
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "No se pudo abrir el perfil.");
    } finally {
      setBusy(false);
    }
  }

  function newProfile() {
    setView("profile");
    setValues((current) => ({ ...current, u: "", pin: "", n: "" }));
    setError("");
  }

  return (
    <ModalFrame title={view === "profile" ? "Tu espacio personal" : "Perfiles guardados"} eyebrow="MI RITUAL" onClose={onClose} className="profile-dialog">
      <div className="dialog-tabs">
        <button className={view === "profile" ? "dialog-tab active" : "dialog-tab"} onClick={() => { setView("profile"); setError(""); }}><UserRound size={15} /> Mi perfil</button>
        <button className={view === "accounts" ? "dialog-tab active" : "dialog-tab"} onClick={() => { setView("accounts"); setError(""); }}><LockKeyhole size={15} /> Cambiar perfil <span>{accounts.length}</span></button>
      </div>

      {view === "profile" ? (
        <form onSubmit={submitProfile}>
          <div className="dialog-form-grid">
            <div className="field-group field-wide"><label htmlFor="profile-name">Nombre</label><input id="profile-name" value={values.n} onChange={(event) => update("n", event.target.value)} maxLength={42} placeholder="¿Cómo te gusta que te llamemos?" required /></div>
            <div className="field-group"><label htmlFor="profile-user">Usuario o correo</label><input id="profile-user" value={values.u} onChange={(event) => update("u", event.target.value)} maxLength={64} placeholder="Opcional, se puede crear desde el nombre" autoCapitalize="none" /></div>
            <div className="field-group"><label htmlFor="profile-pin">PIN opcional</label><input id="profile-pin" type="password" inputMode="numeric" autoComplete="new-password" value={values.pin} onChange={(event) => update("pin", event.target.value.replace(/\D/g, "").slice(0, 8))} placeholder="4 a 8 números" /></div>
            <div className="field-group"><label htmlFor="profile-age">Edad</label><input id="profile-age" type="number" min="18" max="100" value={values.age} onChange={(event) => update("age", Number(event.target.value))} /></div>
            <div className="field-group"><label htmlFor="profile-sex">Perfil (calorías y guía visual)</label><select id="profile-sex" value={values.sex} onChange={(event) => update("sex", event.target.value as "F" | "M")}><option value="F">Mujer</option><option value="M">Hombre</option></select></div>
            <div className="field-group"><label htmlFor="profile-weight">Peso actual (kg)</label><input id="profile-weight" type="number" min="30" max="300" step="0.1" value={values.w} onChange={(event) => update("w", Number(event.target.value))} /></div>
            <div className="field-group"><label htmlFor="profile-goal">Meta personal (kg)</label><input id="profile-goal" type="number" min="30" max="300" step="0.1" value={values.gw} onChange={(event) => update("gw", Number(event.target.value))} /></div>
            <div className="field-group"><label htmlFor="profile-height">Estatura (cm)</label><input id="profile-height" type="number" min="120" max="230" value={values.h} onChange={(event) => update("h", Number(event.target.value))} /></div>
            <div className="field-group"><label htmlFor="profile-break">Primera comida</label><input id="profile-break" type="time" value={values.bf} onChange={(event) => update("bf", event.target.value)} /></div>
            <div className="field-group"><label htmlFor="profile-fast">Inicio de ayuno</label><input id="profile-fast" type="time" value={values.sf} onChange={(event) => update("sf", event.target.value)} /></div>
            <div className="field-group"><label htmlFor="office-start">Inicio de oficina</label><input id="office-start" type="time" value={values.officeStart} onChange={(event) => update("officeStart", event.target.value)} /></div>
            <div className="field-group"><label htmlFor="office-end">Fin de oficina</label><input id="office-end" type="time" value={values.officeEnd} onChange={(event) => update("officeEnd", event.target.value)} /></div>
            <div className="field-group"><label htmlFor="profile-snack">Pausa / snack</label><input id="profile-snack" type="time" value={values.sn} onChange={(event) => update("sn", event.target.value)} /></div>
            <div className="field-group field-wide"><label htmlFor="profile-allergies">Alergias alimentarias confirmadas (opcional)</label><input id="profile-allergies" value={values.allergies} onChange={(event) => update("allergies", event.target.value)} maxLength={180} placeholder="Ej. leche, maní, huevo; sepáralas con comas" /></div>
          </div>

          <div className="calorie-preview pantry-pointer"><Info size={15} /><span>Lo que tienes en casa se gestiona en <b>Ayuno y mercado → Mi despensa</b>. Desde allí se recalculan tus ideas de comida y tu lista de mercado.</span></div>

          <div className="calorie-preview"><Info size={15} /><span>La meta calórica y de agua se recalcula como estimación general. No es una prescripción nutricional.</span></div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary button-full dialog-submit" type="submit" disabled={busy}>{busy ? "Guardando..." : "Guardar perfil y preferencias"}</button>
          <div className="pin-caution"><ShieldCheck size={15} /><span>El PIN ayuda a cambiar de perfil, pero los datos locales no están cifrados. No guardes información que necesite protección clínica o financiera.</span></div>
        </form>
      ) : (
        <div className="account-list-view">
          {accounts.length ? <div className="saved-accounts">{accounts.map((account) => (
            <button key={account.u} className={`saved-account ${account.u === state.acc.u ? "current-account" : ""}`} onClick={() => { setAccountKey(account.u); setPin(""); setError(""); }}>
              <span className="account-avatar">{(account.n || account.u).slice(0, 1).toUpperCase()}</span>
              <span className="saved-account-copy"><strong>{account.n || account.u}</strong><small>@{account.u}{account.ph ? " · PIN activo" : " · Sin PIN"}</small></span>
              <ChevronRight size={17} />
            </button>
          ))}</div> : <div className="no-accounts"><UserRound size={22} /><strong>Aún no hay otros perfiles</strong><span>Crea un perfil con nombre y usuario para separar tus datos.</span></div>}
          {accountKey && (
            <form className="account-login" onSubmit={submitLogin}>
              <div><span className="eyebrow">ABRIR PERFIL</span><strong>@{accountKey}</strong></div>
              <label htmlFor="account-pin">PIN de acceso</label>
              <input id="account-pin" type="password" inputMode="numeric" autoComplete="current-password" value={pin} onChange={(event) => setPin(event.target.value)} placeholder="Escribe tu PIN" autoFocus />
              {error && <p className="form-error" role="alert">{error}</p>}
              <button className="button button-primary button-full" type="submit" disabled={busy}>{busy ? "Abriendo..." : "Entrar a este perfil"}</button>
            </form>
          )}
          <button className="button button-outline button-full new-account-button" onClick={newProfile}><UserRound size={15} /> Crear otro perfil</button>
          <div className="pin-caution"><Info size={15} /><span>Los perfiles se guardan en este dispositivo y no se sincronizan entre teléfonos.</span></div>
        </div>
      )}
    </ModalFrame>
  );
}

export function AlertsDialog({
  state,
  isNative,
  isAndroid,
  notifPerm,
  exactPerm,
  onSave,
  onToggleNative,
  onRequestNotifPerm,
  onTestAlert,
  onExportCalendar,
  onOpenExactSettings,
  onClose,
}: {
  state: AppState;
  isNative: boolean;
  isAndroid: boolean;
  notifPerm: DevicePermState;
  exactPerm: DevicePermState;
  onSave: (values: AlertFormValues) => void;
  onToggleNative: () => void;
  onRequestNotifPerm: () => void;
  onTestAlert: () => void;
  onExportCalendar: () => void;
  onOpenExactSettings: () => void;
  onClose: () => void;
}) {
  const [values, setValues] = useState<AlertFormValues>({
    bf: state.al.bf,
    sf: state.al.sf,
    sn: state.al.sn,
    lead: state.al.lead,
    oMin: state.al.oMin,
    officeStart: state.ofi.s,
    officeEnd: state.ofi.e,
  });

  function update<K extends keyof AlertFormValues>(key: K, value: AlertFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSave(values);
  }

  return (
    <ModalFrame title="Horarios con intención" eyebrow="RECORDATORIOS" onClose={onClose} className="alerts-dialog">
      <p className="dialog-intro">Elige momentos que acompañen tu rutina. Los avisos no reemplazan el calendario ni las indicaciones médicas.</p>
      <form onSubmit={submit}>
        <div className="alert-time-grid">
          <div className="field-group"><label htmlFor="alert-break">Primera comida</label><input id="alert-break" type="time" value={values.bf} onChange={(event) => update("bf", event.target.value)} /></div>
          <div className="field-group"><label htmlFor="alert-fast">Inicio de ayuno</label><input id="alert-fast" type="time" value={values.sf} onChange={(event) => update("sf", event.target.value)} /></div>
          <div className="field-group"><label htmlFor="alert-snack">Snack o pausa</label><input id="alert-snack" type="time" value={values.sn} onChange={(event) => update("sn", event.target.value)} /></div>
          <div className="field-group"><label htmlFor="alert-lead">Avisar antes (min)</label><input id="alert-lead" type="number" min="0" max="180" step="5" value={values.lead} onChange={(event) => update("lead", Number(event.target.value))} /></div>
          <div className="field-group"><label htmlFor="alert-office-start">Inicio de oficina</label><input id="alert-office-start" type="time" value={values.officeStart} onChange={(event) => update("officeStart", event.target.value)} /></div>
          <div className="field-group"><label htmlFor="alert-office-end">Fin de oficina</label><input id="alert-office-end" type="time" value={values.officeEnd} onChange={(event) => update("officeEnd", event.target.value)} /></div>
          <div className="field-group field-wide"><label htmlFor="alert-interval">Pausa activa cada</label><select id="alert-interval" value={values.oMin} onChange={(event) => update("oMin", Number(event.target.value))}><option value="60">60 minutos</option><option value="90">90 minutos</option><option value="120">2 horas</option></select></div>
        </div>
        <button className="button button-primary button-full dialog-submit" type="submit">Guardar horarios</button>
      </form>
      <div className="notification-control">
        <div className="notification-control-icon"><Bell size={18} /></div>
        <div className="notification-control-copy">
          <strong>
            {isNative
              ? (state.al.nativeOn ? "Alarmas nativas activas ✓" : "Permitir alarmas con pantalla bloqueada")
              : notifPerm === "granted"
                ? "Notificaciones permitidas ✓"
                : notifPerm === "denied"
                  ? "Notificaciones bloqueadas en el navegador"
                  : "Activar permiso de notificaciones"}
          </strong>
          <span>
            {isNative
              ? "Solicita el permiso de notificaciones del teléfono y programa tus horarios localmente."
              : notifPerm === "denied"
                ? "Habilítalas desde el candado o ajustes del navegador para recibir los avisos."
                : "Autoriza las notificaciones para que tus alarmas de agua, pausas y ayuno suenen y aparezcan."}
          </span>
        </div>
        {isNative ? (
          <button type="button" className={`button ${state.al.nativeOn ? "button-outline" : "button-primary"}`} onClick={onToggleNative}>
            {state.al.nativeOn ? "Desactivar" : "Permitir y activar"}
          </button>
        ) : notifPerm !== "granted" && notifPerm !== "unsupported" ? (
          <button type="button" className="button button-primary" onClick={onRequestNotifPerm}>
            Permitir
          </button>
        ) : (
          <button type="button" className="button button-outline" onClick={onTestAlert}>
            Probar aviso
          </button>
        )}
      </div>
      {isNative && isAndroid && exactPerm !== "granted" && (
        <div className="native-permission-note">
          <Info size={14} />
          <span>Para que las alarmas suenen a la hora exacta con la pantalla bloqueada en Android 12+, autoriza «Alarmas y recordatorios».</span>
          <button type="button" className="text-button" onClick={onOpenExactSettings}><Settings2 size={14} /> Dar permiso exacto</button>
        </div>
      )}
      <div className="dialog-bottom-actions">
        <button type="button" className="text-button" onClick={onTestAlert}><Bell size={15} /> Probar alarma ahora</button>
        <button type="button" className="text-button" onClick={onExportCalendar}><CalendarDays size={15} /> Guardar en calendario (.ics)</button>
        <button type="button" className="text-button" onClick={onClose}>Cerrar <ChevronRight size={15} /></button>
      </div>
    </ModalFrame>
  );
}

export function RecipeDialog({ recipe, pantry, onAdd, onClose }: { recipe: Recipe; pantry: { id: string; n: string }[]; onAdd: () => void; onClose: () => void }) {
  const [checked, setChecked] = useState<number[]>([]);
  const missing = recipe.r.filter((id) => !pantry.some((item) => item.id === id));
  return (
    <ModalFrame title={recipe.t} eyebrow={recipe.c.toUpperCase()} onClose={onClose} className="recipe-dialog">
      <div className="recipe-detail-intro">
        <span><Clock3 size={15} /> {recipe.time} min</span>
        <span><Utensils size={15} /> {recipe.servings} porción</span>
        <span>~{recipe.k} kcal · {recipe.p} proteína</span>
        <span className={`recipe-pantry-status ${missing.length ? "is-missing" : "is-ready"}`}>{missing.length ? `Te faltan ${missing.length} ${missing.length === 1 ? "ingrediente" : "ingredientes"}` : "Lo tienes todo en tu despensa"}</span>
      </div>
      {missing.length > 0 && <p className="recipe-missing-note">Todavía no tienes en casa: <b>{missing.map((id) => recipeName(id)).join(", ")}</b>. Búscalos en tu lista de mercado.</p>}
      <div className="recipe-detail-grid">
        <div>
          <div className="recipe-detail-section-title"><ShoppingBasket size={17} /><h3>Ingredientes</h3></div>
          <p className="recipe-detail-hint">Toca cada ingrediente mientras preparas tu comida.</p>
          <div className="recipe-ingredients">
            {recipe.ingredients.map((ingredient, index) => <button key={ingredient} className={`recipe-ingredient ${checked.includes(index) ? "checked" : ""}`} onClick={() => setChecked((current) => current.includes(index) ? current.filter((item) => item !== index) : [...current, index])} aria-pressed={checked.includes(index)}><span>{checked.includes(index) && <Check size={12} />}</span>{ingredient}</button>)}
          </div>
        </div>
        <div>
          <div className="recipe-detail-section-title"><Utensils size={17} /><h3>Preparación</h3></div>
          <ol className="recipe-steps">{recipe.steps.map((step, index) => <li key={step}><span>{String(index + 1).padStart(2, "0")}</span><p>{step}</p></li>)}</ol>
        </div>
      </div>
      <div className="recipe-tip"><Info size={15} /><span>{recipe.tip}</span></div>
      <div className="recipe-detail-footer"><p>Valores aproximados por porción; ajusta a tus necesidades.</p><button className="button button-primary" onClick={onAdd}>Añadir a mi día</button></div>
    </ModalFrame>
  );
}

export function InstallDialog({
  isStandalone,
  onClose,
}: {
  isStandalone: boolean;
  onClose: () => void;
}) {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const [device, setDevice] = useState<"android" | "iphone">(isIOS ? "iphone" : "android");

  return (
    <ModalFrame title="Pon Mi Ritual en tu celular" eyebrow="GUÍA RÁPIDA" onClose={onClose} className="install-dialog">
      <p className="dialog-intro">
        Agrega Mi Ritual a la pantalla de inicio de tu celular en menos de un minuto. Quedará con su ícono de amanecer y abrirá como una app normal.
      </p>

      {isStandalone && (
        <div className="install-status-ready">
          <CheckCircle2 size={17} />
          <span>Ya estás usando Mi Ritual desde tu pantalla de inicio.</span>
        </div>
      )}

      <div className="dialog-tabs" role="tablist" aria-label="Tipo de celular">
        <button type="button" role="tab" aria-selected={device === "android"} className={`dialog-tab ${device === "android" ? "active" : ""}`} onClick={() => setDevice("android")}>
          <Smartphone size={15} /> Android (Chrome)
        </button>
        <button type="button" role="tab" aria-selected={device === "iphone"} className={`dialog-tab ${device === "iphone" ? "active" : ""}`} onClick={() => setDevice("iphone")}>
          <Smartphone size={15} /> iPhone (Safari)
        </button>
      </div>

      {device === "android" ? (
        <div className="phone-guide-card">
          <div className="phone-mockup" aria-hidden="true">
            <div className="phone-bar">
              <span>miritual</span>
              <b className="phone-tap-dot">⋮</b>
            </div>
            <div className="phone-menu-pop">
              <span>Nueva pestaña</span>
              <span className="phone-menu-active">＋ Agregar a pantalla principal</span>
              <span>Compartir</span>
            </div>
            <div className="phone-home-preview">
              <img src="/icon.svg" alt="" />
              <small>Mi Ritual</small>
            </div>
          </div>
          <ol className="phone-steps">
            <li><strong>Abre en Google Chrome</strong><span>Asegúrate de tener esta página abierta en Chrome desde tu Android.</span></li>
            <li><strong>Toca los tres puntos <b>⋮</b></strong><span>Están en la esquina superior derecha del navegador.</span></li>
            <li><strong>Toca «Agregar a pantalla principal»</strong><span>O «Instalar aplicación» si aparece esa opción, y confirma en <b>Agregar</b>.</span></li>
          </ol>
        </div>
      ) : (
        <div className="phone-guide-card">
          <div className="phone-mockup" aria-hidden="true">
            <div className="phone-home-preview phone-home-ios">
              <img src="/icon.svg" alt="" />
              <small>Mi Ritual</small>
            </div>
            <div className="phone-menu-pop">
              <span>Copiar enlace</span>
              <span className="phone-menu-active">⊞ Agregar a inicio</span>
              <span>Agregar a favoritos</span>
            </div>
            <div className="phone-bar phone-bar-bottom">
              <span>‹</span>
              <span>›</span>
              <b className="phone-tap-dot">↑</b>
              <span>▢</span>
            </div>
          </div>
          <ol className="phone-steps">
            <li><strong>Abre en Safari</strong><span>En iPhone esta opción funciona directamente desde el navegador Safari.</span></li>
            <li><strong>Toca el botón Compartir (↑)</strong><span>Es el cuadro con flecha hacia arriba en la barra inferior.</span></li>
            <li><strong>Desliza y toca «Agregar a inicio»</strong><span>Luego pulsa <b>Agregar</b> arriba a la derecha y listo.</span></li>
          </ol>
        </div>
      )}

      <div className="dialog-bottom-actions">
        <span className="install-tiny-note">Funciona con tu ícono de amanecer y a pantalla completa.</span>
        <button type="button" className="button button-primary" onClick={onClose}>Entendido</button>
      </div>
    </ModalFrame>
  );
}

export function PermissionsDialog({
  isNative,
  isAndroid,
  notifPerm,
  exactPerm,
  pedometerOn,
  onRequestNotif,
  onOpenExactSettings,
  onEnableSteps,
  onEnableAll,
  onDismiss,
}: {
  isNative: boolean;
  isAndroid: boolean;
  notifPerm: DevicePermState;
  exactPerm: DevicePermState;
  pedometerOn: boolean;
  onRequestNotif: () => void;
  onOpenExactSettings: () => void;
  onEnableSteps: () => void;
  onEnableAll: () => void;
  onDismiss: () => void;
}) {
  return (
    <ModalFrame title="Activa los permisos de tu celular" eyebrow="PARA QUE TODO FUNCIONE" onClose={onDismiss} className="perm-dialog">
      <p className="dialog-intro">
        Autoriza estos permisos una sola vez para que tus <b>alarmas y notificaciones</b> lleguen a tiempo y el <b>contador de pasos</b> use el sensor real de tu teléfono.
      </p>

      <div className="perm-list">
        <div className="perm-row">
          <span className={`perm-icon ${notifPerm === "granted" ? "ok" : ""}`}><Bell size={18} /></span>
          <div className="perm-copy">
            <strong>Notificaciones y alarmas</strong>
            <span>Para avisos de agua, pausas activas, ruptura e inicio de ayuno.</span>
          </div>
          {notifPerm === "granted" ? (
            <span className="perm-done"><Check size={13} /> Activo</span>
          ) : (
            <button type="button" className="button button-outline" onClick={onRequestNotif}>
              {notifPerm === "denied" ? "Bloqueado" : "Permitir"}
            </button>
          )}
        </div>

        {isNative && isAndroid && (
          <div className="perm-row">
            <span className={`perm-icon ${exactPerm === "granted" ? "ok" : ""}`}><Settings2 size={18} /></span>
            <div className="perm-copy">
              <strong>Alarmas exactas (Android)</strong>
              <span>Permite que las alarmas suenen a la hora exacta con la pantalla bloqueada.</span>
            </div>
            {exactPerm === "granted" ? (
              <span className="perm-done"><Check size={13} /> Activo</span>
            ) : (
              <button type="button" className="button button-outline" onClick={onOpenExactSettings}>Abrir ajuste</button>
            )}
          </div>
        )}

        <div className="perm-row">
          <span className={`perm-icon ${pedometerOn ? "ok" : ""}`}><Activity size={18} /></span>
          <div className="perm-copy">
            <strong>Movimiento y pasos</strong>
            <span>Usa el podómetro del celular e ignora giros o sacudidas falsas.</span>
          </div>
          {pedometerOn ? (
            <span className="perm-done"><Check size={13} /> Activo</span>
          ) : (
            <button type="button" className="button button-outline" onClick={onEnableSteps}>Activar</button>
          )}
        </div>
      </div>

      <div className="perm-footer">
        <button type="button" className="button button-primary button-full" onClick={onEnableAll}>
          Permitir todo y continuar
        </button>
        <button type="button" className="text-button" onClick={onDismiss}>Ahora no, hacerlo después</button>
      </div>
    </ModalFrame>
  );
}

const fmtDateLong = (value: string) => {
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return value;
  return new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", year: "numeric" }).format(new Date(y, m - 1, d));
};

function daysBetween(startDate: string, endDate: string): number {
  const [y1, m1, d1] = startDate.split("-").map(Number);
  const [y2, m2, d2] = endDate.split("-").map(Number);
  if (!y1 || !y2) return 0;
  const t1 = new Date(y1, m1 - 1, d1).getTime();
  const t2 = new Date(y2, m2 - 1, d2).getTime();
  return Math.max(0, Math.round(Math.abs(t2 - t1) / 86400000));
}

export function ProgressSummaryDialog({
  state,
  initialBeforeIdx,
  initialAfterIdx,
  onAddPhoto,
  onClose,
}: {
  state: AppState;
  initialBeforeIdx: number;
  initialAfterIdx: number;
  onAddPhoto: () => void;
  onClose: () => void;
}) {
  const photos = state.photos;
  const [mode, setMode] = useState<"slider" | "side">("slider");
  const [slider, setSlider] = useState(50);
  const [beforeIdx, setBeforeIdx] = useState(Math.max(0, Math.min(photos.length - 1, initialBeforeIdx)));
  const [afterIdx, setAfterIdx] = useState(Math.max(0, Math.min(photos.length - 1, initialAfterIdx)));

  const weights = [...state.weights].sort((a, b) => a.d.localeCompare(b.d) || (a.ts ?? 0) - (b.ts ?? 0));
  const firstW = weights[0]?.w ?? state.prof.w;
  const lastW = weights[weights.length - 1]?.w ?? state.prof.w;
  const totalDiff = lastW - firstW;
  const goalW = state.prof.gw;
  const wantsLose = firstW >= goalW;
  const totalToGo = Math.abs(firstW - goalW);
  const achieved = wantsLose ? firstW - lastW : lastW - firstW;
  const goalPct = totalToGo > 0.05 ? Math.max(0, Math.min(100, Math.round((achieved / totalToGo) * 100))) : 100;
  const remainingKg = Math.abs(lastW - goalW);

  const waterImpact = computeHydrationProgressImpact(state);
  const sleepImpact = computeSleepProgressImpact(state);
  const streakInfo = computeStreakAndHeatmap(state);
  const totalFasts = state.fast.hist.length;

  const measures = [...(state.measures ?? [])].sort((a, b) => a.d.localeCompare(b.d) || (a.ts ?? 0) - (b.ts ?? 0));
  const waistEntries = measures.filter((m) => typeof m.waist === "number" && m.waist > 0);
  const waistDelta = waistEntries.length >= 2
    ? (waistEntries[waistEntries.length - 1].waist! - waistEntries[0].waist!)
    : null;

  const beforePhoto = photos[beforeIdx];
  const afterPhoto = photos[afterIdx];
  const photoWeightDiff = beforePhoto && afterPhoto ? afterPhoto.w - beforePhoto.w : 0;
  const photoDays = beforePhoto && afterPhoto ? daysBetween(beforePhoto.d, afterPhoto.d) : 0;

  const headline =
    weights.length < 2
      ? `Punto de partida: ${lastW.toFixed(1)} kg`
      : totalDiff < -0.05
        ? `Has bajado ${Math.abs(totalDiff).toFixed(1)} kg`
        : totalDiff > 0.05
          ? `Variación de +${totalDiff.toFixed(1)} kg`
          : `Peso estable en ${lastW.toFixed(1)} kg`;

  return (
    <ModalFrame title="Resumen de tu progreso" eyebrow="TU EVOLUCIÓN REAL" onClose={onClose} className="progress-summary-dialog">
      <div className="ps-hero">
        <div className="ps-hero-main">
          <span className="ps-hero-badge"><Award size={14} /> {state.prof.n ? `Camino de ${state.prof.n}` : "Mi Ritual"}</span>
          <h3>{headline}</h3>
          <p>
            {weights.length >= 2
              ? `Empezaste en ${firstW.toFixed(1)} kg (${fmtDateLong(weights[0].d)}) y hoy estás en ${lastW.toFixed(1)} kg. ${remainingKg <= 0.2 ? "¡Llegaste a tu meta personal!" : `Te faltan ${remainingKg.toFixed(1)} kg para tu meta de ${goalW.toFixed(1)} kg.`}`
              : `Meta personal: ${goalW.toFixed(1)} kg. Registra un nuevo peso cuando quieras para ver tu evolución completa.`}
          </p>
        </div>
        <div className="ps-hero-pct">
          <strong>{goalPct}%</strong>
          <span>de tu meta</span>
        </div>
      </div>

      <div className="ps-stats-grid">
        <div className="ps-stat">
          <span>{totalDiff <= 0 ? <TrendingDown size={15} /> : <TrendingUp size={15} />} Peso</span>
          <strong>{totalDiff > 0 ? "+" : ""}{totalDiff.toFixed(1)} kg</strong>
        </div>
        <div className="ps-stat">
          <span><Flame size={15} /> Racha / Ayunos</span>
          <strong>{streakInfo.streak}d · {totalFasts} ay.</strong>
        </div>
        <div className="ps-stat">
          <span><Droplets size={15} /> Agua (7d)</span>
          <strong>{waterImpact.trackedDays ? `${waterImpact.avgLiters.toFixed(1)} L` : "Sin datos"}</strong>
        </div>
        <div className="ps-stat">
          <span><Moon size={15} /> Sueño (7d)</span>
          <strong>{sleepImpact.loggedDays ? `${sleepImpact.avgHours.toFixed(1)} h` : "Sin datos"}</strong>
        </div>
      </div>

      <div className="ps-impact-pills">
        <span className={`ps-impact-pill tone-${waterImpact.level === "none" ? "mid" : waterImpact.level}`}>
          <Droplets size={13} /> <b>Agua:</b> {waterImpact.headline}
        </span>
        <span className={`ps-impact-pill tone-${sleepImpact.level === "none" ? "mid" : sleepImpact.level}`}>
          <Moon size={13} /> <b>Sueño:</b> {sleepImpact.headline}
        </span>
        {waistDelta !== null && (
          <span className={`ps-impact-pill tone-${waistDelta <= 0 ? "great" : "mid"}`}>
            <Ruler size={13} /> <b>Cintura:</b> {waistDelta > 0 ? "+" : ""}{waistDelta.toFixed(1)} cm
          </span>
        )}
      </div>

      {photos.length >= 2 && beforePhoto && afterPhoto ? (
        <div className="ps-compare-section">
          <div className="ps-compare-head">
            <div>
              <span className="eyebrow">COMPARACIÓN VISUAL PRIVADA</span>
              <h4>
                Antes vs. Ahora
                {Math.abs(photoWeightDiff) >= 0.05 && (
                  <small className={photoWeightDiff <= 0 ? "is-down" : "is-up"}>
                    {photoWeightDiff > 0 ? "+" : ""}{photoWeightDiff.toFixed(1)} kg
                  </small>
                )}
                {photoDays > 0 && <small className="is-days">{photoDays} días</small>}
              </h4>
            </div>
            <div className="ps-mode-toggle" role="group" aria-label="Modo de comparación">
              <button type="button" className={mode === "slider" ? "active" : ""} onClick={() => setMode("slider")}>
                <SlidersHorizontal size={13} /> Deslizar
              </button>
              <button type="button" className={mode === "side" ? "active" : ""} onClick={() => setMode("side")}>
                <Columns2 size={13} /> Lado a lado
              </button>
            </div>
          </div>

          {photos.length > 2 && (
            <div className="ps-photo-pickers">
              <label>
                <span>Foto ANTES</span>
                <select value={beforeIdx} onChange={(e) => setBeforeIdx(Number(e.target.value))}>
                  {photos.map((p, idx) => (
                    <option key={p.id ?? `${p.d}-${idx}`} value={idx}>
                      #{idx + 1} · {fmtDateLong(p.d)} ({p.w.toFixed(1)} kg){p.note ? ` · ${p.note}` : ""}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Foto AHORA</span>
                <select value={afterIdx} onChange={(e) => setAfterIdx(Number(e.target.value))}>
                  {photos.map((p, idx) => (
                    <option key={p.id ?? `${p.d}-${idx}`} value={idx}>
                      #{idx + 1} · {fmtDateLong(p.d)} ({p.w.toFixed(1)} kg){p.note ? ` · ${p.note}` : ""}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {mode === "slider" ? (
            <div className="ps-slider-wrap">
              <div className="comparison-stage ps-stage">
                <img className="comparison-base" src={beforePhoto.img} alt={`Antes ${fmtDateLong(beforePhoto.d)}`} />
                <img className="comparison-overlay" style={{ clipPath: `inset(0 0 0 ${slider}%)` }} src={afterPhoto.img} alt={`Ahora ${fmtDateLong(afterPhoto.d)}`} />
                <span className="compare-split" style={{ left: `${slider}%` }} />
                <span className="compare-label compare-before">
                  ANTES · {beforePhoto.w.toFixed(1)} kg<br /><small>{fmtDateLong(beforePhoto.d)}</small>
                </span>
                <span className="compare-label compare-after">
                  AHORA · {afterPhoto.w.toFixed(1)} kg<br /><small>{fmtDateLong(afterPhoto.d)}</small>
                </span>
              </div>
              <input
                type="range"
                min={4}
                max={96}
                value={slider}
                onChange={(e) => setSlider(Number(e.target.value))}
                className="ps-range"
                aria-label="Deslizar para comparar Antes y Ahora"
              />
            </div>
          ) : (
            <div className="ps-side-grid">
              <figure>
                <span className="ps-side-tag">ANTES</span>
                <img src={beforePhoto.img} alt={`Antes ${fmtDateLong(beforePhoto.d)}`} />
                <figcaption>
                  <strong>{beforePhoto.w.toFixed(1)} kg</strong>
                  <small>{fmtDateLong(beforePhoto.d)}{beforePhoto.note ? ` · ${beforePhoto.note}` : ""}</small>
                </figcaption>
              </figure>
              <figure>
                <span className="ps-side-tag ps-side-after">AHORA</span>
                <img src={afterPhoto.img} alt={`Ahora ${fmtDateLong(afterPhoto.d)}`} />
                <figcaption>
                  <strong>{afterPhoto.w.toFixed(1)} kg</strong>
                  <small>{fmtDateLong(afterPhoto.d)}{afterPhoto.note ? ` · ${afterPhoto.note}` : ""}</small>
                </figcaption>
              </figure>
            </div>
          )}
        </div>
      ) : (
        <div className="ps-photo-empty">
          <Camera size={24} />
          <strong>{photos.length === 1 ? "Te falta solo 1 foto más para comparar Antes vs. Ahora" : "Sube 2 fotos privadas para ver tu comparación"}</strong>
          <span>Todas las fotos se guardan únicamente en tu dispositivo.</span>
          <button type="button" className="button button-outline" onClick={() => { onClose(); onAddPhoto(); }}>
            <Camera size={15} /> Subir foto ahora
          </button>
        </div>
      )}

      <div className="ps-quote">
        <Sparkles size={15} />
        <span>Cada cambio visible empieza con los pequeños hábitos que nadie ve. Sigue a tu ritmo.</span>
      </div>
    </ModalFrame>
  );
}

export function FoodLogDialog({
  onAddMeal,
  onClose,
}: {
  onAddMeal: (meal: Omit<MealLog, "id" | "time">) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<"all" | MealCategory>("all");
  const [mode, setMode] = useState<"search" | "custom">("search");
  const [name, setName] = useState("");
  const [kcal, setKcal] = useState("");
  const [prot, setProt] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [customCat, setCustomCat] = useState<MealCategory>("almuerzo");

  const normQuery = query.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const filtered = QUICK_FOODS_CO.filter((item) => {
    if (cat !== "all" && item.cat !== cat) return false;
    if (!normQuery) return true;
    const text = `${item.n} ${item.portion}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return text.includes(normQuery);
  });

  function submitCustom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const k = Math.max(0, Math.round(Number(kcal) || 0));
    if (!name.trim() || k <= 0) return;
    const p = prot !== "" ? Math.max(0, Math.round(Number(prot) || 0)) : undefined;
    const c = carbs !== "" ? Math.max(0, Math.round(Number(carbs) || 0)) : undefined;
    const g = fat !== "" ? Math.max(0, Math.round(Number(fat) || 0)) : undefined;
    onAddMeal({ n: name.trim(), k, p, c, g, cat: customCat });
    setName("");
    setKcal("");
    setProt("");
    setCarbs("");
    setFat("");
    onClose();
  }

  return (
    <ModalFrame title="Registrar alimento o bebida" eyebrow="DIARIO CON MACROS" onClose={onClose} className="foodlog-dialog">
      <div className="dialog-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={mode === "search"} className={`dialog-tab ${mode === "search" ? "active" : ""}`} onClick={() => setMode("search")}>
          <Search size={14} /> Alimentos rápidos
        </button>
        <button type="button" role="tab" aria-selected={mode === "custom"} className={`dialog-tab ${mode === "custom" ? "active" : ""}`} onClick={() => setMode("custom")}>
          <Plus size={14} /> Ingreso manual
        </button>
      </div>

      {mode === "search" ? (
        <>
          <div className="fl-search-box">
            <Search size={15} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar: arepa, huevos, pollo, café, empanada, jugo…"
              autoFocus
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label="Limpiar búsqueda">
                <X size={14} />
              </button>
            )}
          </div>
          <div className="fl-cat-row">
            <button type="button" className={cat === "all" ? "active" : ""} onClick={() => setCat("all")}>Todo</button>
            {MEAL_CATEGORIES.map((item) => (
              <button key={item.id} type="button" className={cat === item.id ? "active" : ""} onClick={() => setCat(item.id)}>
                {item.label}
              </button>
            ))}
          </div>
          <div className="fl-results">
            {filtered.map((item) => (
              <div className="fl-row" key={item.id}>
                <div>
                  <strong>{item.n}</strong>
                  <small>{item.portion} · <b>{item.k} kcal</b> · P {item.p}g · C {item.c}g · G {item.g}g</small>
                </div>
                <button
                  type="button"
                  className="fl-add-btn"
                  onClick={() => onAddMeal({ n: `${item.n} (${item.portion})`, k: item.k, p: item.p, c: item.c, g: item.g, cat: item.cat })}
                  aria-label={`Sumar ${item.n}`}
                >
                  <Plus size={16} />
                </button>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="fl-empty">
                <p>No encontramos «{query}». Puedes agregarlo con sus calorías en <b>Ingreso manual</b>.</p>
                <button
                  type="button"
                  className="button button-outline"
                  onClick={() => {
                    setName(query.trim());
                    setMode("custom");
                  }}
                >
                  Agregar «{query.trim()}» manual
                </button>
              </div>
            )}
          </div>
        </>
      ) : (
        <form onSubmit={submitCustom} className="fl-custom-form">
          <div className="dialog-form-grid">
            <div className="field-group field-wide">
              <label htmlFor="fl-name">¿Qué comiste o tomaste?</label>
              <input id="fl-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Sándwich de pollo y aguacate" maxLength={64} required />
            </div>
            <div className="field-group">
              <label htmlFor="fl-kcal">Calorías (kcal) *</label>
              <input id="fl-kcal" type="number" min="1" max="3500" value={kcal} onChange={(e) => setKcal(e.target.value)} placeholder="Ej. 350" required />
            </div>
            <div className="field-group">
              <label htmlFor="fl-cat">Momento</label>
              <select id="fl-cat" value={customCat} onChange={(e) => setCustomCat(e.target.value as MealCategory)}>
                {MEAL_CATEGORIES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="fl-p">Proteína (g · opcional)</label>
              <input id="fl-p" type="number" min="0" max="250" value={prot} onChange={(e) => setProt(e.target.value)} placeholder="Auto si lo dejas vacío" />
            </div>
            <div className="field-group">
              <label htmlFor="fl-c">Carbohidratos (g · opcional)</label>
              <input id="fl-c" type="number" min="0" max="400" value={carbs} onChange={(e) => setCarbs(e.target.value)} placeholder="Auto si lo dejas vacío" />
            </div>
            <div className="field-group field-wide">
              <label htmlFor="fl-g">Grasas (g · opcional)</label>
              <input id="fl-g" type="number" min="0" max="200" value={fat} onChange={(e) => setFat(e.target.value)} placeholder="Auto si lo dejas vacío" />
            </div>
          </div>
          <button type="submit" className="button button-primary button-full dialog-submit">Guardar en mi diario de hoy</button>
        </form>
      )}
    </ModalFrame>
  );
}
import { useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import {
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Copy,
  Download,
  Info,
  LockKeyhole,
  Settings2,
  ShoppingBasket,
  Smartphone,
  Upload,
  Utensils,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { loadAccounts, type AppState, type Recipe } from "../lib/ritual";
import { recipeName } from "../lib/pantry";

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
  onSave,
  onToggleNative,
  onExportCalendar,
  onOpenExactSettings,
  onClose,
}: {
  state: AppState;
  isNative: boolean;
  isAndroid: boolean;
  onSave: (values: AlertFormValues) => void;
  onToggleNative: () => void;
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
        <div className="notification-control-copy"><strong>{isNative ? (state.al.nativeOn ? "Avisos de este dispositivo activos" : "Avisos con pantalla bloqueada") : "Añade los horarios a tu calendario"}</strong><span>{isNative ? "Se programan localmente en el teléfono, sin servidor." : "El navegador mantiene avisos solo mientras está abierto. Usa el archivo de calendario para alarmas externas."}</span></div>
        {isNative ? <button className={`button ${state.al.nativeOn ? "button-outline" : "button-primary"}`} onClick={onToggleNative}>{state.al.nativeOn ? "Desactivar" : "Activar"}</button> : <button className="button button-outline" onClick={onExportCalendar}><CalendarDays size={15} /> Exportar .ics</button>}
      </div>
      {isNative && <div className="native-permission-note"><Info size={14} /><span>El sistema puede pedir permiso para notificaciones. Android puede retrasar avisos si no autorizas alarmas exactas o si el modo de ahorro está activo.</span>{isAndroid && <button className="text-button" onClick={onOpenExactSettings}><Settings2 size={14} /> Ajustar alarmas exactas</button>}</div>}
      <div className="dialog-bottom-actions"><button className="text-button" onClick={onExportCalendar}><CalendarDays size={15} /> Descargar calendario .ics</button><button className="text-button" onClick={onClose}>Cerrar <ChevronRight size={15} /></button></div>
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

const APK_COMMANDS = `npm install\nnpm run build\nnpx cap sync android\ncd android && ./gradlew assembleDebug`;

export function InstallDialog({
  canPromptInstall,
  isStandalone,
  onTriggerInstall,
  onDownloadBackup,
  onImportBackup,
  onCopyText,
  onClose,
}: {
  canPromptInstall: boolean;
  isStandalone: boolean;
  onTriggerInstall: () => void;
  onDownloadBackup: () => void;
  onImportBackup: (file: File) => void;
  onCopyText: (text: string, message: string) => void;
  onClose: () => void;
}) {
  const backupInputRef = useRef<HTMLInputElement>(null);
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const isIOS = /iPhone|iPad|iPod/i.test(ua);

  function handleBackupChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) onImportBackup(file);
  }

  return (
    <ModalFrame title="Descargar e instalar Mi Ritual" eyebrow="LLEVA TU APP CONTIGO" onClose={onClose} className="install-dialog">
      <div className="install-option-card install-option-primary">
        <div className="install-option-head">
          <span className="install-badge">OPCIÓN A · MÁS RÁPIDA (1 MINUTO)</span>
          <h3>Instalar directo en tu celular o computador</h3>
          <p>Queda en tu pantalla de inicio con su ícono de amanecer, a pantalla completa y sin pasar por tiendas.</p>
        </div>

        {isStandalone ? (
          <div className="install-status-ready">
            <CheckCircle2 size={17} />
            <span>¡Ya tienes Mi Ritual abierta como aplicación instalada en este dispositivo!</span>
          </div>
        ) : canPromptInstall ? (
          <button type="button" className="button button-primary button-full install-cta-btn" onClick={onTriggerInstall}>
            <Download size={16} /> Instalar Mi Ritual ahora
          </button>
        ) : null}

        <div className="install-steps-grid">
          <div className={`install-device-box ${!isIOS ? "highlight" : ""}`}>
            <strong><Smartphone size={14} /> En Android (Chrome)</strong>
            <ol>
              <li>Abre este enlace en <b>Google Chrome</b>.</li>
              <li>Toca los tres puntos <b>⋮</b> arriba a la derecha.</li>
              <li>Elige <b>Instalar aplicación</b> o <b>Agregar a pantalla principal</b>.</li>
            </ol>
          </div>
          <div className={`install-device-box ${isIOS ? "highlight" : ""}`}>
            <strong><Smartphone size={14} /> En iPhone (Safari)</strong>
            <ol>
              <li>Abre este enlace en <b>Safari</b>.</li>
              <li>Toca el botón <b>Compartir</b> (cuadro con flecha arriba).</li>
              <li>Desliza y toca <b>Agregar a inicio</b>.</li>
            </ol>
          </div>
        </div>
      </div>

      <div className="install-option-card">
        <div className="install-option-head">
          <span className="install-badge install-badge-warm">OPCIÓN B · ARCHIVO .APK NATIVO ANDROID</span>
          <h3>Compilar el instalador .APK (pasos 24/7 + alarmas bloqueadas)</h3>
          <p>El proyecto ya tiene la carpeta <b>android/</b> configurada con Ionic Capacitor y un flujo automático para generar el archivo <b>app-debug.apk</b>.</p>
        </div>

        <div className="install-apk-methods">
          <div className="install-apk-method">
            <strong>1. Sin instalar programas en tu PC (con GitHub gratis)</strong>
            <p>Sube la carpeta del proyecto a un repositorio en GitHub → entra a la pestaña <b>Actions</b> → flujo <b>Build Android APK</b> → descarga el archivo <b>Mi-Ritual-Android-APK</b> y ábrelo en tu celular Android.</p>
          </div>
          <div className="install-apk-method">
            <div className="install-code-head">
              <strong>2. En tu computador (con Node.js + Android Studio / JDK 21)</strong>
              <button type="button" className="text-button" onClick={() => onCopyText(APK_COMMANDS, "Comandos copiados al portapapeles.")}>
                <Copy size={13} /> Copiar comandos
              </button>
            </div>
            <pre className="install-code">{APK_COMMANDS}</pre>
            <small>El instalador queda listo en: <code>android/app/build/outputs/apk/debug/app-debug.apk</code></small>
          </div>
        </div>
      </div>

      <div className="install-backup-row">
        <div>
          <strong>Respaldo de tu despensa y progreso</strong>
          <span>Descarga una copia (.json) para pasar tus datos de la web al celular o al .APK.</span>
        </div>
        <div className="install-backup-actions">
          <button type="button" className="button button-outline" onClick={onDownloadBackup}>
            <Download size={14} /> Guardar copia
          </button>
          <button type="button" className="button button-outline" onClick={() => backupInputRef.current?.click()}>
            <Upload size={14} /> Cargar copia
          </button>
          <input ref={backupInputRef} type="file" accept="application/json,.json" className="visually-hidden" onChange={handleBackupChange} />
        </div>
      </div>
    </ModalFrame>
  );
}
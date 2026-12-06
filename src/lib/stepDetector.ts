export type GaitState = "idle" | "detecting" | "walking";

export type StepDetectorOptions = {
  /** Umbral mínimo de aceleración lineal (m/s²) de una pisada real. */
  minPeak?: number;
  /** Umbral máximo: picos mayores se tratan como sacudida brusca / golpe, no caminata. */
  maxPeak?: number;
  /** Tiempo mínimo entre pasos reales (ms) ≈ máx. 2.7 pasos/seg. */
  minIntervalMs?: number;
  /** Tiempo máximo entre pasos seguidos para mantener cadencia (ms). */
  maxIntervalMs?: number;
  /** Cantidad de picos rítmicos consecutivos exigidos antes de confirmar que caminas. */
  requiredStreak?: number;
  onSteps: (count: number) => void;
  onState?: (state: GaitState, streak: number) => void;
};

/**
 * Detector de pasos basado en cadencia de caminata real.
 * - Ignora giros lentos y cambios de mano (filtro pasa-altos de gravedad + umbral 2.7 m/s²).
 * - Descarta sacudidas violentas (> 16 m/s²) y reinicia el conteo candidato.
 * - Exige 4 pisadas seguidas con ritmo regular (360–1150 ms) antes de acreditar pasos;
 *   así, mover el teléfono una o dos veces sobre el escritorio suma 0 pasos.
 */
export class StepDetector {
  private gravity = { x: 0, y: 0, z: 9.81 };
  private gravityReady = false;
  private window: number[] = [];
  private prevFiltered = 0;
  private wasRising = false;
  private belowValley = true;
  private lastPeakAt = 0;
  private lastInterval = 0;
  private candidateCount = 0;
  private walking = false;
  private idleTimer: number | null = null;

  private readonly minPeak: number;
  private readonly maxPeak: number;
  private readonly minIntervalMs: number;
  private readonly maxIntervalMs: number;
  private readonly requiredStreak: number;
  private readonly onSteps: (count: number) => void;
  private readonly onState?: (state: GaitState, streak: number) => void;

  constructor(options: StepDetectorOptions) {
    this.minPeak = options.minPeak ?? 2.7;
    this.maxPeak = options.maxPeak ?? 16.0;
    this.minIntervalMs = options.minIntervalMs ?? 360;
    this.maxIntervalMs = options.maxIntervalMs ?? 1150;
    this.requiredStreak = options.requiredStreak ?? 4;
    this.onSteps = options.onSteps;
    this.onState = options.onState;
  }

  public reset() {
    this.gravityReady = false;
    this.window = [];
    this.prevFiltered = 0;
    this.wasRising = false;
    this.belowValley = true;
    this.candidateCount = 0;
    this.walking = false;
    this.lastInterval = 0;
    this.lastPeakAt = 0;
    if (this.idleTimer !== null) {
      window.clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
    this.onState?.("idle", 0);
  }

  public destroy() {
    if (this.idleTimer !== null) {
      window.clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
  }

  public process(event: DeviceMotionEvent, now = Date.now()) {
    const linear = this.extractLinearVertical(event);
    if (linear === null) return;

    // Sacudida brusca o golpe: invalida el candidato para no contar agitar el celular.
    if (Math.abs(linear) > this.maxPeak) {
      this.resetCandidate("idle");
      return;
    }

    // Suavizado corto (media móvil de 3 muestras) para eliminar vibración del pulso.
    this.window.push(linear);
    if (this.window.length > 3) this.window.shift();
    const filtered = this.window.reduce((sum, v) => sum + v, 0) / this.window.length;

    // Requiere volver a un valle claro antes de aceptar otra pisada.
    if (filtered < this.minPeak * 0.35) {
      this.belowValley = true;
    }

    const rising = filtered > this.prevFiltered;
    const isLocalPeak = this.wasRising && !rising && this.belowValley && this.prevFiltered >= this.minPeak;

    if (isLocalPeak) {
      this.belowValley = false;
      this.registerPeak(now);
    }

    this.wasRising = rising;
    this.prevFiltered = filtered;
  }

  private extractLinearVertical(event: DeviceMotionEvent): number | null {
    const rot = event.rotationRate;
    if (rot) {
      const angular = Math.hypot(rot.alpha ?? 0, rot.beta ?? 0, rot.gamma ?? 0);
      // Giro rápido de muñeca/pantalla (> 240 deg/s) sin caminar: ignorar.
      if (angular > 240) return null;
    }

    const g = event.accelerationIncludingGravity;
    if (g && g.x !== null && g.y !== null && g.z !== null) {
      if (!this.gravityReady) {
        this.gravity = { x: g.x, y: g.y, z: g.z };
        this.gravityReady = true;
        return 0;
      }
      const gNorm = Math.hypot(this.gravity.x, this.gravity.y, this.gravity.z) || 9.81;
      const lx = g.x - this.gravity.x;
      const ly = g.y - this.gravity.y;
      const lz = g.z - this.gravity.z;
      // Proyección con signo sobre el eje vertical (gravedad): caminar genera rebote vertical
      // (pico positivo al apoyar el talón y valle negativo al despegar); mover el móvil de lado
      // a lado produce aceleración lateral (~0 en el eje vertical).
      const vertical = (lx * this.gravity.x + ly * this.gravity.y + lz * this.gravity.z) / gNorm;
      // Solo actualizar el vector gravedad si no hay un golpe/sacudida extrema.
      if (Math.abs(vertical) <= this.maxPeak) {
        const alpha = 0.95;
        this.gravity.x = alpha * this.gravity.x + (1 - alpha) * g.x;
        this.gravity.y = alpha * this.gravity.y + (1 - alpha) * g.y;
        this.gravity.z = alpha * this.gravity.z + (1 - alpha) * g.z;
      }
      return vertical;
    }

    const acc = event.acceleration;
    if (acc && acc.x !== null && acc.y !== null && acc.z !== null) {
      return Math.hypot(acc.x, acc.y, acc.z) * 0.72;
    }

    return null;
  }

  private registerPeak(now: number) {
    const gap = this.lastPeakAt > 0 ? now - this.lastPeakAt : 0;

    if (this.lastPeakAt > 0 && gap < this.minIntervalMs) {
      return;
    }

    if (this.lastPeakAt === 0 || gap > this.maxIntervalMs) {
      this.candidateCount = 1;
      this.walking = false;
      this.lastInterval = 0;
      this.lastPeakAt = now;
      this.onState?.("detecting", 1);
      this.armIdleReset();
      return;
    }

    // Verificar consistencia rítmica con el paso anterior (caminar es periódico; mover el móvil al azar no).
    if (this.lastInterval > 0) {
      const ratio = Math.abs(gap - this.lastInterval) / Math.max(this.lastInterval, gap);
      if (ratio > 0.42) {
        this.candidateCount = 1;
        this.walking = false;
        this.lastInterval = gap;
        this.lastPeakAt = now;
        this.onState?.("detecting", 1);
        this.armIdleReset();
        return;
      }
    }

    this.lastInterval = gap;
    this.lastPeakAt = now;

    if (this.walking) {
      this.onSteps(1);
      this.onState?.("walking", this.requiredStreak);
    } else {
      this.candidateCount += 1;
      if (this.candidateCount >= this.requiredStreak) {
        this.walking = true;
        this.onSteps(this.candidateCount);
        this.onState?.("walking", this.candidateCount);
      } else {
        this.onState?.("detecting", this.candidateCount);
      }
    }

    this.armIdleReset();
  }

  private armIdleReset() {
    if (this.idleTimer !== null) window.clearTimeout(this.idleTimer);
    this.idleTimer = window.setTimeout(() => {
      this.resetCandidate("idle");
    }, this.maxIntervalMs + 400);
  }

  private resetCandidate(next: GaitState) {
    this.candidateCount = 0;
    this.walking = false;
    this.lastInterval = 0;
    this.onState?.(next, 0);
  }
}

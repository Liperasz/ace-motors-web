/** Estado contínuo do corredor: posição (em vagas) e velocidade (vagas por segundo). */
export interface CorridorSpring {
  position: number;
  velocity: number;
}

// mola criticamente amortecida: chega sem passar do ponto e aceita mudar de alvo no meio do caminho
const STIFFNESS = 90;
const DAMPING = 2 * Math.sqrt(STIFFNESS);
const SETTLE_DISTANCE = 0.0005;
const SETTLE_SPEED = 0.002;

// a inércia projeta o gesto por este tempo e nunca anda mais que estas vagas de uma vez
const THROW_SECONDS = 0.22;
const MAX_THROW = 3;
const EDGE_RESISTANCE = 0.3;

/** Avança a mola por `seconds` em direção ao alvo e diz se ela já assentou. */
export function stepSpring(spring: CorridorSpring, target: number, seconds: number): boolean {
  // passos pequenos mantêm a integração estável mesmo quando um quadro atrasa
  const steps = Math.max(1, Math.ceil(seconds / (1 / 120)));
  const delta = seconds / steps;

  for (let step = 0; step < steps; step++) {
    const force = STIFFNESS * (target - spring.position) - DAMPING * spring.velocity;

    spring.velocity += force * delta;
    spring.position += spring.velocity * delta;
  }

  const settled =
    Math.abs(target - spring.position) < SETTLE_DISTANCE &&
    Math.abs(spring.velocity) < SETTLE_SPEED;

  if (settled) {
    spring.position = target;
    spring.velocity = 0;
  }

  return settled;
}

/** Vaga onde o gesto termina: projeta a velocidade, arredonda e respeita as pontas. */
export function throwTarget(
  position: number,
  velocity: number,
  from: number,
  count: number,
): number {
  const projected = Math.round(position + velocity * THROW_SECONDS);
  const limited = Math.min(Math.max(projected, from - MAX_THROW), from + MAX_THROW);

  return clampIndex(limited, count);
}

/** Posição durante o arrasto: além das pontas o corredor resiste, como um elástico. */
export function dragPosition(raw: number, count: number): number {
  const last = count - 1;

  if (raw < 0) {
    return raw * EDGE_RESISTANCE;
  }

  if (raw > last) {
    return last + (raw - last) * EDGE_RESISTANCE;
  }

  return raw;
}

export function clampIndex(index: number, count: number): number {
  return Math.min(Math.max(index, 0), Math.max(count - 1, 0));
}

/** Aparência de uma vaga a `distance` vagas do centro (escala, opacidade, subida e luz). */
export function slotLook(
  distance: number,
  compact: boolean,
): {
  scale: number;
  opacity: number;
  lift: number;
  near: number;
} {
  const far = Math.abs(distance);
  const first = Math.min(far, 1);
  const second = Math.min(Math.max(far - 1, 0), 1);
  const third = Math.min(Math.max(far - 2, 0), 1);
  const neighbourScale = compact ? 0.72 : 0.56;
  const neighbourOpacity = compact ? 0.32 : 0.4;

  return {
    scale: 1 - (1 - neighbourScale) * first - 0.14 * second,
    opacity: 1 - (1 - neighbourOpacity) * first - (neighbourOpacity - 0.14) * second - 0.14 * third,
    lift: first * 0.035 + second * 0.02,
    near: 1 - first,
  };
}

// a roda do mouse anda um veículo por gesto: acumula até o limiar e trava até a roda silenciar
export const WHEEL_THRESHOLD = 60;
export const WHEEL_QUIET_MS = 250;

/** Estado do gesto da roda: deslocamento acumulado e a trava que dura até a roda silenciar. */
export interface WheelGate {
  accumulated: number;
  locked: boolean;
}

export interface WheelOutcome {
  /** Veículos a andar neste evento: -1, 0 ou 1. */
  step: -1 | 0 | 1;
  /** Se o corredor consumiu o evento (false: deixa a página rolar). */
  consume: boolean;
}

/**
 * Decide o que um evento de roda vertical faz. Nas pontas o evento passa para a página,
 * para ela poder rolar até o trilho e o rodapé; dentro da trava o evento é engolido.
 */
export function wheelStep(
  gate: WheelGate,
  deltaY: number,
  index: number,
  count: number,
): WheelOutcome {
  const direction = Math.sign(deltaY);
  const atEnd = (direction < 0 && index <= 0) || (direction > 0 && index >= count - 1);

  if (direction === 0) {
    return { step: 0, consume: false };
  }

  if (gate.locked) {
    // a inércia que sobra depois de um passo não rola a página nem anda de novo
    return { step: 0, consume: true };
  }

  if (atEnd) {
    gate.accumulated = 0;

    return { step: 0, consume: false };
  }

  // inverter o sentido recomeça a conta
  if (Math.sign(gate.accumulated) !== direction) {
    gate.accumulated = 0;
  }

  gate.accumulated += deltaY;

  if (Math.abs(gate.accumulated) < WHEEL_THRESHOLD) {
    return { step: 0, consume: true };
  }

  gate.accumulated = 0;
  gate.locked = true;

  return { step: direction as -1 | 1, consume: true };
}

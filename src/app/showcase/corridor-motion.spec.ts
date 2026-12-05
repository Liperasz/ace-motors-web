import {
  WheelGate,
  dragPosition,
  slotLook,
  stepSpring,
  throwTarget,
  wheelStep,
} from './corridor-motion';

describe('corridor motion', () => {
  it('settles the spring exactly on the target without overshooting', () => {
    const spring = { position: 0, velocity: 0 };
    let settled = false;
    let highest = 0;

    for (let frame = 0; frame < 240 && !settled; frame++) {
      settled = stepSpring(spring, 3, 1 / 60);
      highest = Math.max(highest, spring.position);
    }

    expect(settled).toBe(true);
    expect(spring.position).toBe(3);
    expect(highest).toBeLessThanOrEqual(3.001);
  });

  it('projects a throw by its velocity, at most three vehicles away and inside the ends', () => {
    expect(throwTarget(4.2, 0, 4, 10)).toBe(4);
    expect(throwTarget(4.6, 10, 4, 10)).toBe(7);
    expect(throwTarget(1.2, -20, 1, 10)).toBe(0);
  });

  it('resists the drag past the ends like an elastic', () => {
    expect(dragPosition(2, 5)).toBe(2);
    expect(dragPosition(-1, 5)).toBeCloseTo(-0.3);
    expect(dragPosition(5, 5)).toBeCloseTo(4.3);
  });

  it('shrinks and dims the neighbours and lights only the centre', () => {
    const centre = slotLook(0, false);
    const neighbour = slotLook(1, false);
    const far = slotLook(-3, false);

    expect(centre).toMatchObject({ scale: 1, opacity: 1, near: 1 });
    expect(neighbour.scale).toBeCloseTo(0.56);
    expect(neighbour.near).toBe(0);
    expect(far.opacity).toBeCloseTo(0);
  });
});

describe('corridor wheel gesture', () => {
  const fresh = (): WheelGate => ({ accumulated: 0, locked: false });

  it('accumulates small deltas and steps once the threshold is reached', () => {
    const gate = fresh();

    expect(wheelStep(gate, 25, 2, 5)).toEqual({ step: 0, consume: true });
    expect(wheelStep(gate, 25, 2, 5)).toEqual({ step: 0, consume: true });
    expect(wheelStep(gate, 25, 2, 5)).toEqual({ step: 1, consume: true });
    expect(gate.locked).toBe(true);
  });

  it('steps backwards on a negative delta and restarts the count when the direction flips', () => {
    const gate = fresh();

    wheelStep(gate, 40, 2, 5);

    expect(wheelStep(gate, -40, 2, 5)).toEqual({ step: 0, consume: true });
    expect(wheelStep(gate, -40, 2, 5)).toEqual({ step: -1, consume: true });
  });

  it('swallows the rest of a burst while locked, so one burst is one vehicle', () => {
    const gate = fresh();

    expect(wheelStep(gate, 100, 2, 5).step).toBe(1);
    expect(wheelStep(gate, 100, 3, 5)).toEqual({ step: 0, consume: true });
    expect(wheelStep(gate, 100, 3, 5)).toEqual({ step: 0, consume: true });

    gate.locked = false;

    expect(wheelStep(gate, 100, 3, 5).step).toBe(1);
  });

  it('lets the event through at the first and last vehicle', () => {
    expect(wheelStep(fresh(), 100, 4, 5)).toEqual({ step: 0, consume: false });
    expect(wheelStep(fresh(), -100, 0, 5)).toEqual({ step: 0, consume: false });
    expect(wheelStep(fresh(), -100, 4, 5).step).toBe(-1);
  });
});

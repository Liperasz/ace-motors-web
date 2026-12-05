import { markVehicleMorph, takeVehicleMorph } from './vehicle-morph';

describe('vehicle morph flag', () => {
  it('is taken only once after being marked', () => {
    markVehicleMorph();

    expect(takeVehicleMorph()).toBe(true);
    expect(takeVehicleMorph()).toBe(false);
  });
});

// o palco escolhido "viaja" até a página do veículo pela View Transitions API (view-transition-name)
let morphPending = false;

/** Avisa que a próxima página de veículo chega por uma transição do próprio veículo. */
export function markVehicleMorph(): void {
  morphPending = true;
}

/** Consome o aviso: devolve se a página atual chegou pela transição do veículo. */
export function takeVehicleMorph(): boolean {
  const pending = morphPending;

  morphPending = false;

  return pending;
}

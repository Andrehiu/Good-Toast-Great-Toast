// PLACEHOLDER (needs owner): every look name and unlock below is a stand-in until the art task names the real ones.
// Choice 0 of each slot is always unlocked. `unlock` is `gift:<animal>` (3 hearts in the regulars' book) or `owned:<upgrade id>`.
export interface LookChoice {
  id: string;
  name: string;
  unlock: string | null;
}
export interface LookSlot {
  id: string;
  name: string;
  choices: readonly LookChoice[];
}

export const SLOTS: readonly LookSlot[] = [
  { id: 'curtains', name: 'Curtains', choices: [
    { id: 'plain', name: 'Plain', unlock: null },
    { id: 'checks', name: 'Checks', unlock: 'gift:bunny' },
    { id: 'stripes', name: 'Stripes', unlock: 'owned:chairs' },
  ] },
  { id: 'mugs', name: 'Mugs', choices: [
    { id: 'white', name: 'White', unlock: null },
    { id: 'blue', name: 'Blue', unlock: 'gift:bear' },
  ] },
  { id: 'chalkboard', name: 'Chalkboard', choices: [
    { id: 'menu', name: 'Menu', unlock: null },
    { id: 'doodles', name: 'Doodles', unlock: 'gift:cat' },
    { id: 'sign', name: 'Hours sign', unlock: 'owned:hours' },
  ] },
  { id: 'shelf', name: 'Shelf', choices: [
    { id: 'books', name: 'Books', unlock: null },
    { id: 'plants', name: 'Plants', unlock: 'gift:mouse' },
    { id: 'jars', name: 'Jam jars', unlock: 'owned:pan2' },
  ] },
];

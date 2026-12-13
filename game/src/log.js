// Catch log and the day's ledger: every landed fish is counted, weighed,
// valued and sold to the market stall, which funds the gear shop.
export class CatchLog {
  constructor() {
    this.entries = [];       // {species, kg, value, spot, phase, day}
    this.wallet = 12;        // starting float for a first upgrade path
    this.dayValue = 0;
    this.dayCount = 0;
    this.dayWeight = 0;
    this.best = null;        // heaviest entry ever
    this.speciesSeen = new Set();
  }

  record(species, kg, value, spotName, phaseName, day) {
    const entry = { species, kg, value, spot: spotName, phase: phaseName, day };
    this.entries.unshift(entry);
    this.wallet += value;
    this.dayValue += value;
    this.dayCount++;
    this.dayWeight = +(this.dayWeight + kg).toFixed(2);
    this.speciesSeen.add(species.id);
    if (!this.best || kg > this.best.kg) this.best = entry;
    return entry;
  }

  spend(amount) {
    if (this.wallet < amount) return false;
    this.wallet -= amount;
    return true;
  }

  newDay() {
    this.dayValue = 0;
    this.dayCount = 0;
    this.dayWeight = 0;
  }

  get totalCount() { return this.entries.length; }
  get totalValue() { return this.entries.reduce((s, e) => s + e.value, 0); }
}

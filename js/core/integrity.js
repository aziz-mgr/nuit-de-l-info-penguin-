/* =====================================================================
   integrity.js — WEB INTEGRITY: how much of the digital world humanity
   has restored, from 0% to 100%.

   The value is never stored as a number: it is derived from the set of
   restored nodes in the save, so the meter, the environments and the
   save can never disagree. Each level holds 25%:

     T1   +10%  first terminal answered correctly (not revealed)
     T2   +10%  second terminal answered correctly
     core  +5%  the sector is completed (its environment stabilises)

   Exception: the AI sector's core node (the CORE system, last 5%) is
   restored ONLY by a final assessment score strictly above 50/100. That
   score restores every remaining node at once (the full restoration
   ending). At 50 or below the web stays partly corrupted: gameplay alone
   tops out at 95%, so a failed assessment always leaves visible errors.

   A node is rewarded once (no duplicates on replay) and a revealed /
   failed terminal never restores anything.
   ===================================================================== */
(function () {
  'use strict';

  const W = { T1: 10, T2: 10, core: 5 };
  const LABELS = {
    logic: { T1: 'NEURAL NETWORK RECONNECTED', T2: 'LOGIC MECHANISMS REACTIVATED', core: 'LOGIC CITY STABILISED' },
    buglab: { T1: 'WEBSITE COMPONENTS REBUILT', T2: 'CODE REPAIRED · BUGS ELIMINATED', core: 'BUG LAB INTERFACES RESTORED' },
    cyber: { T1: 'SECURITY VULNERABILITY CLOSED', T2: 'FIREWALL RESTORED · VIRUSES PURGED', core: 'DIGITAL STRUCTURES PROTECTED' },
    ai: { T1: 'MISLEADING AI DATA CORRECTED', T2: 'DATA NETWORK RESTORED', core: 'CORE SYSTEM STABILISED' },
  };

  const NODES = GH.Save.NODE_IDS.map((id) => {
    const [level, key] = id.split(':');
    return { id, level, key, w: W[key], label: LABELS[level][key] };
  });
  const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));

  const Integrity = {
    NODES,
    WEIGHTS: W,
    node: (id) => byId[id],
    has: (id) => GH.Save.data.integrity.includes(id),
    /** Total WEB INTEGRITY, 0..100. */
    value() { return GH.Save.data.integrity.reduce((s, id) => s + (byId[id] ? byId[id].w : 0), 0); },
    /** Integrity held by one level, 0..25. */
    levelValue(level) { return NODES.filter((n) => n.level === level && Integrity.has(n.id)).reduce((s, n) => s + n.w, 0); },
    /** { T1: bool, T2: bool, core: bool } for one level. */
    levelNodes(level) {
      const o = {};
      NODES.filter((n) => n.level === level).forEach((n) => (o[n.key] = Integrity.has(n.id)));
      return o;
    },
    complete() { return Integrity.value() >= 100; },
    PASS_MARK: GH.Save.PASS_MARK,
    ASSESS_NODE: GH.Save.ASSESS_NODE,
    /** Does a final assessment score restore the website? (strictly greater than 50) */
    passes: (total) => GH.Save.passes(total),
    /** Nodes still corrupted, in restoration order. */
    missing() { return NODES.filter((n) => !Integrity.has(n.id)); },
    /**
     * Restore one node. Returns the integrity gained (0 if it was already
     * restored, so a challenge can never be rewarded twice). Saves at once.
     */
    award(id) {
      const n = byId[id];
      if (!n || Integrity.has(id)) return 0;
      GH.Save.data.integrity.push(id);
      GH.Save.write();
      GH.bus.emit('integrity:change', { node: n, value: Integrity.value() });
      return n.w;
    },
  };

  GH.Integrity = Integrity;
})();

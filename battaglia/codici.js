// Codici che aprono la versione completa (squadre). Qui ci sono solo le impronte: i codici veri non stanno nel repository.
const Codici = (() => {
  const SALE = 'yellow-month-2027:', CHIAVE = 'battaglia-completa', IMPRONTE = [
    'fb81dfb0e688e69d93109463ae7d3a2cbd0d3123aed429563876d01c4ee6e5fd',
    '500663f2a2cce683501667aa4c2be9862847f3f34eaa3402d5ea505456fafd10',
    'b484fd43842e54ea1e98efe255ab7d66ef7364fa508c934fea3e395475ca6a8b',
    '0363801f4125578f4d858f74902becc48aaa8cdbc6904dd63beb794c567b5c71',
    'bb227be107f3b096115dc1be887ca0ae5e05dd5c1c68ac6815ab13d63aeb48ab',
    '8f7a41588d69472b1a38a116a0fc23cf54ae399a5df1139df3982e2865e6a393',
    '3b08ad237c0e34b54432c9d79b496eeccaeaa417bc21c8a422ef454d2c48675a',
    '68f850acfd86f71e377170789fce93be4e722580aef7df6052a2db70cbdec74b',
    '772d2b21bb8499c3f581071555333938c9b439c339ead0ac815c969efb8c30de',
    '154d0588276815ac48c1ed696f4c05c34f97bcbd457d8e106546f760d733259b',
    'd1dd38ea10c8f48d44df07cf3565b7edf3954eee5830e00216e45928c5d3a385',
    'eebb363e858a5405dd33f3caf2b19d51f6cfc4fcddb115960d5f32e762832b98',
    'cd32f3233c71cd8303bac8d8fa5d4919220266ecac77551177786917396ba2ec',
    '3f3cef731a2046ce2d6094fae003ae6d93246bd5fbe1f900e3ccafca9549337d',
    'e68ccdc2982e265a62d678d93282ec59eb8637772109bdb89f11cd1d278eb876',
    '72347c0e13c4a747956ff160e10f08dcdbdd3a60f3567677152351cf807d7a8e',
    '1bb9fbbd7ae20470cd576b19bdbb89715db292207929f84821d301897a17aef5',
    '2f49c430647170f3e551cdff174d95a81e197a0c907ceeb9343bc0f2069ae1e2',
    'fe5d230a5292cad12f1f390ae3da58b561a006c724fe55b2f5798da86b7425bd',
    'd3575b2c86d0dc7755b30790dba3fa43b958e77788217990872985abaca62fd6',
    'be7dd0da23971a651076ac98fae7b4609c8f4d88b1a9e5fa316f25cb19a9d4dd'
  ];
  let aperto = false; try { aperto = IMPRONTE.includes(localStorage.getItem(CHIAVE)); } catch (e) {}
  const pulisci = (t) => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  async function prova(t) {
    const c = pulisci(t); if (c.length !== 8) return false;
    const h = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(SALE + c))), b => b.toString(16).padStart(2, '0')).join('');
    if (!IMPRONTE.includes(h)) return false;
    aperto = true; try { localStorage.setItem(CHIAVE, h); } catch (e) {} return true;
  }
  return { prova, pulisci, get aperto() { return aperto; } };
})();

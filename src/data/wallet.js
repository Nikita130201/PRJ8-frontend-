export const networks = ['TRC20', 'ERC20'];
export function validWallet(network, address) {
  return (
    typeof address === 'string' &&
    ((network === 'TRC20' && /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(address)) ||
      (network === 'ERC20' && /^0x[0-9a-fA-F]{40}$/.test(address)))
  );
}

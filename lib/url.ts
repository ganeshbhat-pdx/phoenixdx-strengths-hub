/** Updates the address bar without navigating. (The standalone demo swaps this for its own version.) */
export function replaceUrl(url: string) {
  window.history.replaceState(null, '', url);
}

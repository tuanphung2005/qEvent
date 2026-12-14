/** Full-page redirect to a provider's hosted payment page. */
export function redirectTo(url: string): void {
  window.location.assign(url);
}

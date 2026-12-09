/** Returns true only for requests whose origin and path belong to the configured API. */
export function isApiRequest(requestUrl: string, apiUrl: string): boolean {
  try {
    const browserOrigin =
      typeof window !== 'undefined' ? window.location.origin : 'http://localhost';
    const api = new URL(apiUrl, browserOrigin);
    const request = new URL(requestUrl, browserOrigin);
    const apiPath = api.pathname.replace(/\/+$/, '') || '/';
    const matchesPath =
      apiPath === '/'
        ? request.pathname.startsWith('/')
        : request.pathname === apiPath || request.pathname.startsWith(`${apiPath}/`);

    return request.origin === api.origin && matchesPath;
  } catch {
    return false;
  }
}

/** Matches an API endpoint by exact pathname, ignoring query parameters. */
export function isApiEndpoint(requestUrl: string, apiUrl: string, endpoint: string): boolean {
  if (!isApiRequest(requestUrl, apiUrl)) {
    return false;
  }

  try {
    const browserOrigin =
      typeof window !== 'undefined' ? window.location.origin : 'http://localhost';
    const api = new URL(apiUrl, browserOrigin);
    const request = new URL(requestUrl, browserOrigin);
    const apiPath = api.pathname.replace(/\/+$/, '');
    const endpointPath = `/${endpoint.replace(/^\/+/, '')}`;
    return request.pathname === `${apiPath}${endpointPath}`;
  } catch {
    return false;
  }
}

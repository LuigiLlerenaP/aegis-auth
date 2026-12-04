/**
 * Estado mínimo de sesión en el cliente (sin JWT).
 * La autenticación real vive en cookies HttpOnly gestionadas por ASP.NET Core Identity / OpenIddict.
 */
export type CookieSessionState = {
  readonly isAuthenticated: boolean;
  readonly email: string | null;
};

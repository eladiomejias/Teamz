export const environment = {
  production: true,
  apiFootball: {
    baseUrl: 'https://v3.football.api-sports.io',
    apiKey: 'cacc56d0823a2097be7320827c9f3e80'
  },
  // Fuente gratuita para temporada actual/anterior.
  // Regístrate gratis en https://www.football-data.org/client/register
  // Se accede vía proxy (proxy.conf.json) para evitar el problema de CORS
  // (football-data.org devuelve Access-Control-Allow-Origin sin el puerto).
  footballData: {
    baseUrl: '/football-data/v4',
    token: 'f4ef352ea5c744a991fda69ae7ce3d36'
  }
};

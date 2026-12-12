// This file can be replaced during build by using the `fileReplacements` array.
// `ng build --prod` replaces `environment.ts` with `environment.prod.ts`.
// The list of file replacements can be found in `angular.json`.

export const environment = {
  production: false,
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

/*
 * For easier debugging in development mode, you can import the following file
 * to ignore zone related error stack frames such as `zone.run`, `zoneDelegate.invokeTask`.
 *
 * This import should be commented out in production mode because it will have a negative impact
 * on performance if an error is thrown.
 */
// import 'zone.js/dist/zone-error';  // Included with Angular CLI.

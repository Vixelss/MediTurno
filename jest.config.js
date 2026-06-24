/** @type {import('jest').Config} */
module.exports = {
  projects: [
    {
      displayName: { name: 'ALEX VIVANCO', color: 'blueBright' },
      testEnvironment: 'node',
      testMatch: ['<rootDir>/pruebas_unitarias/alex.vivanco.test.js'],
    },
    {
      displayName: { name: 'GABRIEL NARANJO', color: 'greenBright' },
      testEnvironment: 'node',
      testMatch: ['<rootDir>/pruebas_unitarias/gabriel.naranjo.test.js'],
    },
    {
      displayName: { name: 'DANIEL CARRANZA', color: 'yellowBright' },
      testEnvironment: 'node',
      testMatch: ['<rootDir>/pruebas_unitarias/daniel.carranza.test.js'],
    },
    {
      displayName: { name: 'JORDY NOGALES', color: 'magentaBright' },
      testEnvironment: 'node',
      testMatch: ['<rootDir>/pruebas_unitarias/jordy.nogales.test.js'],
    },
  ],
}

module.exports = { preset: 'ts-jest', testEnvironment: 'node', testTimeout: 600000, testMatch: ['**/tests/**/*.test.ts'], collectCoverageFrom: ['src/**/*.ts', '!src/server.ts'] };

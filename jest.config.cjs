// jest.config.cjs
module.exports = {
    preset: 'ts-jest',
    testEnvironment: 'node',
    // Biến đổi .ts bằng ts-jest
    transform: {
        '^.+\\.(ts|tsx)$': 'ts-jest'
    },
    // patterns test
    testRegex: '(/tests/.*|(\\.|/)(test|spec))\\.(ts|tsx|js)$',
    moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
    // nếu cần tương thích với path aliases, map ở đây
    // moduleNameMapper: { '^@src/(.*)$': '<rootDir>/src/$1' }
    globals: {
        'ts-jest': {
            tsconfig: 'tsconfig.json'
        }
    }
};
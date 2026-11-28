module.exports = {
    env: {
        browser: true,
        es6: true,
        node: true,
    },
    extends: [
        "plugin:@typescript-eslint/recommended",
        "plugin:@typescript-eslint/recommended-requiring-type-checking",
        "prettier",
        "plugin:jsdoc/recommended",

        
        
    ],
    parser: "@typescript-eslint/parser",
    parserOptions: {
        createDefaultProgram: true,
        project: [
            "./tsconfig.json",
            "./packages/*/tsconfig.json",
            "./packages/chains/*/tsconfig.json",
        ],
        sourceType: "module",
    },
    plugins: [
        "eslint-plugin-react",
        "eslint-plugin-import",
        "eslint-plugin-no-null",
        "eslint-plugin-jsdoc",
        "@typescript-eslint",
        "security",
        "jsdoc",
    ],
    rules: {
        "prefer-const": "warn",
        "jsdoc/newline-after-description": "warn",
        "jsdoc/check-indentation": "warn",
        "no-console": [
            "warn",
            {
                allow: [
                    "error",
                    "dir",
                    "time",
                    "timeEnd",
                    "timeLog",
                    "trace",
                    "assert",
                    "clear",
                    "count",
                    "countReset",
                    "group",
                    "groupEnd",
                    "table",
                    "dirxml",
                    "warn",
                    "groupCollapsed",
                    "Console",
                    "profile",
                    "profileEnd",
                    "timeStamp",
                    "context",
                ],
            },
        ],
        "@typescript-eslint/no-shadow": [
            "warn",
            {
                hoist: "all",
            },
        ],
        "@typescript-eslint/await-thenable": "warn",
        "spaced-comment": [
            "warn",
            "always",
            {
                markers: ["/"],
            },
        ],
        "@typescript-eslint/dot-notation": "warn",
        "no-constant-condition": ["warn", { checkLoops: false }],
        "no-empty": "warn",
        "id-blacklist": [
            "warn",
            "any",
            "Number",
            "number",
            "String",
            "string",
            "Boolean",
            "boolean",
            "Undefined",
            "undefined",
        ],
        "@typescript-eslint/quotes": [
            "warn",
            "double",
            {
                allowTemplateLiterals: true,
            },
        ],
        "@typescript-eslint/no-unused-vars": [
            "warn",
            {
                argsIgnorePattern: "^_",
                varsIgnorePattern: "^_",
                caughtErrorsIgnorePattern: "^_",
            },
        ],
        "@typescript-eslint/restrict-template-expressions": [
            "warn",
            {
                allowNumber: true,
                allowBoolean: true,
                allowAny: false,
                allowNullish: false,
            },
        ],
        "@typescript-eslint/array-type": [
            "warn",
            {
                default: "array-simple",
            },
        ],
        "@typescript-eslint/explicit-member-accessibility": ["warn"],

        "jsdoc/no-types": 1,
        "jsdoc/require-param-type": 0,
        "jsdoc/require-property-type": 0,
        "jsdoc/require-returns-type": 0,
        "jsdoc/tag-lines": 0,
        "jsdoc/check-tag-names": [
            "warn",
            {
                definedTags: ["category", "hidden"],
            },
        ],
        "jsdoc/require-jsdoc": [
            "off",
            {
                publicOnly: true,
                require: {
                    ArrowFunctionExpression: true,
                    ClassDeclaration: true,
                    ClassExpression: true,
                    FunctionDeclaration: true,
                    FunctionExpression: true,
                    MethodDefinition: true,
                },
            },
        ],
        
        "jsdoc/require-param": 0,
        "jsdoc/require-returns": 0,

        
        "import/no-extraneous-dependencies": "off",
        "@typescript-eslint/explicit-module-boundary-types": [
            "warn",
            {
                allowArgumentsExplicitlyTypedAsAny: true,
            },
        ],
        "@typescript-eslint/ban-types": "off",
        "@typescript-eslint/no-unsafe-argument": "off",
        "@typescript-eslint/no-unsafe-assignment": "off",
        "@typescript-eslint/no-unsafe-member-access": "off",
        "@typescript-eslint/no-unsafe-call": "off",
        "@typescript-eslint/no-unsafe-return": "off",
        "@typescript-eslint/no-empty-function": "off",
        "@typescript-eslint/unbound-method": "off",
        "@typescript-eslint/no-inferrable-types": "off",
        "@typescript-eslint/no-empty-interface": "off",

        
        "@typescript-eslint/no-unnecessary-condition": [
            "off",
            {
                allowConstantLoopConditions: true,
            },
        ],

        "require-await": "off",
        "@typescript-eslint/require-await": "warn",
        "@typescript-eslint/promise-function-async": "off",
        "@typescript-elint/no-explicit-any": "off",

        
        "@typescript-eslint/no-unnecessary-type-assertion": "warn",

        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
    },
};

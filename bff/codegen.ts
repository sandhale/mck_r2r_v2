import type { CodegenConfig } from '@graphql-codegen/cli';

const config: CodegenConfig = {
  schema: 'src/schema/*.graphql',
  generates: {
    'src/__generated__/resolvers.ts': {
      plugins: ['typescript', 'typescript-resolvers'],
      config: {
        useTypeImports: true,
        contextType: '../context.js#GraphQLContext',
        enumsAsTypes: true,
        avoidOptionals: { field: true, inputValue: false, object: true },
        scalars: {
          DateTime: { input: 'Date', output: 'string | Date' },
          Date: { input: 'Date', output: 'string | Date' },
        },
        mappers: {
          Application: '../mappers/application.js#ApplicationModel',
        },
      },
    },
  },
};

export default config;

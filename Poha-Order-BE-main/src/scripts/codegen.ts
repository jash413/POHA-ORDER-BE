import 'reflect-metadata';
import { exec } from 'child_process';
import { readFileSync, writeFileSync } from 'fs';
import { buildSchema, parse } from 'graphql';
import { buildSchema as generateSchemaFile } from 'type-graphql';
import { resolvers } from '../modules';
import authChecker from '../utils/authChecker';

// Function to recursively get fields for a type
(async () => {
  function getFields(type: string, schema: any) {
    const fields = schema.getType(type).getFields();
    let fieldStr = '';
    for (const fieldName in fields) {
      const fieldType = fields[fieldName].type
        .toString()
        .replace(/[!\[\]]/g, ''); // Remove non-null, array symbols
      const gqlType = schema.getType(fieldType);
      if (gqlType.getFields) {
        // It's a complex type, recurse
        fieldStr += `    ${fieldName} {\n${getFields(
          fieldType,
          schema
        )}    }\n`;
      } else if (
        gqlType.astNode &&
        (gqlType.astNode.kind === 'UnionTypeDefinition' ||
          gqlType.astNode.kind === 'InterfaceTypeDefinition')
      ) {
        // It's a union or interface type, handle each possible type
        const possibleTypes = gqlType.getTypes();

        fieldStr += ` ${fieldName} {\n`;
        possibleTypes.forEach((possibleType: any) => {
          fieldStr += `    ... on ${possibleType.name} {\n${getFields(
            possibleType.name,
            schema
          )}    }\n`;
        });
        fieldStr += ` } \n`;
      } else {
        // Scalar type
        fieldStr += `    ${fieldName}\n`;
      }
    }
    return fieldStr;
  }

  const schemaPath = 'codegen/schema.graphql';
  await generateSchemaFile({
    resolvers,
    authChecker,
    emitSchemaFile: {
      path: schemaPath,
      sortedSchema: false, // By default the printed schema is sorted alphabetically
    },
  });

  // Read the schema.graphql file
  const schemaContent = readFileSync(schemaPath, {
    encoding: 'utf-8',
  });
  const schema = buildSchema(schemaContent);
  // Build the GraphQL schema
  // @ts-ignore
  const ast = parse(schemaContent);

  // Find the Mutation type and its fields
  const mutationTypeName = 'Mutation';
  const mutationType = ast.definitions.find(
    // @ts-ignore
    (def) => def.name.value === mutationTypeName
  );

  let operations = '';
  // @ts-ignore
  mutationType.fields.forEach((field) => {
    const type = field.type.type;
    let typeName;

    if (type.kind === 'UnionTypeDefinition') {
      typeName = type.types.map((t: any) => t.name.value).join(' | ');
    } else {
      typeName = type.name.value; // Get the type of the mutation return object
    }

    const fields = getFields(typeName, schema); // Get all scalar fields of the return type
    operations += `mutation ${field.name.value}($input:${field.arguments[0].type.type.name.value}!) {\n  ${field.name.value}(input:$input) {\n${fields}  }\n}\n\n`;
  });

  const operationsPath = 'codegen/operations.graphql';
  // Write the operations to operations.graphql
  writeFileSync(operationsPath, operations);
  // Run the codegen command in the command prompt
  exec('graphql-codegen', (error, stdout, stderr) => {
    if (error) {
      console.log('error ===>', error);
      return;
    }
    if (stderr) {
      return;
    }
    removeTypenameFields(); // ignore if not needed
  });
})();

function removeTypenameFields() {
  const filePath = 'codegen/typesFromGraphQL.tsx';

  // Read the TypeScript file
  const fileContent = readFileSync(filePath, 'utf8');

  // Use a regular expression to remove all occurrences of __typename fields
  // @ts-ignore
  const cleanedContent = fileContent.replace(/^\s*__typename\?.*\n?/gm, '');

  // Write the cleaned content back to the file
  writeFileSync(filePath, cleanedContent, 'utf8');
}

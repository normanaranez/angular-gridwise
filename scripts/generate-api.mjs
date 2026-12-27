/**
 * Extracts the public interfaces (members, types, optionality and JSDoc) from the library's source, so the docs'
 * props tables can't drift from the code (React's `apps/docs/scripts/generate-api.ts`). Adds two Angular entries read
 * from `DataGrid.ts`: `DataGridInputs` (every `input()`, under its public name) and `DataGridOutputs` (every
 * `output()`), each described by its own JSDoc or else by the `DataGridProps` member it stands for (`sortChange` ←
 * `onSortChange`). `node scripts/generate-api.mjs` writes `projects/docs/src/generated/api.json`.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const libSrc = resolve(root, 'projects/datagrid/src/lib');
// Shared logic lives in @gridwise/core; its published declarations keep the JSDoc.
const coreTypes = resolve(root, 'projects/datagrid/node_modules/@gridwise/core/dist/types');
const TYPE_FILES = [
  resolve(libSrc, 'types.ts'),
  resolve(coreTypes, 'theme/tokens.d.ts'),
  resolve(libSrc, 'core/useDataGrid.ts'),
  resolve(coreTypes, 'features/i18n/locales/en.d.ts'),
  resolve(coreTypes, 'features/filter/filterFns.d.ts'),
];
export const API_JSON = resolve(root, 'projects/docs/src/generated/api.json');

const print = (node, sf) => node.getText(sf).replace(/\s+/g, ' ');

export function generateApi() {
  const files = [...TYPE_FILES, resolve(libSrc, 'DataGrid.ts')];
  const program = ts.createProgram(files, {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    strict: true,
    skipLibCheck: true,
    noResolve: true,
  });
  const checker = program.getTypeChecker();
  const docOf = (nameNode) => {
    const sym = checker.getSymbolAtLocation(nameNode);
    if (!sym) return { description: '' };
    const description = ts.displayPartsToString(sym.getDocumentationComment(checker));
    const def = sym.getJsDocTags(checker).find((t) => t.name === 'default');
    return { description, ...(def?.text ? { defaultValue: ts.displayPartsToString(def.text) } : {}) };
  };

  const out = {};
  for (const file of files.slice(0, TYPE_FILES.length)) {
    const sf = program.getSourceFile(file);
    if (!sf) throw new Error(`missing ${file}`);
    ts.forEachChild(sf, (node) => {
      if (!ts.isInterfaceDeclaration(node) || !node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) return;
      // An interface also lists what it inherits (a number filter is a number condition with a kind).
      const members = (node.heritageClauses ?? []).flatMap((c) => c.types.flatMap((t) => out[t.expression.getText(sf)]?.members ?? []));
      for (const m of node.members) {
        if (!ts.isPropertySignature(m) && !ts.isMethodSignature(m)) continue;
        const name = m.name.getText(sf).replace(/^'|'$/g, '');
        const type = ts.isPropertySignature(m)
          ? m.type
            ? print(m.type, sf)
            : 'unknown'
          : `(${m.parameters.map((p) => print(p, sf)).join(', ')}) => ${m.type ? print(m.type, sf) : 'void'}`;
        const { description, defaultValue } = docOf(m.name);
        members.push({ name, type, optional: !!m.questionToken, description, ...(defaultValue ? { defaultValue } : {}) });
      }
      out[node.name.text] = { description: docOf(node.name).description, members };
    });
  }

  const props = new Map((out.DataGridProps?.members ?? []).map((m) => [m.name, m]));
  const inputs = [];
  const outputs = [];
  const sf = program.getSourceFile(resolve(libSrc, 'DataGrid.ts'));
  const cls = sf.statements.find((s) => ts.isClassDeclaration(s) && s.name?.text === 'DataGrid');
  for (const member of cls.members) {
    if (!ts.isPropertyDeclaration(member) || !member.initializer || !ts.isCallExpression(member.initializer)) continue;
    const call = member.initializer;
    const callee = print(call.expression, sf);
    if (!['input', 'input.required', 'output', 'model'].includes(callee)) continue;
    const field = member.name.getText(sf);
    const aliasProp = call.arguments
      .filter(ts.isObjectLiteralExpression)
      .flatMap((o) => o.properties)
      .find((p) => ts.isPropertyAssignment(p) && p.name.getText(sf) === 'alias');
    const name = aliasProp ? aliasProp.initializer.text : field;
    const own = docOf(member.name);
    const typeArg = call.typeArguments?.[0] ? print(call.typeArguments[0], sf) : 'unknown';
    if (callee === 'output') {
      const source = props.get(`on${field[0].toUpperCase()}${field.slice(1)}`);
      outputs.push({ name, type: typeArg, optional: true, description: own.description || source?.description || '' });
    } else {
      // `input<DataGridProps<TData>['x']>()` reads best as the prop's own type.
      const ref = /^DataGridProps<TData>\['([^']+)'\]$/.exec(typeArg);
      const source = props.get(ref?.[1] ?? name);
      inputs.push({
        name,
        type: ref && source ? source.type : typeArg,
        optional: callee !== 'input.required',
        description: own.description || source?.description || '',
        ...((own.defaultValue ?? source?.defaultValue) ? { defaultValue: own.defaultValue ?? source?.defaultValue } : {}),
      });
    }
  }
  out.DataGridInputs = { description: 'Inputs of `<gw-data-grid>`.', members: inputs };
  out.DataGridOutputs = { description: 'Outputs of `<gw-data-grid>`.', members: outputs };
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const api = generateApi();
  mkdirSync(dirname(API_JSON), { recursive: true });
  writeFileSync(API_JSON, `${JSON.stringify(api, null, 2)}\n`);
  console.log(`Wrote ${Object.keys(api).length} entries to projects/docs/src/generated/api.json`);
}

// Prints the compiled body of a small module, to see the rewrites the compiler made.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const upstream = resolve(process.argv[2] ?? 'upstream');
const imp = (p) => import(pathToFileURL(resolve(upstream, p)).href);
await imp('src/modules.js');
const { parseModule, parseQuery } = await imp('src/parser/parser.js');
const { compileProgram } = await imp('src/core/compile.js');

const src = 'package test\n\np := foo if {\n\tsome foo\n\tfoo == input.foos[foo]\n}\n';
const program = compileProgram([parseModule(src, 0)], parseQuery('data.test.p = x'));
const body = program.modules[0].rules[0].body;
const brief = (literal) => {
  const term = literal.term;
  const kind = term?.kind;
  const target = term?.target?.name ?? null;
  const infix = term?.infix ?? null;
  const args = Array.isArray(term?.args) ? term.args.map((a) => (a.kind === 'Var' ? `Var(${a.name})` : a.kind)) : null;
  return `${literal.kind}: term=${kind} target=${target} infix=${infix} args=${JSON.stringify(args)}`;
};
const lines = ['body length ' + body.length, ...body.map(brief)];
throw new Error(lines.join('\n'));

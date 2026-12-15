// Prints the compiled body of a small module, to see the rewrites the compiler made.
import { readFileSync } from 'node:fs';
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
console.log(JSON.stringify(body, (k, v) => (k === 'target' && v && v.kind === 'builtin' ? v : v), 1));
console.log('leaf file:', readFileSync(resolve(upstream, 'src/lang/some.js'), 'utf8').length, 'bytes');

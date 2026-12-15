// L022-some: `some x, y`: declared locals and their scope (DESIGN.md "Leaves").
//
// OPA reads `some` in a body or a query: each name a variable, the locals stage renames it apart from
// every other name (`src/lang/assign/locals.js`, landed with L012-assign) and the body holds whatever
// the rest of it holds, so the literal itself binds nothing. `some x in xs` is L024-some-in's, and until
// that leaf lands a `some` followed by `in` stays a parse error here.
//
// OPA's module compiler also rewrites every `==` of a module to `=` after safety checked it
// (`rewriteEquals` in `ast/compile.go`), so `some x; x == input.xs[x]` unifies x with each element and
// the equality then holds where both sides agree. A query keeps `==` as a comparison, as OPA's query
// compiler does.

import { afterStages } from '../core/compile.js';
import { walk } from '../core/ast-walk.js';
import { defineNode, defineSyntax } from '../core/registry.js';
import { INFIX } from '../core/syntax.js';

// A declared variable is a plain operand: no operator binds inside it, so none is read as one.
const OPERAND = Math.max(...Object.values(INFIX).map((operator) => operator.power)) + 1;

function parseSome(p, token) {
  if (p.peek() === token) p.next();
  const vars = [];
  for (;;) {
    const term = p.parseTerm(OPERAND);
    if (term.kind !== 'Var') p.fail('expected variable');
    vars.push(term);
    if (!p.accept(',')) break;
  }
  // `some x, y in xs` hands over to L024-some-in's entry; until it lands, the `in` stays behind for
  // the parser core, which refuses it as a stray token.
  if (p.at('in')) p.fail('unexpected keyword in');
  return { kind: 'Some', text: p.text(token), vars, negated: false, with: [] };
}

function* evalSome(node, env) {
  yield [true, env];
}

defineSyntax('literal', 'some', parseSome);
defineNode('Some', evalSome);

// OPA's rewriteEquals: every `==` (the builtin `equal`) a module holds becomes a unification (`eq`).
const isEquality = (node) => node.kind === 'Call' && node.infix === '=='
  && node.args.length === 2 && node.target?.kind === 'builtin' && node.target.name === 'equal';

function rewriteEquals(program) {
  walk(program.modules, (node) => {
    if (isEquality(node)) {
      node.infix = '=';
      node.fn = { kind: 'Ref', text: 'eq', head: { kind: 'Var', name: 'eq', text: 'eq' }, path: [] };
      node.target = { kind: 'builtin', name: 'eq' };
    }
    return true;
  });
}

afterStages(rewriteEquals);

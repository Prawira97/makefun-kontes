// L022-some: `some x, y`: declared locals and their scope (DESIGN.md "Leaves").
//
// OPA reads `some` in a body or a query: each name a variable, the locals stage renames it apart from
// every other name (`src/lang/assign/locals.js`, landed with L012-assign) and the body holds whatever
// the rest of it holds, so the literal itself binds nothing. `some x in xs` is L024-some-in's, and until
// that leaf lands a `some` followed by `in` stays a parse error here.

import { defineNode, defineSyntax } from '../core/registry.js';

function parseSome(p, token) {
  p.next();
  const vars = [];
  for (;;) {
    const term = p.parseTerm();
    if (term.kind !== 'Var') p.fail('expected variable');
    vars.push(term);
    if (!p.accept(',')) break;
  }
  return { kind: 'Some', text: p.text(token), vars, negated: false, with: [] };
}

function* evalSome(node, env) {
  yield [true, env];
}

defineSyntax('literal', 'some', parseSome);
defineNode('Some', evalSome);

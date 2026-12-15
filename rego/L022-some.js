// L022-some: `some x, y`: declared locals and their scope (DESIGN.md "Leaves").
//
// OPA reads `some` in a body or a query: each name a variable, the locals stage renames it apart from
// every other name (`src/lang/assign/locals.js`, landed with L012-assign) and the body holds whatever
// the rest of it holds, so the literal itself binds nothing. `some x in xs` is L024-some-in's, and until
// that leaf lands a `some` followed by `in` stays a parse error here.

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
  return { kind: 'Some', text: p.text(token), vars, negated: false, with: [] };
}

function* evalSome(node, env) {
  yield [true, env];
}

defineSyntax('literal', 'some', parseSome);
defineNode('Some', evalSome);

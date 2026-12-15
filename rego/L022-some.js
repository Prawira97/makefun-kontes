// L022-some: `some x, y`: declared locals and their scope (DESIGN.md "Leaves").
//
// OPA reads `some` in a body or a query: each name a variable, the locals stage renames it apart from every
// other name (`src/lang/assign/locals.js`, landed with L012-assign) and the body holds whatever the rest of it
// holds, so the literal binds nothing by itself. `some x in xs` hands over to L024-some-in's entry
// (`src/lang/some-in.js`, landed) when `in` follows the variables.
//
// OPA's `rewriteDynamics` hoists a ref inside a call into a local unification ahead of the literal, so
// `some foo; foo == input.foos[foo]` evaluates `input.foos[foo]` first, which binds `foo` to each key, and
// the comparison then holds where both sides agree. A query keeps `==` a comparison, as OPA's query compiler
// does.

import { afterStages } from '../core/compile.js';
import { walk } from '../core/ast-walk.js';
import { defineNode, defineSyntax, syntaxOf } from '../core/registry.js';
import { TERM_POWER, UNIFY } from '../core/syntax.js';

function parseSome(p, token) {
  if (p.peek() === token) p.next();
  const vars = [];
  for (;;) {
    const term = p.parseTerm(TERM_POWER);
    if (term.kind !== 'Var') p.fail('expected variable');
    vars.push(term);
    if (!p.accept(',')) break;
  }
  if (p.at('in')) {
    const parse = syntaxOf('literal', 'some in');
    if (parse === undefined) p.fail('unexpected keyword in');
    return parse(p, token, vars);
  }
  return { kind: 'Some', text: p.text(token), vars, negated: false, with: [] };
}

function* evalSome(node, env) {
  yield [true, env];
}

defineSyntax('literal', 'some', parseSome);
defineNode('Some', evalSome);

const isEqualCall = (term) => term?.kind === 'Call' && term.target?.kind === 'builtin'
  && term.target.name === 'equal' && term.args.length === 2;

function holdsVar(term) {
  let found = false;
  walk([term], (node) => {
    if (node.kind === 'Var') {
      found = true;
      return false;
    }
    return true;
  });
  return found;
}

// A ref or a comprehension is evaluated before the call around it, as OPA's rewriteDynamics hoists it; a
// variable or a scalar is left where it stands.
const isDynamic = (term) => term.kind === 'Ref' || term.kind === 'ArrayCompr' || term.kind === 'SetCompr'
  || term.kind === 'ObjectCompr' || term.kind === 'Template';

function unifyLiteral(name, term) {
  return {
    kind: 'Expr',
    text: '',
    negated: false,
    with: [],
    term: {
      kind: 'Call',
      text: '',
      fn: { kind: 'Ref', text: UNIFY, head: { kind: 'Var', name: UNIFY, text: UNIFY }, path: [] },
      args: [{ kind: 'Var', name, text: name }, term],
      target: { kind: 'builtin', name: UNIFY },
      infix: '=',
    },
  };
}

function hoistBody(body, fresh) {
  for (let i = 0; i < body.length; i += 1) {
    const literal = body[i];
    if (literal.kind === 'Expr' && literal.negated !== true && isEqualCall(literal.term)) {
      const added = [];
      literal.term.args = literal.term.args.map((arg) => {
        if (!isDynamic(arg) || !holdsVar(arg)) return arg;
        const name = fresh();
        // OPA's rewriteDynamicsOne copies the expression's `with` modifiers onto the hoisted equality, so
        // `x == input.xs[i] with input as …` evaluates the ref under the replaced document too.
        added.push({ ...unifyLiteral(name, arg), with: literal.with });
        return { kind: 'Var', name, text: name };
      });
      if (added.length > 0) {
        body.splice(i, 0, ...added);
        i += added.length;
      }
    } else if (literal.kind === 'And' || literal.kind === 'Or') {
      hoistBody(literal.left, fresh);
      hoistBody(literal.right, fresh);
    } else if (literal.kind === 'Every') {
      hoistBody(literal.body, fresh);
    }
  }
}

function rewriteDynamics(program) {
  const used = new Set();
  walk([...program.modules, ...program.query], (node) => {
    if (node.kind === 'Var') used.add(node.name);
    return true;
  });
  let next = 0;
  const fresh = () => {
    let name;
    do {
      name = `__localh${next}__`;
      next += 1;
    } while (used.has(name));
    used.add(name);
    return name;
  };
  for (const module of program.modules) {
    for (const rule of module.rules) {
      for (let link = rule; link !== null && link !== undefined; link = link.else) hoistBody(link.body, fresh);
    }
  }
  hoistBody(program.query, fresh);
}

afterStages(rewriteDynamics);

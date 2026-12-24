import {filenameOf, isTestFile, walk} from './_shared.mjs';

// A `Q.take(1)` observe unwraps the single record before returning it, the
// mattermost-mobile way (root app's observe-single-unwraps):
//
//     query(Q.where('id', id), Q.take(1)).observe().pipe(
//         switchMap((result) => (result.length ? result[0].observe() : of$(undefined))),
//     );
//
// Returning `.observe()` directly makes a singular `observe*` export an
// `Observable<Model[]>` — callers expecting the record get an array.
const OBSERVE_PROPS = new Set(['observe', 'observeWithColumns']);

const memberProp = (node) =>
    node?.type === 'CallExpression' &&
    node.callee?.type === 'MemberExpression' &&
    !node.callee.computed &&
    node.callee.property?.type === 'Identifier'
        ? node.callee.property.name
        : null;

function hasTake1(node) {
    let found = false;
    walk(node, (child) => {
        if (found) return;
        if (
            memberProp(child) === 'take' &&
            child.callee.object?.type === 'Identifier' &&
            child.callee.object.name === 'Q' &&
            child.arguments[0]?.type === 'Literal' &&
            child.arguments[0].value === 1
        ) {
            found = true;
        }
    });
    return found;
}

function isRowObserveCall(node) {
    if (!OBSERVE_PROPS.has(memberProp(node))) return false;
    const object = node.callee.object;
    return (
        object?.type === 'MemberExpression' &&
        object.computed &&
        object.property?.type === 'Literal' &&
        object.property.value === 0
    );
}

function hasSingleUnwrap(node) {
    let found = false;
    walk(node, (child) => {
        const isSwitchMap =
            child?.type === 'CallExpression' &&
            ((child.callee.type === 'Identifier' && child.callee.name === 'switchMap') ||
                memberProp(child) === 'switchMap');
        if (found || !isSwitchMap) return;
        walk(child.arguments[0], (inner) => {
            if (found || inner.type !== 'ConditionalExpression') return;
            walk(inner.consequent, (branch) => {
                if (isRowObserveCall(branch)) found = true;
            });
            walk(inner.alternate, (branch) => {
                if (isRowObserveCall(branch)) found = true;
            });
        });
    });
    return found;
}

function returnExpressions(fnNode) {
    const exprs = [];
    if (!fnNode.body) return exprs;
    if (fnNode.body.type !== 'BlockStatement') return [fnNode.body];
    walk(fnNode.body, (node) => {
        if (node.type === 'ReturnStatement' && node.argument) {
            exprs.push(node.argument);
        }
    });
    return exprs;
}

function observeFunctions(ast) {
    const fns = [];
    const consider = (name, node) => {
        if (name?.startsWith('observe') && node) fns.push({name, node});
    };
    for (const stmt of ast.body) {
        if (stmt.type === 'FunctionDeclaration') consider(stmt.id?.name, stmt);
        if (stmt.type === 'VariableDeclaration') {
            for (const decl of stmt.declarations) {
                if (decl.id?.type === 'Identifier') consider(decl.id.name, decl.init);
            }
        }
        if (stmt.type === 'ExportNamedDeclaration' && stmt.declaration) {
            if (stmt.declaration.type === 'FunctionDeclaration') {
                consider(stmt.declaration.id?.name, stmt.declaration);
            }
            if (stmt.declaration.type === 'VariableDeclaration') {
                for (const decl of stmt.declaration.declarations) {
                    if (decl.id?.type === 'Identifier') consider(decl.id.name, decl.init);
                }
            }
        }
    }
    return fns;
}

export default {
    meta: {
        type: 'problem',
        docs: {
            description:
                'a Q.take(1) observe in queries/ unwraps the single record via switchMap(result.length ? result[0].observe() : of$(undefined)) — never returns the query array from a singular observe*',
        },
        schema: [],
        messages: {
            unwrap: '`{{name}}` observes a `Q.take(1)` query but returns the array. Unwrap the single record — `switchMap((result) => (result.length ? result[0].observe() : of$(undefined)))` — so a singular observe* yields the model (or undefined), not Model[].',
        },
    },

    create(context) {
        const relative = filenameOf(context);
        if (!relative.startsWith('queries/') || isTestFile(relative)) return {};

        return {
            Program(node) {
                for (const {name, node: fnNode} of observeFunctions(node)) {
                    for (const expr of returnExpressions(fnNode)) {
                        let observesSingle = false;
                        walk(expr, (child) => {
                            if (OBSERVE_PROPS.has(memberProp(child)) && hasTake1(child.callee.object)) {
                                observesSingle = true;
                            }
                        });
                        if (observesSingle && !hasSingleUnwrap(expr)) {
                            context.report({
                                node: expr,
                                messageId: 'unwrap',
                                data: {name},
                            });
                        }
                    }
                }
            },
        };
    },
};

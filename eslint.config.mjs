import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

function memberCall(node, method) {
  if (node?.type !== "CallExpression" || node.arguments.length !== 1) return;
  const { callee } = node;
  if (callee.type === "MemberExpression" && !callee.computed && callee.property.name === method) {
    return callee.object;
  }
}

const noDuplicateCx = {
  meta: {
    messages: {
      duplicate: "Import cx from '@/lib/cx' (src/lib/cx.ts) instead of redefining it.",
    },
  },
  create(context) {
    return {
      "FunctionDeclaration, FunctionExpression, ArrowFunctionExpression"(node) {
        const [rest] = node.params;
        if (node.params.length !== 1 || rest.type !== "RestElement") return;

        let expression = node.body;
        if (expression.type === "BlockStatement") {
          const [statement] = expression.body;
          if (expression.body.length !== 1 || statement.type !== "ReturnStatement") return;
          expression = statement.argument;
        }

        const filter = memberCall(expression, "join");
        if (!filter || expression.arguments[0].value !== " ") return;
        const receiver = memberCall(filter, "filter");
        if (receiver?.type !== "Identifier" || receiver.name !== rest.argument.name) return;

        const predicate = filter.arguments[0];
        if (predicate.type === "Identifier" && predicate.name === "Boolean") {
          context.report({ node, messageId: "duplicate" });
        }
      },
    };
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // This standalone renderer owns the entire HTML document, including its <head>.
    files: ["scripts/render-static-home.tsx"],
    rules: { "@next/next/no-head-element": "off" },
  },
  {
    // One class-join helper: src/lib/cx.ts. Copies drifted before (#73, #76).
    ignores: ["src/lib/cx.ts"],
    plugins: { local: { rules: { "no-duplicate-cx": noDuplicateCx } } },
    rules: { "local/no-duplicate-cx": "error" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;

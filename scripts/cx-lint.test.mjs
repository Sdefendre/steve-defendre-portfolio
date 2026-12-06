// @vitest-environment node
import { ESLint } from "eslint";
import { beforeAll, expect, it } from "vitest";

const eslint = new ESLint();
const component = { filePath: "src/components/CxLintFixture.tsx" };
const diagnostic = "Import cx from '@/lib/cx' (src/lib/cx.ts) instead of redefining it.";

beforeAll(async () => {
  await eslint.calculateConfigForFile(component.filePath);
}, 30_000);

it.each([
  'export function joinClasses(...classes: string[]) { return classes.filter(Boolean).join(" "); }',
  'export const joinClasses = (...tokens: string[]) => tokens.filter(Boolean).join(" ");',
])("rejects a copy of the class helper: %s", async (source) => {
  const [result] = await eslint.lintText(source, component);

  expect(result.messages).toEqual([
    expect.objectContaining({ message: diagnostic, severity: 2 }),
  ]);
});

it("allows a numeric cx coordinate", async () => {
  const [result] = await eslint.lintText("export const cx = 12;", component);

  expect(result.messages).toEqual([]);
});

it("allows the shared implementation", async () => {
  const [result] = await eslint.lintFiles(["src/lib/cx.ts"]);

  expect(result.messages).toEqual([]);
});

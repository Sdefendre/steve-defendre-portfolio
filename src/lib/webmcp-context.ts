export function getDocumentModelContext(): ModelContext | null {
  const fromDocument = typeof document === "undefined" ? undefined : document.modelContext;
  const fromNavigator = typeof navigator === "undefined" ? undefined : navigator.modelContext;
  const modelContext = fromDocument ?? fromNavigator;

  if (!modelContext || typeof modelContext.registerTool !== "function") {
    return null;
  }

  return modelContext;
}

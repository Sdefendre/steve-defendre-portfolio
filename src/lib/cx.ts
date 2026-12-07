/** Join truthy class names with a space. The one shared copy: import it, don't redefine it. */
export function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

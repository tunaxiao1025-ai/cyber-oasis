type RuntimeMUDContext = NonNullable<Window["__CYBER_OASIS_MUD__"]>;

export function registerMUDContext(context: RuntimeMUDContext) {
  window.__CYBER_OASIS_MUD__ = context;
  window.dispatchEvent(new CustomEvent("cyber:oasis:mud-ready"));
}

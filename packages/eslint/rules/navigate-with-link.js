/**
 * justified/navigate-with-link, for ACT-009a (a guideline): a control not
 * shown as a link that only takes people to another address is a link in
 * code, not a button that changes the address by script.
 *
 * Flags:
 *   - A `Button` without `asChild` and not `variant="link"`, or a native
 *     `button`, whose `onClick` does nothing but `router.push` or
 *     `replace`, `navigate()` from `useNavigate`, `window.open` or setting
 *     `window.location`. Page buttons that call `router.push("?page=3")`
 *     are caught here too.
 *   - A `DropdownMenuItem` or `SidebarMenuButton` without `asChild` whose
 *     `onSelect` or `onClick` does nothing but go to another address.
 *   - `Tabs` whose `onValueChange` does nothing but go to another path:
 *     tabs that are routes.
 *   - A `Button` with `render={<a href>}` or `render={<Link>}`, or a
 *     `render` function that returns one: shadcn's Button on Base UI. Base
 *     UI's Button is for buttons. With `nativeButton={false}` it gives the
 *     link `role="button"`, so it is announced as a button, and without it
 *     Base UI warns that it expected a `<button>`. A link with button looks
 *     gets the classes from `buttonVariants()` instead. Radix's `asChild`
 *     keeps the link a link and is left alone.
 *
 * Left alone:
 *   - `Button variant="link"` and an underlined `button`: being shown as a
 *     link makes them ACT-009's requirement, which
 *     justified/clickable-has-role reports.
 *   - Act, then move: a handler that does anything besides navigating,
 *     such as saving first; an address or label about signing out or
 *     searching; an address built from React state, an input's value or
 *     react-hook-form's values; a `type="submit"` button, and any button
 *     inside a form.
 *   - `router.back()`, `navigate(-1)`, `router.refresh()`, and `Tabs` that only change a
 *     search param or hash of the same page.
 *   - Handlers from props or other files, and routers the rule cannot
 *     trace. `CommandItem`, whose items cannot hold a link.
 *   - `render` with an `<a>` that has no `href` (ACT-009 and
 *     eslint-plugin-jsx-a11y cover that), `render` on other components,
 *     such as a menu item, whose role Base UI sets for links, and a spread
 *     after `render`, which may replace it.
 */
import { defineRule } from "../lib/define-rule.js";
import { visibleText } from "../lib/button-label-helpers.js";
import { readClassList } from "../lib/class-token-helpers.js";
import { attributeValue, elementName, findAncestorElement, getAttribute, hasSpread, unwrap } from "../lib/jsx.js";
import { ACT_THEN_MOVE, handlerReader, isOn } from "../lib/link-role-helpers.js";

const MENU_ITEMS = new Set(["DropdownMenuItem", "SidebarMenuButton"]);
const FUNCTIONS = new Set(["ArrowFunctionExpression", "FunctionExpression"]);

/**
 * The link a `render` prop gives, if it certainly is one: `<a href>` or
 * `<Link>`, written out or returned by a function.
 * @param {any} attribute
 */
function renderedLink(attribute) {
  if (attribute?.value?.type !== "JSXExpressionContainer") return undefined;
  let node = unwrap(attribute.value.expression);
  if (FUNCTIONS.has(node?.type)) {
    node = node.body?.type === "BlockStatement" ? undefined : unwrap(node.body);
  }
  if (node?.type !== "JSXElement") return undefined;
  const name = elementName(node.openingElement);
  if (name === "Link") return name;
  if (name === "a" && getAttribute(node.openingElement, "href")) return name;
  return undefined;
}

export default defineRule({
  id: "ACT-009a",
  level: "guideline",
  verdict: "Insufficient evidence (1 of 3 judges spoke)",
  description:
    "A Button, button, DropdownMenuItem or SidebarMenuButton whose click only goes to another address by script, Tabs whose change only goes to another path, and a Base UI Button that renders a link.",
  messages: {
    button:
      'this button only goes to another address by script. It is announced as a button, and people cannot open it in a new tab, copy its address or find it in the list of links. Make it a link that keeps the button look: `<Button asChild><Link href="...">...</Link></Button>`.',
    menuItem:
      'this {{what}} only goes to another page by script, so it cannot be opened in a new tab or copied. Wrap a real link with asChild: `<{{what}} asChild><Link href="...">...</Link></{{what}}>`.',
    renderLink:
      'this Button renders a link through `render`. Base UI\'s Button is for buttons: it gives the link role="button", so a screen reader announces a button, or it warns that it expected a `<button>`. Keep the link a link and give it the button look: `<{{link}} href="..." className={buttonVariants()}>...</{{link}}>`.',
    tabs: 'these tabs go to another path when they change, so each tab is a page of its own but is not a link. Build route tabs as links, such as a `nav` of `Link`s marked with `aria-current="page"`. Tabs that only mirror the open tab in a search param of the same page are fine.',
  },
  create(context) {
    const reader = handlerReader(context);
    const text = (/** @type {any} */ node) => context.sourceCode.getText(node);

    /**
     * Whether a handler only goes somewhere, and not to sign out or with
     * what the person typed.
     * @param {any} attribute
     */
    const onlyGoes = (attribute) => {
      if (attribute?.value?.type !== "JSXExpressionContainer") return undefined;
      const targets = reader.onlyNavigates(attribute.value.expression);
      if (!targets) return undefined;
      if (targets.some((t) => !t || ACT_THEN_MOVE.test(text(t)) || reader.readsInput(t))) return undefined;
      return targets;
    };

    /** Whether the element's label is about signing out or searching. @param {any} element */
    const actLabel = (element) => {
      const label = visibleText(element, { ignoreSelfClosing: true });
      const named = attributeValue(getAttribute(element.openingElement, "aria-label"));
      return (
        (label !== undefined && ACT_THEN_MOVE.test(label)) || (typeof named === "string" && ACT_THEN_MOVE.test(named))
      );
    };

    return {
      JSXElement(element) {
        const opening = element.openingElement;
        const name = elementName(opening) ?? "";

        if (name === "Button") {
          const render = getAttribute(opening, "render");
          const link = renderedLink(render);
          const at = opening.attributes.indexOf(render);
          const replaced = opening.attributes.slice(at + 1).some((/** @type {any} */ a) => a.type === "JSXSpreadAttribute");
          if (link && !replaced) {
            context.report({ node: render, messageId: "renderLink", data: { link } });
            return;
          }
        }

        if (hasSpread(opening) || isOn(opening, "asChild")) return;

        if (name === "Tabs") {
          const change = getAttribute(opening, "onValueChange");
          const targets = onlyGoes(change);
          if (targets && targets.every((t) => !reader.sameView(t))) context.report({ node: change, messageId: "tabs" });
          return;
        }

        if (MENU_ITEMS.has(name)) {
          for (const handler of ["onSelect", "onClick"]) {
            const attribute = getAttribute(opening, handler);
            if (attribute && onlyGoes(attribute) && !actLabel(element)) {
              context.report({ node: attribute, messageId: "menuItem", data: { what: name } });
              return;
            }
          }
          return;
        }

        if (name !== "Button" && name !== "button") return;
        if (name === "Button" && attributeValue(getAttribute(opening, "variant")) === "link") return;
        if (getAttribute(opening, "role")) return;
        const type = attributeValue(getAttribute(opening, "type"));
        if (type === "submit") return;
        if (findAncestorElement(opening, (n) => n === "form" || n === "Form")) return;
        const onClick = getAttribute(opening, "onClick");
        if (!onlyGoes(onClick) || actLabel(element)) return;
        // An underlined native button is shown as a link: that is ACT-009.
        if (name === "button" && readClassList(context, opening)?.certain.includes("underline")) return;
        context.report({ node: onClick, messageId: "button" });
      },
    };
  },
});

/**
 * field.test.ts: Field keeps the label, the hint and the error tied to the
 * control when the control brings its own id or its own description.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { Field } from "../../adapters/shadcn/src/components/field.tsx";
import { Input } from "../../adapters/shadcn/src/components/input.tsx";

const attr = (html: string, tag: string, name: string) =>
  html.match(new RegExp(`<${tag}\\b[^>]*?\\s${name}="([^"]*)"`))?.[1];

const render = (field: Record<string, unknown>, input: Record<string, unknown>) =>
  renderToStaticMarkup(
    createElement(Field, { label: "Email address", ...field } as Parameters<typeof Field>[0], createElement(Input, input)),
  );

test("the label points at the control when the control has its own id", () => {
  const html = render({ hint: "We only use it to send the receipt.", error: "Enter an email address." }, { id: "email" });
  assert.equal(attr(html, "input", "id"), "email");
  assert.equal(attr(html, "label", "for"), "email");
  assert.equal(attr(html, "input", "aria-describedby"), "email-error email-hint");
  assert.ok(html.includes('id="email-error"') && html.includes('id="email-hint"'));
});

test("the control's own id wins over the field's", () => {
  const html = render({ id: "contact" }, { id: "email" });
  assert.equal(attr(html, "input", "id"), "email");
  assert.equal(attr(html, "label", "for"), "email");
});

test("the field's id is used when the control has none, and a generated one otherwise", () => {
  const named = render({ id: "contact" }, {});
  assert.equal(attr(named, "input", "id"), "contact");
  assert.equal(attr(named, "label", "for"), "contact");
  const auto = render({}, {});
  assert.ok(attr(auto, "input", "id"));
  assert.equal(attr(auto, "label", "for"), attr(auto, "input", "id"));
});

test("the control's own description is kept and the error and hint are added", () => {
  const html = render({ id: "email", hint: "Hint.", error: "Error." }, { "aria-describedby": "terms" });
  assert.equal(attr(html, "input", "aria-describedby"), "terms email-error email-hint");
  assert.equal(attr(render({ id: "email" }, {}), "input", "aria-describedby"), undefined);
});

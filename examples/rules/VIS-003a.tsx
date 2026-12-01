import { useState } from "react";
import { Drawn, GrayscalePair, LinkReadout, PlanPicker, Scope, StatusTable } from "./colour-demo";
import type { RuleExample, RuleExamples } from "./frame";
import { Field } from "@blackwoodblake/justified-shadcn/field";
import { Input } from "@blackwoodblake/justified-shadcn/input";

/*
 * VIS-003a: never let colour be the only sign of what something means.
 *
 * Two scenes from the rule's own text: a build server's Builds table, and
 * three plan cards. Each Do gives a second cue (a word and an icon, a check
 * and the word Selected); each Don't gives only colour. Under every scene the
 * same scene is drawn again in grayscale, so the missing cue can be seen
 * without special eyes. The Don't dots still carry their status for assistive
 * technology, so only this rule is broken.
 */

function PlansPair({ style }: { style: "mark" | "tint" }) {
  const [chosen, setChosen] = useState("Team");
  return <GrayscalePair render={(grey) => <PlanPicker style={style} inertCopy={grey} chosen={chosen} onChoose={setChosen} />} />;
}

/*
 * VIS-003a, links in running text: a link stands out at rest.
 *
 * A lesson page of a course platform and the help line under a field. The
 * Dos are real links with an underline. The Don'ts are drawings of a link,
 * not links: a real link in a sentence with only a colour would fail axe's
 * link-in-text-block check, as it fails the criterion. The readout measures
 * the colour gap to the words around it and whether an underline is there at
 * rest, from what is painted.
 */

const stop = (e: { preventDefault: () => void }) => e.preventDefault();

function Lesson({ cls }: { cls: string }) {
  return (
    <p className="m-0 text-base">
      Before the next lesson, read the chapter once.{" "}
      <a data-measure="link" href="#worksheet" onClick={stop} className={cls}>
        Download the worksheet for this lesson
      </a>{" "}
      and bring your answers on Thursday.
    </p>
  );
}

export const VIS003a: RuleExamples = {
  id: "VIS-003a",
  examples: [
    {
      kind: "do",
      title: "Every status has a word",
      caption: (
        <>
          <em>Passed</em>, <em>Failed</em> and <em>Running</em> are written out, each with its own icon shape. Colour is
          an extra. The grayscale copy below reads as clearly as the coloured one.
        </>
      ),
      Demo: () => <GrayscalePair render={() => <StatusTable cue="words" />} />,
    },
    {
      kind: "dont",
      title: "A coloured dot for a status",
      notLinted:
        "Lint gap: whether colour is the only sign takes judgement. The lint rule for this text covers links in running text only.",
      caption: (
        <>
          Only a dot of <code>bg-success</code>, <code>bg-destructive</code> or <code>bg-info</code> says how each build
          went. In the grayscale copy the passed and the failed build look the same.
        </>
      ),
      Demo: () => <GrayscalePair render={() => <StatusTable cue="dots" />} />,
    },
    {
      kind: "do",
      title: "The chosen plan is marked, not only tinted",
      caption: (
        <>
          Choose a plan. The chosen card gets a check and the word <em>Selected</em> as well as its fill, so the
          grayscale copy still shows it. Use the arrow keys once a card has focus.
        </>
      ),
      Demo: () => <PlansPair style="mark" />,
    },
    {
      kind: "dont",
      title: "The chosen plan is only tinted",
      notLinted:
        "Lint gap: whether colour is the only sign takes judgement. The lint rule for this text covers links in running text only.",
      caption: (
        <>
          The chosen card changes only from <code>bg-card</code> to <code>bg-accent</code>, a step of about 1.2:1.
          Choose a plan: in the coloured scene it is hard to see (about 1.2:1 in the light theme and 1.3:1 in the dark one), in the grayscale copy it is gone.
        </>
      ),
      Demo: () => <PlansPair style="tint" />,
    },
    {
      kind: "do",
      title: "An underlined link in a paragraph",
      caption: (
        <>
          The link is <code>text-primary underline underline-offset-4</code>. It differs from the words around it by
          little in lightness, and it does not matter: the underline is there at rest. Tab to it to see focus.
        </>
      ),
      Demo: () => (
        <Scope className="w-full max-w-sm rounded-lg border border-border bg-background p-4">
          <h4 className="m-0 mb-2 text-sm font-semibold">Lesson 3: Reading a balance sheet</h4>
          <Lesson cls="text-primary underline underline-offset-4 hover:decoration-2" />
          <LinkReadout />
        </Scope>
      ),
    },
    {
      kind: "dont",
      title: "A link with only its colour",
      caption: (
        <>
          A drawing of the same paragraph with <code>text-primary</code> alone. Tailwind removes the underline from
          every link, so the link is the same shape as the words around it, and the colour gap is far under 3:1.
        </>
      ),
      notLinted:
        "A real link with only its colour fails axe's link-in-text-block check on this page, so the link is drawn as a span inside an inert picture.",
      Demo: () => (
        <Scope className="w-full max-w-sm rounded-lg border border-border bg-background p-4">
          <h4 className="m-0 mb-2 text-sm font-semibold">Lesson 3: Reading a balance sheet</h4>
          <Drawn>
            <p className="m-0 text-base">
              Before the next lesson, read the chapter once.{" "}
              <span data-measure="link" className="text-primary">
                Download the worksheet for this lesson
              </span>{" "}
              and bring your answers on Thursday.
            </p>
          </Drawn>
          <LinkReadout />
        </Scope>
      ),
    },
    {
      kind: "do",
      title: "An underlined link in help text",
      caption: (
        <>
          Under <em>Display name</em>, the last sentence of the help line is an underlined link. Help text is running
          text too.
        </>
      ),
      Demo: () => (
        <Scope className="w-full max-w-sm rounded-lg border border-border bg-background p-4">
          <Field
            label="Display name"
            hint={
              <>
                Shown on certificates.{" "}
                <a data-measure="link" href="#name" onClick={stop} className="text-primary underline underline-offset-4 hover:decoration-2">
                  Read how we use your name.
                </a>
              </>
            }
          >
            <Input defaultValue="Maya Okafor" autoComplete="off" />
          </Field>
          <LinkReadout />
        </Scope>
      ),
    },
    {
      kind: "dont",
      title: "An underline only on hover",
      caption: (
        <>
          A drawing with <code>text-primary hover:underline</code>. Move the pointer over the link and the underline
          appears, but only for someone who already found it. It is a drawing, so it has no keyboard path. The readout
          is taken at rest.
        </>
      ),
      notLinted:
        "A real link with only its colour fails axe's link-in-text-block check on this page, so the link is drawn as a span in a picture hidden from assistive technology.",
      Demo: () => (
        <Scope className="w-full max-w-sm rounded-lg border border-border bg-background p-4">
          <p className="m-0 mb-1 text-sm font-medium">Display name</p>
          <div className="mb-2 rounded-md border border-input px-3 py-2 text-base">Maya Okafor</div>
          <div aria-hidden="true">
            <p className="m-0 text-sm text-muted-foreground">
              Shown on certificates.{" "}
              <span data-measure="link" className="cursor-pointer text-primary hover:underline">
                Read how we use your name.
              </span>
            </p>
          </div>
          <LinkReadout />
        </Scope>
      ),
    },
  ],
};

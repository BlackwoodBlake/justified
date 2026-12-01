import { Field, FieldError, FieldHint } from "@blackwoodblake/justified-shadcn/field";
import { Input } from "@blackwoodblake/justified-shadcn/input";
import { Label } from "@blackwoodblake/justified-shadcn/label";
import { type ClipboardEvent, type FormEvent, useId, useRef, useState } from "react";
import type { RuleExample, RuleExamples } from "./frame";
import { box, Counted, PasteField, q, Readout, Samples, textOf } from "./masks";
import { fieldHolds, pasteLastText, usePasteLog } from "./paste-log";
import { Button } from "@blackwoodblake/justified-shadcn/button";
import { Textarea } from "@blackwoodblake/justified-shadcn/textarea";

/*
 * FRM-017 (a guideline, our own choice): outside sign-in, every text field
 * takes a pasted value, and nothing is cut or dropped without a word.
 *
 * Each sample is written out so it can be copied and pasted for real, and
 * "Paste sample" sends the same paste to the field without the clipboard.
 * The readout under a field says what the field shows and what the form gets.
 */

const happened =
  "The kitchen tap burst on Monday night. Water ran under the floor for about an hour before I found the stop valve.";

const fold = (t: string) => t.replace(/[\s-]/g, "").toUpperCase();

/** A reference written in two boxes. A paste into either box fills both. */
function TwoBoxes() {
  const firstId = useId();
  const lastId = useId();
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const first = useRef<HTMLInputElement>(null);

  const second = useRef<HTMLInputElement>(null);

  // A paste longer than the first box fills the first three characters there and puts everything else in the second box.
  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const all = fold(e.clipboardData.getData("text"));
    if (all.length <= 3) return;
    e.preventDefault();
    setA(all.slice(0, 3));
    setB(all.slice(3));
  };

  // Typing past the third character moves the extra into the second box instead of refusing it.
  const onFirst = (v: string) => {
    const up = v.toUpperCase();
    if (up.length > 3) {
      setA(up.slice(0, 3));
      setB(up.slice(3) + b);
      second.current?.focus();
    } else setA(up);
  };

  return (
    <div className="grid gap-2">
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-2 p-0 text-sm font-medium">Booking reference</legend>
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid gap-1">
            <Label htmlFor={firstId}>First three</Label>
            <Input
              id={firstId}
              ref={first}
              className="w-24 font-mono"
              autoComplete="off"
              value={a}
              onChange={(e) => onFirst(e.target.value)}
              onPaste={onPaste}
            />
          </div>
          <div className="grid gap-1">
            <Label htmlFor={lastId}>Last three</Label>
            <Input
              id={lastId}
              ref={second}
              className="w-24 font-mono"
              autoComplete="off"
              value={b}
              onChange={(e) => setB(e.target.value.toUpperCase())}
              onPaste={onPaste}
            />
          </div>
        </div>
      </fieldset>
      <Samples items={["KP4-92X"]} target={first} name="Booking reference" />
      <Readout rows={[["The boxes show", `${q(a)} ${q(b)}`], ["The form gets", q(a + b)]]} />
    </div>
  );
}

/** A confirmation field that cancels paste. */
function CancelledPaste() {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  const log = usePasteLog();
  return (
    <form noValidate onSubmit={(e) => e.preventDefault()} onPasteCapture={log.cancelled} className="grid gap-2">
      <Field label="Confirm account number">
        <Input
          ref={ref}
          inputMode="numeric"
          autoComplete="off"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onPaste={(e) => e.preventDefault()}
        />
      </Field>
      <Samples items={["55820419"]} target={ref} name="Confirm account number" />
      <Readout rows={[["The field shows", q(value)], ["The form gets", q(value)], ["Last paste", pasteLastText(log.last)]]} />
    </form>
  );
}

/** A policy number field whose mask cancels any paste with a character it does not know. */
function MaskedPaste() {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  const log = usePasteLog();
  return (
    <form noValidate onSubmit={(e) => e.preventDefault()} className="grid gap-2">
      <Field label="Policy number">
        <Input
          ref={ref}
          autoComplete="off"
          value={value}
          onChange={(e) => {
            log.changed(e.target.value);
            setValue(e.target.value);
          }}
          onPaste={(e) => {
            const text = e.clipboardData.getData("text");
            if (!/^[A-Za-z0-9]*$/.test(text)) {
              e.preventDefault();
              log.blocked(text);
              return;
            }
            log.onPaste(e);
          }}
        />
      </Field>
      <Samples items={["HX-4471-0923", "HX44710923"]} target={ref} name="Policy number" />
      <Readout rows={[["The field shows", q(value)], ["The form gets", q(value)], ["Last paste", pasteLastText(log.last)]]} />
    </form>
  );
}

/** A reference in two boxes of three characters, with nothing that spreads a paste. */
function SplitBoxes() {
  const firstId = useId();
  const lastId = useId();
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const first = useRef<HTMLInputElement>(null);
  return (
    <div className="grid gap-2">
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-2 p-0 text-sm font-medium">Booking reference</legend>
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid gap-1">
            <Label htmlFor={firstId}>First three</Label>
            <Input
              id={firstId}
              ref={first}
              className="w-24 font-mono"
              maxLength={3}
              autoComplete="off"
              value={a}
              onChange={(e) => setA(e.target.value.toUpperCase())}
            />
          </div>
          <div className="grid gap-1">
            <Label htmlFor={lastId}>Last three</Label>
            <Input
              id={lastId}
              className="w-24 font-mono"
              maxLength={3}
              autoComplete="off"
              value={b}
              onChange={(e) => setB(e.target.value.toUpperCase())}
            />
          </div>
        </div>
      </fieldset>
      <Samples items={["KP4-92X"]} target={first} name="Booking reference" />
      <Readout rows={[["The boxes show", `${q(a)} ${q(b)}`], ["The form gets", q(a + b)]]} />
    </div>
  );
}

/*
 * FRM-017, the separators part (a guideline, our own choice): a number or code people write in
 * several ways is cleaned before it is checked, and nothing is refused for
 * its spaces, hyphens, brackets, dots or letter case.
 *
 * The field keeps what was typed or pasted; the form gets the cleaned value.
 * Each Don't breaks one thing: the check, the length cap, or the keys.
 */

const cleanRef = (v: string) => v.replace(/[\s\-().]/g, "").toUpperCase();
const refProblem = (c: string) =>
  /^[A-Z0-9]{6}$/.test(c) ? undefined : "Enter a booking reference with 6 letters and digits, such as KP492X.";

const cleanPhone = (v: string) => {
  const t = v.trim();
  return (t.startsWith("+") ? "+" : "") + t.replace(/[^\d]/g, "");
};
const phoneProblem = (c: string) =>
  /^\+?\d{10,13}$/.test(c) ? undefined : "Enter a mobile number with 10 to 13 digits, such as 07700 900123.";

const groups = (v: string) => (v.replace(/[\s\-().]/g, "").match(/.{1,4}/g) ?? []).join(" ");

/** A booking reference field that checks exactly what was typed. */
function RawCheck() {
  const [value, setValue] = useState("");
  const [shown, setShown] = useState(false);
  const [changed, setChanged] = useState(false);
  const [round, setRound] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const log = usePasteLog();
  const problem = /^[A-Z0-9]{6}$/.test(value) ? undefined : "Invalid booking reference";

  const send = (e: FormEvent) => {
    e.preventDefault();
    setShown(true);
    // With a problem, focus goes to the field, and the move reads the message, so the region stays quiet this round.
    if (problem) {
      setRound(true);
      ref.current?.focus();
    }
  };

  return (
    <form noValidate onSubmit={send} className="grid gap-2">
      <Field label="Booking reference" error={shown ? problem : undefined} announce={!round}>
        <Input
          ref={ref}
          autoComplete="off"
          value={value}
          onChange={(e) => {
            log.changed(e.target.value);
            setValue(e.target.value);
            setChanged(true);
            setRound(false);
          }}
          onPaste={log.onPaste}
          onBlur={() => {
            if (changed) setShown(true);
          }}
        />
      </Field>
      <div>
        <Button type="submit" size="sm" variant="secondary">
          Find booking
        </Button>
      </div>
      <Samples items={["KP4 92X", "KP492X"]} target={ref} name="Booking reference" />
      <Readout
        rows={[
          ["The field shows", q(value)],
          ["The form gets", q(value)],
          ["Check", !value ? "(nothing yet)" : problem ? "refused" : "accepted"],
          ["Last paste", pasteLastText(log.last)],
        ]}
      />
    </form>
  );
}

/** A booking reference field with a length cap of six. */
function CappedReference() {
  const [value, setValue] = useState("");
  const [shown, setShown] = useState(false);
  const [changed, setChanged] = useState(false);
  const [round, setRound] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const log = usePasteLog();
  const cleaned = cleanRef(value);
  const problem = refProblem(cleaned);

  const send = (e: FormEvent) => {
    e.preventDefault();
    setShown(true);
    // With a problem, focus goes to the field, and the move reads the message, so the region stays quiet this round.
    if (problem) {
      setRound(true);
      ref.current?.focus();
    }
  };

  return (
    <form noValidate onSubmit={send} className="grid gap-2">
      <Field label="Booking reference" error={shown ? problem : undefined} announce={!round}>
        <Input
          ref={ref}
          autoComplete="off"
          maxLength={6}
          value={value}
          onChange={(e) => {
            log.changed(e.target.value);
            setValue(e.target.value);
            setChanged(true);
            setRound(false);
          }}
          onPaste={log.onPaste}
          onBlur={() => {
            if (changed) setShown(true);
          }}
        />
      </Field>
      <div>
        <Button type="submit" size="sm" variant="secondary">
          Find booking
        </Button>
      </div>
      <Samples items={["KP4 92X"]} target={ref} name="Booking reference" />
      <Readout
        rows={[
          ["The field shows", q(value)],
          ["The form gets", q(cleaned)],
          ["Check", !cleaned ? "(nothing yet)" : problem ? "refused" : "accepted"],
          ["Last paste", pasteLastText(log.last)],
        ]}
      />
    </form>
  );
}

/** A mobile number field that only lets digit keys through. */
function DigitKeysOnly() {
  const [value, setValue] = useState("");
  const [refused, setRefused] = useState<string | null>(null);
  const log = usePasteLog();
  return (
    <form noValidate onSubmit={(e) => e.preventDefault()} className="grid gap-2">
      <Field label="Mobile number">
        <Input
          type="tel"
          autoComplete="tel"
          value={value}
          onChange={(e) => {
            log.changed(e.target.value);
            setValue(e.target.value);
          }}
          onPaste={log.onPaste}
          onKeyDown={(e) => {
            if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
            if (!/\d/.test(e.key)) {
              e.preventDefault();
              setRefused(e.key === " " ? "space" : e.key);
            }
          }}
        />
      </Field>
      <p className="m-0 text-xs text-muted-foreground">
        Try typing{" "}
        <code className="whitespace-pre rounded-md bg-muted px-2 py-1">
          <span aria-hidden="true" className="select-none">“</span>
          <span className="select-all">+44 7700 900123</span>
          <span aria-hidden="true" className="select-none">”</span>
        </code>
      </p>
      <Readout
        rows={[
          ["The field shows", q(value)],
          ["The form gets", q(cleanPhone(value))],
          ["Last paste", pasteLastText(log.last)],
          ["Last key refused", refused ? q(refused) : "(none yet)"],
        ]}
      />
    </form>
  );
}

/*
 * FRM-017, the length limit part (a guideline, our own choice): at a limit, the field says so in
 * words, and never stops or cuts typed or pasted text in silence. The rule
 * allows both a hard stop and an overflow, so each has a Do.
 *
 * The sample is a longer paragraph than the field takes, so a paste shows
 * what happens at the limit. The readout says what was pasted and what was kept.
 */

const hint = "Up to 500 characters";
const paragraph = textOf(700, 2);

/** A text area with a cap of 500 characters and nothing else about the limit. */
function SilentCap() {
  const id = useId();
  const [value, setValue] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  const log = usePasteLog();
  return (
    <form noValidate onSubmit={(e) => e.preventDefault()} className="grid gap-2">
      <div>
        <Label htmlFor={id}>Tell us about yourself</Label>
        <div className="mt-1">
          <FieldHint id={`${id}-hint`}>{hint}</FieldHint>
        </div>
        <div className="mt-2">
          <Textarea
            id={id}
            ref={ref}
            rows={4}
            value={value}
            onChange={(e) => {
              log.changed(e.target.value);
              setValue(e.target.value);
            }}
            onPaste={log.onPaste}
            maxLength={500}
            aria-describedby={`${id}-hint`}
          />
        </div>
        <FieldError id={`${id}-error`} />
      </div>
      <Samples items={[paragraph]} target={ref} name="Tell us about yourself" scroll />
      <Readout
        rows={[
          ["The field holds", fieldHolds(value)],
          ["Read with the field", q(hint)],
          ["A screen reader is told", "(nothing)"],
          ["Last paste", pasteLastText(log.last)],
        ]}
      />
    </form>
  );
}

const MAX = 500;

/** A text area with a cap and a count that turns red at the cap. */
function RedCount() {
  const id = useId();
  const [value, setValue] = useState(textOf(MAX));
  const ref = useRef<HTMLTextAreaElement>(null);
  const log = usePasteLog();
  const count = `${value.length}/${MAX}`;
  return (
    <form noValidate onSubmit={(e) => e.preventDefault()} className="grid gap-2">
      <div>
        <Label htmlFor={id}>Tell us about yourself</Label>
        <div className="mt-1">
          <FieldHint id={`${id}-hint`}>{hint}</FieldHint>
        </div>
        <div className="mt-2">
          <Textarea
            id={id}
            ref={ref}
            rows={4}
            value={value}
            onChange={(e) => {
              log.changed(e.target.value);
              setValue(e.target.value);
            }}
            onPaste={log.onPaste}
            maxLength={MAX}
            aria-describedby={`${id}-hint ${id}-count`}
          />
        </div>
        <div className="mt-1">
          <p
            id={`${id}-count`}
            className={`m-0 flex items-start gap-1.5 text-sm ${value.length >= MAX ? "text-destructive" : "text-muted-foreground"}`}
          >
            <span>{count}</span>
          </p>
        </div>
        <FieldError id={`${id}-error`} />
      </div>
      <Samples items={[paragraph]} target={ref} name="Tell us about yourself" scroll />
      <Readout
        rows={[
          ["The field holds", fieldHolds(value)],
          ["Read with the field", q(`${hint} / ${count}`)],
          ["A screen reader is told", "(nothing)"],
          ["Last paste", pasteLastText(log.last)],
        ]}
      />
    </form>
  );
}

export const FRM017: RuleExamples = {
  id: "FRM-017",
  examples: [
    {
      kind: "do",
      title: "A single line and a paragraph take the paste",
      caption: (
        <>
          Copy a sample and paste it with the keyboard or the pointer, or press <em>Paste sample</em>. The policy number
          arrives whole, hyphens and all, and so does the paragraph. The form gets the number with spaces at either end
          taken off, and the field keeps what was pasted.
        </>
      ),
      Demo: () => (
        <div className={box}>
          <h4 className="m-0 text-base font-semibold">Home insurance claim</h4>
          <PasteField label="Policy number" samples={["HX-4471-0923", "  HX-4471-0923 "]} clean={(v) => v.trim()} />
          <PasteField label="What happened" multiline samples={[happened]} clean={(v) => v.trim()} />
        </div>
      ),
    },
    {
      kind: "do",
      title: "A reference in two boxes: a paste spreads across both",
      caption: (
        <>
          Paste the sample into either box. The hyphen is dropped, the letters are folded to capitals, and the first three
          characters go in the first box and everything else in the second, so nothing is lost. A paste of three characters or fewer goes in as it is.
        </>
      ),
      Demo: () => (
        <div className={box}>
          <TwoBoxes />
        </div>
      ),
    },
    {
      kind: "dont",
      title: "A field that cancels paste",
      caption: (
        <>
          The handler cancels the paste, so nothing arrives and the readout says so. Press <em>Paste sample</em> or paste
          with the keyboard: the field stays empty, and the person has to read eight digits off another window and type
          them again.
        </>
      ),
      Demo: () => (
        <div className={box}>
          <CancelledPaste />
        </div>
      ),
    },
    {
      kind: "dont",
      title: "A mask that drops a paste it did not expect",
      caption: (
        <>
          The mask only knows letters and digits. A policy number pasted with its hyphens is dropped whole, with no message.
          Paste the second sample, which has no hyphens, and it goes in, so the person cannot tell what the field wants.
        </>
      ),
      notLinted: "Lint gap: a paste cancelled after the handler reads the clipboard, as a mask does, is left alone.",
      Demo: () => (
        <div className={box}>
          <MaskedPaste />
        </div>
      ),
    },
    {
      kind: "dont",
      title: "Boxes that take a paste in the first box only",
      caption: (
        <>
          Each box holds three characters, and nothing spreads a paste. The sample lands in the first box, which keeps only
          its first three characters, and the second box stays empty. The form gets half a reference.
        </>
      ),
      notLinted: "Lint gap: a code split over several boxes is not read, since it needs judgement.",
      Demo: () => (
        <div className={box}>
          <SplitBoxes />
        </div>
      ),
    },
    {
      kind: "do",
      title: "Cleaned before it is checked",
      caption: (
        <>
          Paste each sample, or copy and paste it yourself. Capitals, spaces, hyphens, brackets and a leading plus all
          pass. The field keeps exactly what was pasted, and the line below it shows what the form gets. Then press
          the button with an empty or wrong value to see a message that says what to do.
        </>
      ),
      Demo: () => (
        <div className={box}>
          <h4 className="m-0 text-base font-semibold">Find your booking</h4>
          <p className="m-0 text-sm text-muted-foreground">Look it up by booking reference or by mobile number.</p>
          <PasteField
            label="Booking reference"
            samples={["kp4 92x", "KP492X", " KP4-92X "]}
            clean={cleanRef}
            check={refProblem}
            action="Find booking"
          />
          <PasteField
            label="Mobile number"
            type="tel"
            autoComplete="tel"
            samples={["+44 7700 900123", "07700 900123", "(07700) 900-123"]}
            clean={cleanPhone}
            check={phoneProblem}
            action="Find booking by phone"
          />
        </div>
      ),
    },
    {
      kind: "do",
      title: "A field that groups as people type keeps the caret",
      caption: (
        <>
          A space goes in after every four characters. Type a space or a hyphen anywhere: nothing happens and nothing is
          refused. Paste the hyphenated sample and it is grouped whole. Click between two digits and type: the caret stays
          where you are typing. The form gets the value without the spaces.
        </>
      ),
      Demo: () => (
        <div className={box}>
          <PasteField
            label="Library card number"
            samples={["2938-0047-1182-06", "29380047118206"]}
            format={groups}
            clean={(v) => v.replace(/[\s\-().]/g, "")}
            check={(c) => (/^\d{14}$/.test(c) ? undefined : "Enter a library card number with 14 digits.")}
            action="Check card"
          />
        </div>
      ),
    },
    {
      kind: "dont",
      title: "The raw value is checked",
      caption: (
        <>
          The check runs on exactly what was typed, so a reference with a space in it, which is how it is written on the
          letter, is refused with a message that does not say why. Paste the first sample and press the button. The second
          sample, with the reference run together, is accepted, so the person is left to guess what was wrong.
        </>
      ),
      notLinted: "Lint gap: only a Zod schema is read for a check on the raw value, not a hand-written one.",
      Demo: () => (
        <div className={box}>
          <RawCheck />
        </div>
      ),
    },
    {
      kind: "dont",
      title: "A length cap that cuts the paste",
      caption: (
        <>
          The field holds six characters, because a reference has six. The sample has a space in it, which uses up a place, so
          its last character is lost. Nothing says so, and the readout shows what was pasted against what was kept.
        </>
      ),
      Demo: () => (
        <div className={box}>
          <CappedReference />
        </div>
      ),
    },
    {
      kind: "dont",
      title: "Keys the field refuses",
      caption: (
        <>
          Only digit keys work. Try typing the sample: the plus sign and the spaces do nothing, and the readout names the last
          key that was refused. A person who types a number as it is written gets a field that seems not to listen.
        </>
      ),
      Demo: () => (
        <div className={box}>
          <DigitKeysOnly />
        </div>
      ),
    },
    {
      kind: "do",
      title: "Input stops at the limit, and the count says so",
      caption: (
        <>
          The field holds 500 characters and the count reads &ldquo;Limit reached&rdquo;. Type another character, or paste
          the sample: nothing more goes in, and your own text and the caret stay where they are. After a paste the count
          says how many of the pasted characters were not added, so the lost end is never a surprise. The words are
          announced politely, and focus stays in the field.
        </>
      ),
      Demo: () => (
        <div className={box}>
          <h4 className="m-0 text-base font-semibold">Volunteer sign-up</h4>
          <Counted
            label="Tell us about yourself"
            hint={hint}
            limit={500}
            unit="characters"
            initial={textOf(500)}
            sample={paragraph}
            count="tied"
            at="stop"
            say="polite"
          />
        </div>
      ),
    },
    {
      kind: "do",
      title: "Input runs past the limit, and the count and the error say so",
      caption: (
        <>
          The field already holds 520 characters, so the count reads &ldquo;20 characters over the limit&rdquo;, with an icon
          as well as words. Nothing is cut, and while the person types the count is not an error: the field is not
          marked invalid. Leave the field after a change, or press <em>Send application</em>, and the message at the
          field says what to do, naming the field by its visible label. Delete 20 characters and it goes.
        </>
      ),
      Demo: () => (
        <div className={box}>
          <h4 className="m-0 text-base font-semibold">Volunteer sign-up</h4>
          <Counted
            label="Tell us about yourself"
            hint={hint}
            limit={500}
            unit="characters"
            initial={textOf(520)}
            sample={paragraph}
            count="tied"
            at="over"
            say="polite"
            send
          />
        </div>
      ),
    },
    {
      kind: "dont",
      title: "A cap that cuts a paste in silence",
      caption: (
        <>
          <code>maxLength</code> is 500 and nothing else speaks. Paste the sample, which is 700 characters: the field keeps
          the first 500 and the readout shows the difference. The end of what the person wrote is gone, and the page said
          nothing.
        </>
      ),
      Demo: () => (
        <div className={box}>
          <h4 className="m-0 text-base font-semibold">Volunteer sign-up</h4>
          <SilentCap />
        </div>
      ),
    },
    {
      kind: "dont",
      title: "A count that only turns red",
      caption: (
        <>
          The count reads &ldquo;500/500&rdquo; and turns red at the limit, and that is all. Type another character or paste
          the sample: the field stops and nothing says why. A person who cannot see the colour, or does not know what it
          means, has only a field that seems broken.
        </>
      ),
      notLinted: "Lint gap: a count that only changes colour reads the length, so the rule takes it as a count that speaks.",
      Demo: () => (
        <div className={box}>
          <h4 className="m-0 text-base font-semibold">Volunteer sign-up</h4>
          <RedCount />
        </div>
      ),
    },
  ],
};

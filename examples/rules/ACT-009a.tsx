import { Button } from "@blackwoodblake/justified-shadcn/button";
import { focusRing } from "@blackwoodblake/justified-shadcn/styles";
import { cn } from "@blackwoodblake/justified-shadcn/utils";
import type { RuleExample, RuleExamples } from "./frame";
import { Scene, useSceneSay } from "./links-buttons";
import { useSceneRouter, useSceneWindow } from "./scene-router";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@blackwoodblake/justified-shadcn/dialog";
import { useId, useRef, useState } from "react";

/*
 * ACT-009a: a control that only takes people to another address is a link
 * in code, not a button that changes the address by script.
 *
 * Two scenes from a vet clinic's portal, each as a Do and a Don't:
 * the dashboard buttons and the page numbers under past visits. The list
 * under each scene shows what a screen reader's lists of links and buttons
 * hold. Links never leave Storybook: a plain click says where it would go and
 * the real href stays on the link, so Ctrl or Cmd click still opens a tab.
 * The Don'ts work with Tab and Enter, since a button does; the guideline is
 * about the role and what the browser gives every link.
 */

function DoDashboard() {
  const say = useSceneSay();
  return (
    <div className="grid gap-3">
      <h4 className="m-0 text-base font-semibold">Bella&rsquo;s dashboard</h4>
      <p className="m-0 text-sm text-muted-foreground">Next visit: vaccination, 14 December.</p>
      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <a href="/appointments">View appointments</a>
        </Button>
        <Button variant="outline" asChild>
          <a href="https://pharmacy.example.com">Open pharmacy site</a>
        </Button>
        {/* Its job is the booking, so it stays a button, and the page that follows is the result. */}
        <Button variant="outline" onClick={() => say("Booking saved. Showing your booking now.")}>
          Book appointment
        </Button>
      </div>
    </div>
  );
}

function DontDashboard() {
  const say = useSceneSay();
  const router = useSceneRouter(say);
  const site = useSceneWindow(say);
  return (
    <div className="grid gap-3">
      <h4 className="m-0 text-base font-semibold">Bella&rsquo;s dashboard</h4>
      <p className="m-0 text-sm text-muted-foreground">Next visit: vaccination, 14 December.</p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => router.push("/appointments")}>View appointments</Button>
        <Button variant="outline" onClick={() => site.open("https://pharmacy.example.com")}>
          Open pharmacy site
        </Button>
      </div>
    </div>
  );
}

const page = (current: boolean) =>
  cn(
    "inline-flex size-10 items-center justify-center rounded-md border text-sm font-medium",
    current
      ? "border-primary bg-primary text-primary-foreground"
      : "border-input bg-background text-foreground hover:bg-accent",
    focusRing,
  );

const VISITS = ["Vaccination, 14 June", "Dental check, 2 May", "Booster, 19 March"];

function DoPages() {
  return (
    <div className="grid gap-3">
      <h4 className="m-0 text-base font-semibold">Past visits</h4>
      <ul className="m-0 grid list-none gap-1 p-0 text-sm text-muted-foreground">
        {VISITS.map((v) => (
          <li key={v}>{v}</li>
        ))}
      </ul>
      <nav aria-label="Past visits, page links">
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {[1, 2, 3, 4].map((n) => (
            <li key={n}>
              <a
                href={`?page=${n}`}
                aria-current={n === 1 ? "page" : undefined}
                aria-label={`Page ${n}`}
                className={page(n === 1)}
              >
                {n}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

function DontPages() {
  const say = useSceneSay();
  const router = useSceneRouter(say);
  return (
    <div className="grid gap-3">
      <h4 className="m-0 text-base font-semibold">Past visits</h4>
      <ul className="m-0 grid list-none gap-1 p-0 text-sm text-muted-foreground">
        {VISITS.map((v) => (
          <li key={v}>{v}</li>
        ))}
      </ul>
      <nav aria-label="Past visits, page buttons">
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {[1, 2, 3, 4].map((n) => (
            <li key={n}>
              <button
                type="button"
                aria-current={n === 1 ? "page" : undefined}
                aria-label={`Page ${n}`}
                className={cn(page(n === 1), "cursor-pointer")}
                onClick={() => router.push(`?page=${n}`)}
              >
                {n}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

const label = "In the lists of links and buttons:";

/*
 * ACT-009a, the button half: a control that acts where the person is is a button, also when
 * it looks like a link. No a href="#" or click that is cancelled.
 *
 * A podcast episode row in three scenes. The list under each scene shows
 * what a screen reader's lists of links and buttons hold, with the state
 * each control carries. The Don'ts use a real anchor, which works with Tab
 * and Enter; Space does nothing on it. Nothing leaves Storybook.
 */

const EPISODE = "Episode 42: Sleeping in the cold";
const linkLook = `text-primary underline underline-offset-4 hover:decoration-2 rounded-sm ${focusRing}`;

function Title() {
  return (
    <>
      <h4 className="m-0 text-base font-semibold">{EPISODE}</h4>
      <p className="m-0 text-sm text-muted-foreground">38 minutes</p>
    </>
  );
}

/** The Do: three buttons, one of them a disclosure and one that opens a dialog. */
function RealRow() {
  const say = useSceneSay();
  const [open, setOpen] = useState(false);
  const panel = useId();
  return (
    <div className="grid gap-2">
      <Title />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button variant="link" onClick={() => say(`${EPISODE} marked as played.`)}>
          Mark as played
        </Button>
        <Button variant="link" aria-expanded={open} aria-controls={panel} onClick={() => setOpen(!open)}>
          Show episode notes
        </Button>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="link">Share episode</Button>
          </DialogTrigger>
          <ShareContent />
        </Dialog>
      </div>
      <p id={panel} hidden={!open} className="m-0 text-sm text-muted-foreground">
        Recorded in January, with a trip to a hut above the tree line.
      </p>
    </div>
  );
}

function ShareContent({ onCloseAutoFocus }: { onCloseAutoFocus?: (e: Event) => void }) {
  return (
    <DialogContent onCloseAutoFocus={onCloseAutoFocus}>
      <DialogHeader>
        <DialogTitle>Share episode</DialogTitle>
        <DialogDescription>Anyone with the link can listen to this episode.</DialogDescription>
      </DialogHeader>
      <DialogBody>
        <p className="m-0 text-sm">podcast.example.com/episodes/42</p>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline">Close</Button>
        </DialogClose>
      </DialogFooter>
    </DialogContent>
  );
}

/** The Don't: anchors with href="#" whose click is cancelled by script. */
function FakeRow() {
  const say = useSceneSay();
  const [shareOpen, setShareOpen] = useState(false);
  const shareLink = useRef<HTMLAnchorElement>(null);
  return (
    <div className="grid gap-2">
      <Title />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <a
          href="#"
          className={`inline-flex h-10 items-center px-2 text-sm font-medium ${linkLook}`}
          onClick={(e) => {
            e.preventDefault();
            say(`${EPISODE} marked as played.`);
          }}
        >
          Mark as played
        </a>
        <a
          ref={shareLink}
          href="#"
          className={`inline-flex h-10 items-center px-2 text-sm font-medium ${linkLook}`}
          onClick={(e) => {
            e.preventDefault();
            setShareOpen(true);
          }}
        >
          Share episode
        </a>
      </div>
      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        {/* Focus goes back to the anchor, so the only thing wrong here is its role. */}
        <ShareContent
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            shareLink.current?.focus();
          }}
        />
      </Dialog>
    </div>
  );
}

/** The Do: a jump to a part of the same page is a link; printing is a button. */
function JumpRow() {
  const say = useSceneSay();
  const target = useId().replaceAll(":", "");
  return (
    <div className="grid gap-3">
      <Title />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button variant="link" asChild>
          <a href={`#${target}`}>Jump to transcript</a>
        </Button>
        <Button variant="link" onClick={() => say("The print dialog would open.")}>
          Print transcript
        </Button>
      </div>
      <section
        id={target}
        tabIndex={-1}
        aria-label="Transcript"
        className={`rounded-md border border-border p-3 text-sm text-muted-foreground ${focusRing}`}
      >
        We start at the hut door. The snow is knee deep and the stove is already lit.
      </section>
    </div>
  );
}

/** The Don't: href="#" with its script missing a cancel, drawn with an address line. */
function BrokenRow() {
  const [url, setUrl] = useState("podcast.example.com/episodes/42");
  const say = useSceneSay();
  return (
    <div className="grid gap-2">
      <Title />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <a
          href="#"
          className={`inline-flex h-10 items-center px-2 text-sm font-medium ${linkLook}`}
          onClick={(e) => {
            // The product forgot to cancel the jump. Storybook has to cancel it, so the address and the jump are drawn.
            e.preventDefault();
            setUrl("podcast.example.com/episodes/42#");
            say("The page jumped to the top and the address now ends in #.");
          }}
        >
          Mark as played
        </a>
      </div>
      <p className="m-0 rounded-md border border-dashed border-border px-3 py-1 font-mono text-xs text-muted-foreground" aria-hidden="true">
        Address: {url}
      </p>
    </div>
  );
}

export const ACT009a: RuleExamples = {
  id: "ACT-009a",
  examples: [
    {
      kind: "do",
      title: "Going somewhere is a link, saving is a button",
      caption: (
        <>
          <em>View appointments</em> and <em>Open pharmacy site</em> are <code>Button asChild</code> around an{" "}
          <code>&lt;a href&gt;</code>: button looks, link behaviour. <em>Book appointment</em> saves the booking and
          then shows it, so it stays a button. A plain click reports where a link would go, so Storybook stays put; the
          real <code>href</code> is there, so Ctrl or Cmd click, a middle click and Copy link address work (Storybook
          has no such page to open).
        </>
      ),
      Demo: () => (
        <Scene listLabel={label}>
          <DoDashboard />
        </Scene>
      ),
    },
    {
      kind: "dont",
      title: "Buttons that change the address by script",
      caption: (
        <>
          The same buttons, built as <code>Button onClick</code> with <code>router.push</code> and{" "}
          <code>window.open</code>. They work with Tab and Enter and look identical, but they say &ldquo;button&rdquo;,
          are missing from the list of links, and have no address to open in a new tab, copy or preview. Try a middle
          click: nothing happens.
        </>
      ),
      Demo: () => (
        <Scene listLabel={label}>
          <DontDashboard />
        </Scene>
      ),
    },
    {
      kind: "do",
      title: "Page numbers are links",
      caption: (
        <>
          Each page number is an <code>&lt;a href=&quot;?page=n&quot;&gt;</code> inside a labelled <code>nav</code>, and
          the current page is marked with <code>aria-current</code> and a filled box, not by colour alone. Plain clicks
          report the address; a middle click opens the address in a new tab (Storybook has no such page).
        </>
      ),
      Demo: () => (
        <Scene listLabel={label}>
          <DoPages />
        </Scene>
      ),
    },
    {
      kind: "dont",
      title: "Page numbers that call router.push",
      caption: (
        <>
          The same numbers, built as buttons that change the address by script. They look and behave the same with a
          pointer or Tab and Enter, but a screen reader announces four buttons and the list of links holds none of them.
          No page can be opened in a new tab, and a search engine finds no address to follow.
        </>
      ),
      Demo: () => (
        <Scene listLabel={label}>
          <DontPages />
        </Scene>
      ),
    },
    {
      kind: "do",
      title: "Acting in place is a button that looks like a link",
      caption: (
        <>
          On the episode row, <em>Mark as played</em>, <em>Show episode notes</em> and <em>Share episode</em> are{" "}
          <code>Button variant=&quot;link&quot;</code>, so they render <code>&lt;button&gt;</code>. They look like text
          links, are announced as buttons, and take Enter and Space. The list shows the state each carries: the notes
          say expanded or collapsed, and the share button says it opens a dialog. Focus goes into the dialog and back to
          the button.
        </>
      ),
      Demo: () => (
        <Scene listLabel={label}>
          <RealRow />
        </Scene>
      ),
    },
    {
      kind: "dont",
      title: "Links to # whose click is cancelled",
      caption: (
        <>
          The same two actions as <code>&lt;a href=&quot;#&quot;&gt;</code> with <code>preventDefault</code>. A screen
          reader says &ldquo;link&rdquo; and promises a new place, and both are in the list of links though they go
          nowhere. Tab and Enter work; press Space and the link does nothing; on a long page it scrolls instead. A middle click
          or Copy link address gives a useless <code>#</code>.
        </>
      ),
      Demo: () => (
        <Scene listLabel={label}>
          <FakeRow />
        </Scene>
      ),
    },
    {
      kind: "do",
      title: "A jump on the same page is a link",
      caption: (
        <>
          <em>Jump to transcript</em> has a real target, <code>href=&quot;#…&quot;</code>, so it is a link and moves
          focus to the transcript inside this scene. <em>Print transcript</em> acts, so it is a button. The list
          holds one of each.
        </>
      ),
      Demo: () => (
        <Scene listLabel={label}>
          <JumpRow />
        </Scene>
      ),
    },
    {
      kind: "dont",
      title: "href=\"#\" when the script does not cancel",
      caption: (
        <>
          Without <code>preventDefault</code> the click follows <code>#</code>: the page jumps to the top and the address
          ends in <code>#</code>. Storybook cancels the jump for real, so the address line draws what would happen.
          Marking an episode as played changes nothing about the address, so it should have been a button.
        </>
      ),
      Demo: () => (
        <Scene listLabel={label}>
          <BrokenRow />
        </Scene>
      ),
    },
  ],
};

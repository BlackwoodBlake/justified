import * as RadixAlertDialog from "@blackwoodblake/justified-shadcn/alert-dialog";
import * as BaseAlertDialog from "@blackwoodblake/justified-shadcn/base/alert-dialog";
import * as BaseButton from "@blackwoodblake/justified-shadcn/base/button";
import { Checkbox as BaseCheckbox } from "@blackwoodblake/justified-shadcn/base/checkbox";
import * as BaseDialog from "@blackwoodblake/justified-shadcn/base/dialog";
import * as BaseHoverCard from "@blackwoodblake/justified-shadcn/base/hover-card";
import * as BaseRadio from "@blackwoodblake/justified-shadcn/base/radio-group";
import { Switch as BaseSwitch } from "@blackwoodblake/justified-shadcn/base/switch";
import * as BaseTooltip from "@blackwoodblake/justified-shadcn/base/tooltip";
import * as RadixButton from "@blackwoodblake/justified-shadcn/button";
import { Checkbox as RadixCheckbox } from "@blackwoodblake/justified-shadcn/checkbox";
import * as RadixDialog from "@blackwoodblake/justified-shadcn/dialog";
import { Field, FieldSet } from "@blackwoodblake/justified-shadcn/field";
import { CloseIcon } from "@blackwoodblake/justified-shadcn/icons";
import * as RadixHoverCard from "@blackwoodblake/justified-shadcn/hover-card";
import { Input } from "@blackwoodblake/justified-shadcn/input";
import * as RadixRadio from "@blackwoodblake/justified-shadcn/radio-group";
import { Switch as RadixSwitch } from "@blackwoodblake/justified-shadcn/switch";
import * as RadixTooltip from "@blackwoodblake/justified-shadcn/tooltip";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState, type ComponentType, type ReactNode } from "react";

/*
 * The components that sit on a component library come in two versions: Radix
 * and Base UI. This page is built twice from the same code, once with each,
 * and the runtime tests run the same checks on both, so the two behave alike:
 * where focus starts and returns, Escape, the backdrop, the layer beneath a
 * second dialog, tooltips on focus, labels and arrow keys.
 */
const meta = {
  title: "Components/Radix and Base UI",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/* What differs between the two is only how the parts are imported. */
type Kit = {
  buttonVariants: typeof RadixButton.buttonVariants;
  Button: ComponentType<{ children: ReactNode; onClick?: () => void; variant?: "outline" | "destructive" | "ghost"; size?: "icon-xs"; "aria-label"?: string }>;
  Dialog: typeof RadixDialog & typeof BaseDialog;
  AlertDialog: typeof RadixAlertDialog & typeof BaseAlertDialog;
  Tooltip: typeof RadixTooltip & typeof BaseTooltip;
  HoverCard: typeof RadixHoverCard & typeof BaseHoverCard;
  Radio: typeof RadixRadio & typeof BaseRadio;
  Checkbox: ComponentType<{ defaultChecked?: boolean }>;
  Switch: ComponentType<{ defaultChecked?: boolean }>;
};

const radix = {
  buttonVariants: RadixButton.buttonVariants,
  Button: RadixButton.Button,
  Dialog: RadixDialog,
  AlertDialog: RadixAlertDialog,
  Tooltip: RadixTooltip,
  HoverCard: RadixHoverCard,
  Radio: RadixRadio,
  Checkbox: RadixCheckbox,
  Switch: RadixSwitch,
} as unknown as Kit;

const base = {
  buttonVariants: BaseButton.buttonVariants,
  Button: BaseButton.Button,
  Dialog: BaseDialog,
  AlertDialog: BaseAlertDialog,
  Tooltip: BaseTooltip,
  HoverCard: BaseHoverCard,
  Radio: BaseRadio,
  Checkbox: BaseCheckbox,
  Switch: BaseSwitch,
} as unknown as Kit;

function Page({ kit }: { kit: Kit }) {
  const { Button, Dialog: D, AlertDialog: A, Tooltip: T, HoverCard: H, Radio: R, Checkbox, Switch } = kit;
  const trigger = kit.buttonVariants({ variant: "outline" });
  const [log, setLog] = useState("Nothing yet.");
  const [codeOpen, setCodeOpen] = useState(false);
  const [sent, setSent] = useState(0);

  return (
    <div className="grid max-w-xl gap-8">
      <section className="grid gap-3">
        <h2 className="m-0 text-base font-semibold">Dialogs</h2>
        <div className="flex flex-wrap gap-3">
          <D.Dialog>
            <D.DialogTrigger className={trigger}>Rename project</D.DialogTrigger>
            <D.DialogContent closeLabel="Cancel">
              <D.DialogHeader>
                <D.DialogTitle>Rename project</D.DialogTitle>
                <D.DialogDescription>The new name shows for everyone on the team.</D.DialogDescription>
              </D.DialogHeader>
              <D.DialogBody className="grid gap-4">
                <Field label="Project name">
                  <Input defaultValue="Harbour" />
                </Field>
                <A.AlertDialog>
                  <A.AlertDialogTrigger className={kit.buttonVariants({ variant: "destructive" })}>
                    Delete project
                  </A.AlertDialogTrigger>
                  <A.AlertDialogContent>
                    <A.AlertDialogHeader>
                      <A.AlertDialogTitle>Delete project?</A.AlertDialogTitle>
                      <A.AlertDialogDescription>The project and its files are removed for good.</A.AlertDialogDescription>
                    </A.AlertDialogHeader>
                    <A.AlertDialogFooter>
                      <A.AlertDialogCancel />
                      <A.AlertDialogAction variant="destructive" onClick={() => setLog("Project deleted.")}>
                        Delete project
                      </A.AlertDialogAction>
                    </A.AlertDialogFooter>
                  </A.AlertDialogContent>
                </A.AlertDialog>
              </D.DialogBody>
              <D.DialogFooter>
                <D.DialogClose className={trigger}>Cancel</D.DialogClose>
                <D.DialogClose className={kit.buttonVariants()} onClick={() => setLog("Project renamed.")}>
                  Rename project
                </D.DialogClose>
              </D.DialogFooter>
            </D.DialogContent>
          </D.Dialog>

          <A.AlertDialog>
            <A.AlertDialogTrigger className={trigger}>Archive invoices</A.AlertDialogTrigger>
            <A.AlertDialogContent>
              <A.AlertDialogHeader>
                <A.AlertDialogTitle>Archive 12 invoices?</A.AlertDialogTitle>
                <A.AlertDialogDescription>Archived invoices leave the list but stay searchable.</A.AlertDialogDescription>
              </A.AlertDialogHeader>
              <A.AlertDialogFooter>
                <A.AlertDialogCancel />
                <A.AlertDialogAction onClick={() => setLog("Invoices archived.")}>Archive invoices</A.AlertDialogAction>
              </A.AlertDialogFooter>
            </A.AlertDialogContent>
          </A.AlertDialog>

          {/* Opened from code, without a DialogTrigger: focus still returns to the button. */}
          <Button onClick={() => setCodeOpen(true)}>Write a note</Button>
          <D.Dialog open={codeOpen} onOpenChange={setCodeOpen}>
            <D.DialogContent>
              <D.DialogHeader>
                <D.DialogTitle>Write a note</D.DialogTitle>
              </D.DialogHeader>
              <D.DialogBody>
                <Field label="Note">
                  <Input />
                </Field>
              </D.DialogBody>
              <D.DialogFooter>
                <D.DialogClose className={trigger}>Cancel</D.DialogClose>
              </D.DialogFooter>
            </D.DialogContent>
          </D.Dialog>
        </div>
        <p role="status" className="m-0 text-sm" data-testid="log">
          {log}
        </p>
      </section>

      <section className="grid gap-3">
        <h2 className="m-0 text-base font-semibold">Help on hover and focus</h2>
        <div className="flex flex-wrap items-center gap-6">
          <T.TooltipProvider>
            <T.Tooltip>
              <T.TooltipTrigger className={trigger}>Share</T.TooltipTrigger>
              <T.TooltipContent>Anyone with the link can view</T.TooltipContent>
            </T.Tooltip>
          </T.TooltipProvider>
          <H.HoverCard>
            <H.HoverCardTrigger href="#robin" className="text-primary underline underline-offset-4">
              Robin Ek
            </H.HoverCardTrigger>
            <H.HoverCardContent>Robin Ek, project lead since March.</H.HoverCardContent>
          </H.HoverCard>
        </div>
      </section>

      <section className="grid gap-4">
        <h2 className="m-0 text-base font-semibold">Choices</h2>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            setSent((n) => n + 1);
          }}
        >
          <Field layout="inline" label="Email me a weekly summary" hint="Sent on Mondays.">
            <Checkbox />
          </Field>
          <Field layout="inline" label="Accept the terms" required error="Accept the terms to continue.">
            <Checkbox />
          </Field>
          <Field layout="inline" label="Dark mode">
            <Switch />
          </Field>
          <FieldSet legend="Delivery" hint="Choose one.">
            <R.RadioGroup defaultValue="standard">
              <Field layout="inline" label="Standard">
                <R.RadioGroupItem value="standard" />
              </Field>
              <Field layout="inline" label="Express">
                <R.RadioGroupItem value="express" />
              </Field>
              <Field layout="inline" label="Pick up">
                <R.RadioGroupItem value="pickup" />
              </Field>
            </R.RadioGroup>
          </FieldSet>
          {/* A Button in a form does not send it unless it says type="submit". */}
          <div className="flex items-center gap-3">
            <Button variant="outline">Preview</Button>
            {/* The smallest button size, which still keeps 24 by 24 px in a compact theme. */}
            <Button variant="ghost" size="icon-xs" aria-label="Clear the form">
              <CloseIcon />
            </Button>
          </div>
          <p className="m-0 text-sm" data-testid="sent">
            Sent {sent} times.
          </p>
        </form>
      </section>
    </div>
  );
}

export const Radix: Story = { render: () => <Page kit={radix} /> };

export const BaseUi: Story = { name: "Base UI", render: () => <Page kit={base} /> };

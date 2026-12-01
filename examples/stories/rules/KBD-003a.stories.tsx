import type { Meta, StoryObj } from "@storybook/react-vite";

import { ExampleFrame, ExampleGrid } from "../../rules/frame";
import { KBD003a } from "../../rules/KBD-003a";

/* The live examples for KBD-003a, as on its rule page. */
const meta = {
  title: "Rules/Keyboard/KBD-003a Safe, findable shortcuts",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const All: Story = { render: () => <ExampleGrid examples={KBD003a.examples} /> };

export const Example1: Story = {
  name: "Do: The menu item shows its keys",
  render: () => {
    const e = KBD003a.examples[0];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example2: Story = {
  name: "Do: A tooltip with the name and keys",
  render: () => {
    const e = KBD003a.examples[1];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example3: Story = {
  name: "Don't: A shortcut that is shown nowhere",
  render: () => {
    const e = KBD003a.examples[2];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example4: Story = {
  name: "Don't: The keys written into the button's name",
  render: () => {
    const e = KBD003a.examples[3];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example5: Story = {
  name: "Do: A modifier key from the start",
  render: () => {
    const e = KBD003a.examples[4];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example6: Story = {
  name: "Do: Single keys only after the person turns them on",
  render: () => {
    const e = KBD003a.examples[5];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example7: Story = {
  name: "Don't: Single keys on from the start, with a switch",
  render: () => {
    const e = KBD003a.examples[6];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example8: Story = {
  name: "Do: Shift+N with a switch to turn it off",
  render: () => {
    const e = KBD003a.examples[7];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example9: Story = {
  name: "Don't: Only Cmd is bound",
  render: () => {
    const e = KBD003a.examples[8];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example10: Story = {
  name: "Don't: The page takes Ctrl+F",
  render: () => {
    const e = KBD003a.examples[9];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

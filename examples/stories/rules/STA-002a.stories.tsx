import type { Meta, StoryObj } from "@storybook/react-vite";

import { ExampleFrame, ExampleGrid } from "../../rules/frame";
import { STA002a } from "../../rules/STA-002a";

/* The live examples for STA-002a, as on its rule page. */
const meta = {
  title: "Rules/States/STA-002a Nothing here yet",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const All: Story = { render: () => <ExampleGrid examples={STA002a.examples} /> };

export const Example1: Story = {
  name: "Do: The empty table says what will appear",
  render: () => {
    const e = STA002a.examples[0];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example2: Story = {
  name: "Do: Three empty cards, one way forward each",
  render: () => {
    const e = STA002a.examples[1];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example3: Story = {
  name: "Don't: “No results.” on a list nobody searched",
  render: () => {
    const e = STA002a.examples[2];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example4: Story = {
  name: "Don't: A heading over white space",
  render: () => {
    const e = STA002a.examples[3];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example5: Story = {
  name: "Don't: Four buttons of equal weight",
  render: () => {
    const e = STA002a.examples[4];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example6: Story = {
  name: "Do: Wait first, then the answer",
  render: () => {
    const e = STA002a.examples[5];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example7: Story = {
  name: "Don't: “Nothing” drawn before the reply",
  render: () => {
    const e = STA002a.examples[6];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example8: Story = {
  name: "Don't: A failure shown as an empty list",
  render: () => {
    const e = STA002a.examples[7];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example9: Story = {
  name: "Do: Old rows stay, dimmed, until the new ones arrive",
  render: () => {
    const e = STA002a.examples[8];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example10: Story = {
  name: "Don't: Rows cleared as soon as the filter changes",
  render: () => {
    const e = STA002a.examples[9];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

import type { Meta, StoryObj } from "@storybook/react-vite";

import { ExampleFrame, ExampleGrid } from "../../rules/frame";
import { FRM017 } from "../../rules/FRM-017";

/* The live examples for FRM-017, as on its rule page. */
const meta = {
  title: "Rules/Forms/FRM-017 Take what people paste",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const All: Story = { render: () => <ExampleGrid examples={FRM017.examples} /> };

export const Example1: Story = {
  name: "Do: A single line and a paragraph take the paste",
  render: () => {
    const e = FRM017.examples[0];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example2: Story = {
  name: "Do: A reference in two boxes: a paste spreads across both",
  render: () => {
    const e = FRM017.examples[1];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example3: Story = {
  name: "Don't: A field that cancels paste",
  render: () => {
    const e = FRM017.examples[2];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example4: Story = {
  name: "Don't: A mask that drops a paste it did not expect",
  render: () => {
    const e = FRM017.examples[3];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example5: Story = {
  name: "Don't: Boxes that take a paste in the first box only",
  render: () => {
    const e = FRM017.examples[4];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example6: Story = {
  name: "Do: Cleaned before it is checked",
  render: () => {
    const e = FRM017.examples[5];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example7: Story = {
  name: "Do: A field that groups as people type keeps the caret",
  render: () => {
    const e = FRM017.examples[6];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example8: Story = {
  name: "Don't: The raw value is checked",
  render: () => {
    const e = FRM017.examples[7];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example9: Story = {
  name: "Don't: A length cap that cuts the paste",
  render: () => {
    const e = FRM017.examples[8];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example10: Story = {
  name: "Don't: Keys the field refuses",
  render: () => {
    const e = FRM017.examples[9];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example11: Story = {
  name: "Do: Input stops at the limit, and the count says so",
  render: () => {
    const e = FRM017.examples[10];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example12: Story = {
  name: "Do: Input runs past the limit, and the count and the error say so",
  render: () => {
    const e = FRM017.examples[11];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example13: Story = {
  name: "Don't: A cap that cuts a paste in silence",
  render: () => {
    const e = FRM017.examples[12];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

export const Example14: Story = {
  name: "Don't: A count that only turns red",
  render: () => {
    const e = FRM017.examples[13];
    return (
      <ExampleFrame kind={e.kind} title={e.title} caption={e.caption}>
        <e.Demo />
      </ExampleFrame>
    );
  },
};

# @blackwoodblake/justified-tokens

The design tokens of Justified by Blackwood & Blake as CSS custom properties: colour, chart colours, gradients, typography, space, shape, elevation, focus, target size and motion, in a light and a dark theme. Since 0.3.0 the package also holds the theme generator and contrast check behind the [theme builder](https://blackwoodblake.com/design-system/theme-builder/), and since 0.4.0 the generator also sets shadows, typography, density and motion.

The colour names follow shadcn's theme variables, so shadcn components pick them up without changes. A fixed list of colour pairs, for text, input borders and the focus ring, is measured against WCAG 2.2 in both themes before a release ([1.4.3 Contrast (Minimum)](https://www.w3.org/TR/WCAG22/#contrast-minimum) and [1.4.11 Non-text Contrast](https://www.w3.org/TR/WCAG22/#non-text-contrast)). Chart colours need 3:1 against the page and a card. Text and focus rings on a gradient are measured against the gradient's worst point, which can lie between two stops; that is exact because every gradient token has opaque hex stops and is written `in oklab`, the space the check computes in. Every colour and gradient token is in at least one of those pairs, except `--border` for dividers and card edges and `--overlay` for the scrim behind a dialog, which carry no text or control of their own. The test fails if a colour token is added without a pair or a reason.

## Install

```sh
npm install @blackwoodblake/justified-tokens
```

## Use

With Tailwind CSS v4, import both files in your main CSS file, tokens first:

```css
@import "tailwindcss";
@import "@blackwoodblake/justified-tokens/tokens.css";
@import "@blackwoodblake/justified-tokens/theme.css";
```

`tokens.css` sets the variables. `theme.css` maps them to Tailwind theme names, so classes such as `bg-primary` and `text-muted-foreground` use them. Without Tailwind, import `tokens.css` alone and read the variables, for example `var(--primary)`.

Dark mode applies with a `.dark` class or `data-theme="dark"` on an ancestor.

## Gradients

`--background-gradient`, `--hero-gradient`, `--card-gradient` and `--primary-gradient` with its `-hover` and `-active` states sit over the solid colours, which stay as the fallback. They are `none` in the default theme. Justified's Button reads the three primary ones; for the others, add the gradient where the surface is, for example `class="bg-card bg-(image:--card-gradient)"`.

## Shadows

`--elevation-xs`, `--elevation-sm`, `--elevation-md` and `--elevation-lg` are the shadows for controls, cards, popovers and dialogs. `theme.css` maps them to Tailwind's `shadow-xs` to `shadow-lg`, the sizes shadcn's components already use for those roles, so a theme's shadow style reaches them without changes. In the default theme, controls are flat and the rest have a soft shadow tinted with the primary's hue. A flat level is written `0 0 #0000`, not `none`, so that it combines with the focus ring. A shadow is decoration and is never measured: a control is still shown by its `--input` edge or its label.

## Typography

Body text is `--font-family-sans` at `--font-size-base`, 1rem, with a line height of 1.5. Headings have their own `--font-family-heading` and `--font-weight-heading`, which default to the text's family and 600; use them with `font-heading font-(--font-weight-heading)`. Justified's dialog titles do. All sizes are in rem, so they follow the browser's text size setting.

## Space and density

`--space-unit` is the step that every padding, gap, height and width is a multiple of. `theme.css` maps it to Tailwind's `--spacing`, so `p-4` is four units. It is 0.25rem (4 px) by default; a compact theme makes it 0.21875rem and a spacious one 0.28125rem. Text sizes have their own tokens and do not change with it. `--target-min` is 24 px in rem and is not a multiple of the unit, so Justified's components keep every target at 24 by 24 px or more at any density ([2.5.8 Target Size (Minimum)](https://www.w3.org/TR/WCAG22/#target-size-minimum)).

## Motion

`--motion-duration-fast`, `-normal` and `-slow` (120, 200 and 320 ms) and `--motion-ease-standard`, `-enter` and `-exit` set how long things take and how they move. `theme.css` maps the curves to `ease-standard`, `ease-enter` and `ease-exit`, and makes Tailwind's default transition the fast duration with the standard curve, so plain `transition-colors` in shadcn's components follows the theme. Justified's dialogs and popovers fade in and grow slightly with `--motion-duration-normal`.

When someone asks their system for reduced motion, the durations stay the same: shortening them would also remove the short fades people can still use. Movement stops instead. Justified's components move only under Tailwind's `motion-safe:` variant and keep their fades, and `tokens.css` resets the movement of `tw-animate-css`, which shadcn's own components animate with, so a dialog fades in place and a sheet fades in instead of sliding. Scrolling is instant. Do the same in your own components, as [VIS-006](https://blackwoodblake.com/design-system/patterns/vis-006/) describes.

## Generate a theme in code

```js
import { generateTheme, checkTheme, contrastSummary, themeToCss } from "@blackwoodblake/justified-tokens";

const theme = generateTheme({ base: "#0f7c7c", harmony: "analogous", radius: 0.5, tint: false, gradients: {}, exact: [] });
console.log(contrastSummary(checkTheme(theme))); // "All 64 pairs meet WCAG contrast"
console.log(themeToCss(theme, "Lagoon"));
```

`shadow` takes `"none"`, `"soft"` (the default), `"raised"` or `"crisp"`. `font` takes a pair from `FONTS` (`"system"` by default; every other is free under the SIL Open Font License, and `fontSources` says where to load it), `scale` takes `"compact"`, `"standard"` or `"expressive"`, `leading` takes `"standard"` or `"relaxed"`, `headingWeight` takes 500, 600 or 700, `density` takes `"compact"`, `"normal"` (the default) or `"spacious"`, `speed` takes `"brisk"`, `"standard"` (the default) or `"calm"`, and `curve` takes `"standard"` (the default), `"gentle"` or `"lively"`, whose entrances overshoot a little. Every export carries the reduced-motion block, whatever the motion. Every choice keeps body text at 1rem with a line height of at least 1.5. The generator keeps a colour that already meets its pairs and moves any other to the nearest lightness that does. `exact` keeps a colour as chosen anyway, and the check then counts the pairs below the bar.

`colors` takes up to four hex colours of your own that take the harmony's places after the base, in order. `importTheme(text)` reads what someone pastes: a list of CSS colours, a shadcn theme as CSS or registry JSON (its primary becomes the base and its chart colours `colors`, and `check` says how many of its own pairs were below WCAG contrast as pasted), a Justified theme or a builder link. `parseColor` reads one CSS colour (hex, rgb(), hsl(), oklch(), oklab() or shadcn's bare HSL channels) as hex.

If you use the shadcn CLI, you can add the theme from the registry instead, which copies the values into your own CSS and installs the theme's fonts (`themeToRegistryItem` lists them as font items, shadcn's own where it has one and `fontRegistryItem` otherwise): [Use with shadcn](https://blackwoodblake.com/design-system/get-started/shadcn/). To use your own colours, see [Change the theme](https://blackwoodblake.com/design-system/get-started/theming/).

## Accessibility

Justified helps you build interfaces that work toward WCAG 2.2
Level AA. It does not make your product compliant on its own,
and it is not a certification. Compliance depends on how your
product is built and tested: content, colours, flows and the
components you use.

You remain responsible for testing your product and for any
accessibility statement your organisation must publish. Justified
is provided as is, without warranty, under its licences.

## Licence

[MIT](LICENSE). Part of [Justified by Blackwood & Blake](https://blackwoodblake.com/design-system/), developed at [github.com/blackwoodblake/justified](https://github.com/blackwoodblake/justified).

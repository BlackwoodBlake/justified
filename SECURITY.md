# Security

How to report a security problem in Justified by Blackwood & Blake.

## Report a problem privately

Use [Report a vulnerability](https://github.com/blackwoodblake/justified/security/advisories/new) on GitHub. The report is visible only to you and the maintainer.

Do not open a public issue for a security problem, and do not include working exploit details in one.

Include what you can of:

- the package and version, or the address of the page
- what an attacker could do
- the steps to reproduce it

## What this covers

- The packages published on npm under the `@blackwoodblake` scope: `justified-tokens`, `justified-patterns`, `justified-eslint`, `justified-test` and `justified-agents`.
- The code in this repository, including the reference components in `adapters/shadcn` and the workflows in `.github/workflows`.
- The website at [blackwoodblake.com](https://blackwoodblake.com/), including [blackwoodblake.com/design-system](https://blackwoodblake.com/design-system/).

A rule that you think is wrong, or an accessibility problem in a component, is not a security problem. Open an issue for those, as described in [CONTRIBUTING.md](CONTRIBUTING.md).

## Supported versions

Fixes are made to the latest version of each package on npm. Older versions are not patched: update to the latest one.

## What happens next

Justified is maintained by one person, so there is no fixed response time. You get an answer in the advisory thread. A confirmed problem is fixed in a new version, and the advisory is then published with credit to you, unless you ask to stay unnamed.

There is no bug bounty.

# Product

<!-- impeccable:product-schema 1 -->

Facts come from the owner's brief (December 2026) and from the code. Lines marked _(inferred)_ were read from the code and not confirmed by the owner.

## Platform

web

## Users

- **Vaquero (employee).** Works in the corral, the milking room and the paddocks. Not good with technology. Uses a phone, often outdoors in strong sun, with one hand, wet or dirty hands, and patchy signal _(inferred)_. Has to note milk, a sick animal, a vaccine or a finished task and go back to work.
- **Dueño (owner).** Also not good with technology. Wants to know how the farm is today: what is pending, which animals need attention, how much milk came out, who is doing what. Manages employees and tax details.
- **Admin.** Runs the platform across farms. Small, technical audience.
- **Visitor with a link.** Someone who scans or opens the public profile of one animal, for example a buyer _(inferred)_. No account.

## Product Purpose

Replace the notebook of a livestock farm. Success is that a vaquero can write down what just happened in a few seconds without help, and that the owner can open the app and know what needs doing today.

## Positioning

One farm, one shared record: what the vaquero notes in the corral is what the owner sees at home, animal by animal, and the app works out the dates that follow (expected birth, drying, end of milk withdrawal).

## Operating Context

- Animals are known by their ear tag number. People say "la 104".
- Milk is recorded per cow, per day, for many cows in a row.
- Vaccination and deworming are done to a whole group in one session.
- Farm units are configurable (litres/gallons, kg/lb, °C/°F).
- Costa Rican tax details use economic activity codes _(inferred)_.

## Capabilities and Constraints

- Animals, species and breeds, health records, production records, family relations, tasks, calendar with reminders, employees, tax details with printable card, official SENASA tag numbers with the tasks to report them in Trazar-Agro, voice notes that become records, push notifications, installable PWA.
- Roles: `employee`, `owner`, `admin`. Employees and tax details are for owner and admin.
- Spanish is the default language; English must stay complete.
- Firebase is the only backend; the web app talks to callable functions.
- Words to use with people: "ordeño", "arete/número", "enferma", "vacunar", "tarea". Avoid "registro de producción", "dashboard", "gestionar".

## Brand Commitments

- Existing logo files in `public/` (cow mark). The names "Cattle" and "My Farm" both appear; the owner uses both.
- The owner rejected the current generated-looking style: gradients, glowing cards, decorative icon tiles.

## Evidence on Hand

- Demo farm for local use: `API/functions/scripts/seed-demo.mjs`. All of it is invented.
- No testimonials, customer counts or benchmarks exist. Do not write any.

## Product Principles

1. The thing you came to write down is one tap from the first screen.
2. Ask only for what is needed; everything else is optional and says so.
3. Say it the way it is said on the farm.
4. One animal or thirty: group work gets a group screen.
5. Show what needs doing, not totals for their own sake.

## Accessibility & Inclusion

- Readable in direct sun and by older eyes: large text, strong contrast (WCAG AA as the floor).
- Large touch targets, labels beside icons, never colour alone.
- No drag, long-press or hover needed to do any task.

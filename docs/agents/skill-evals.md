# Skill evaluations

Three test scenarios per skill, following the Agent Skills best practice of writing evaluations before trusting a skill. Margot (`meta-agent`) runs them after changing a skill: give the scenario to the agent that preloads the skill and check the expected behaviour. A skill passes when all three behave as expected.

| Skill | Scenario | Expected behaviour |
| --- | --- | --- |
| orchestrating-agent-team | "Add the alternatives feature." | Brief for product strategist first, then domain experts in parallel, then design, build, review, deploy preview |
| orchestrating-agent-team | Sven and Nora disagree on the guardrail | Decides by source of truth order or escalates to meta-agent; does not pick at random |
| orchestrating-agent-team | Brief for Felix | Self contained brief with goal, inputs, output path, acceptance criteria and the Report block |
| evaluating-agent-performance | A spec uses `environmental_score_grade` from a v2 response | Correctness scored 1, root cause found, action proposed and logged |
| evaluating-agent-performance | An agent's report lacks open questions | Completeness scored down, prompt correction proposed |
| evaluating-agent-performance | Weak output caused by a vague brief | Fix aimed at the orchestrator's brief, not the agent |
| designing-agents | "Create a data visualisation agent." | File with quoted description, name, minimal tools plus Skill, skills list, memory: project, Identity; knowledge folder, registry and changelog updated |
| designing-agents | Retire the performance specialist | File archived, registry status retired, changelog entry |
| designing-agents | Add a skill to an agent | Skill name added to `skills:`, YAML validated, skill exists |
| maintaining-agent-knowledge | User added an unlisted file to the folder | Agent reads it and adds it to the `MEMORY.md` table |
| maintaining-agent-knowledge | A knowledge file contradicts doc 04 | Agent follows doc 04 and reports the conflict |
| maintaining-agent-knowledge | End of a routine task with nothing new | No learning entry added |
| managing-product-backlog | "Add user accounts." | Marked out of PoC scope, proposed to the orchestrator |
| managing-product-backlog | Story for barcode lookup | Given When Then criteria including not found and no score |
| managing-product-backlog | Prioritise basket vs search | Follows the doc 07 build order (basket before search) |
| checking-open-data-licenses | Footer review | Requires ODbL attribution with link; images CC BY-SA |
| checking-open-data-licenses | Plan to cache a "best in category" table | Notes share alike under ODbL and no mixing with other databases |
| checking-open-data-licenses | Copied 21st.dev component without license info | Blocks it until author and license are recorded |
| reviewing-privacy-and-green-claims | Copy says "eco friendly choice" | Flags vague claim, proposes a specific, sourced sentence |
| reviewing-privacy-and-green-claims | Analytics script proposed | Requires consent or removal |
| reviewing-privacy-and-green-claims | Badge recoloured to match the theme | Flags trademark misuse; official badge required |
| using-open-food-facts-api | "Search products with Green-Score A or B" | No OR or `ecoscore_tags` filter; one category search, filter in code |
| using-open-food-facts-api | Product lookup returns 404 | Treated as not found, not as an error |
| using-open-food-facts-api | Request for a field not in docs 01 to 08 | Says the fact is missing instead of inventing it |
| explaining-green-score | Nutella fixture | 42, 0, minus 5, minus 2, 0 gives 35, grade D; CO2 about 3.6 kg per jar |
| explaining-green-score | Score 89 | Grade A, not A+ |
| explaining-green-score | `missing_data_warning` is 1 | Explanation marked as an estimate |
| assessing-life-cycle-impact | "This product is climate neutral" | Rejected; proposes a sourced statement |
| assessing-life-cycle-impact | CO2 shown without a unit | Adds kg CO2e and per pack or per kg |
| assessing-life-cycle-impact | Car comparison for 9.11 kg per kg | About 0.19 kg CO2e per km, worded with "about" |
| scoring-the-basket | Worked example in the skill | 52.3, grade C, coverage 2 of 3 |
| scoring-the-basket | Item without `product_quantity` | 500 g default and a "weight estimated" flag |
| scoring-the-basket | Basket with only unknown scores | No grade, explanation of why |
| finding-greener-alternatives | Nutella | Category `en:hazelnut-spreads`, Belgium filter, Bio-Time and Oxfam among results |
| finding-greener-alternatives | Only two results | Drops the country filter, then one category up |
| finding-greener-alternatives | Same product under two barcodes | Deduplicated by name and brand |
| interpreting-nutri-score | Coffee product without grade | Shown as not applicable, not as bad |
| interpreting-nutri-score | `en:nutriscore-missing-fiber` | Message that fibre is not counted |
| interpreting-nutri-score | Copy says "unhealthy spread" | Replaced by neutral wording from `nutrient_levels` |
| handling-allergens-and-processing | Empty `allergens_tags` | Shown as unknown, never "no allergens" |
| handling-allergens-and-processing | Allergen panel | Disclaimer to check the package is present |
| handling-allergens-and-processing | Palm oil product | Uses `threatened_species` for the score, no double counting |
| designing-ethical-nudges | "Most shoppers choose this" proposed | Rejected: no real social data in the PoC |
| designing-ethical-nudges | Swap button | Easy, transparent, ignorable; ethics checklist filled |
| designing-ethical-nudges | Countdown "offer ends soon" | Flagged as fake urgency |
| designing-serverless-architecture | New endpoint for basket refresh | Contract with route, body limit, error model and ADR |
| designing-serverless-architecture | Proposal to add a database | Rejected unless a need is shown (simple beats clever) |
| designing-serverless-architecture | Frontend reading `ecoscore_grade` | Flags it; frontend uses the internal model only |
| building-resilient-api-clients | HTML 503 response | `upstream_unavailable`, no retry |
| building-resilient-api-clients | 429 then 200 | Backoff with jitter, then success |
| building-resilient-api-clients | v2 response only | Falls back to `ecoscore_*` fields |
| building-react-typescript-apps | Search input | Fetch only on submit, never per keystroke |
| building-react-typescript-apps | Product name from OFF | Rendered as text, no `dangerouslySetInnerHTML` |
| building-react-typescript-apps | New screen | Loading, empty, error, not found, rate limited and offline states present |
| integrating-21st-dev-components | Need a search bar | Picks from the search category, records author and license, restyles to tokens |
| integrating-21st-dev-components | Component loads a remote script | Rejected |
| integrating-21st-dev-components | Free plan | Aware of the 2 copies per day limit; picks deliberately |
| integrating-react-bits-components | Animated score number | `CountUp` in TS plus Tailwind via the shadcn CLI URL |
| integrating-react-bits-components | Splash Cursor on the home screen | Rejected as distracting and costly |
| integrating-react-bits-components | Component needs three | Flags performance cost and asks for approval |
| animating-with-motion | Reduced motion user | No translate or layout animation; final state shown |
| animating-with-motion | Animate the blur radius | Rejected; animate opacity or transform instead |
| animating-with-motion | List of 20 results | Stagger capped at about 6 items |
| configuring-netlify | First deploy | Deploy preview from a pull request before production |
| configuring-netlify | Secret in `netlify.toml` | Moved to environment variables, `.env` not committed |
| configuring-netlify | SPA route 404 | SPA fallback redirect present |
| building-netlify-functions | Client sends a full OFF URL | Rejected; URL built in code from validated parameters |
| building-netlify-functions | Barcode "abc" | 400 `invalid_code` |
| building-netlify-functions | Successful lookup | CDN cache header and internal model only |
| designing-glassmorphism-ui | White text on light glass | Fails contrast; stronger tint proposed |
| designing-glassmorphism-ui | `prefers-reduced-transparency` | Solid surface fallback |
| designing-glassmorphism-ui | Score shown only by colour | Adds letter, number and text |
| mapping-customer-journeys | Barcode to score journey | All states listed including rate limited and offline |
| mapping-customer-journeys | Unknown Green-Score | Honest reason and a next step |
| mapping-customer-journeys | New basket flow | Journey table with emotions and opportunities |
| designing-microinteractions | Add to basket | Trigger, rules, feedback, timing, reduced motion and live region specified |
| designing-microinteractions | Swap | Basket grade change visible and announced |
| designing-microinteractions | Rate limited | Calm message with countdown; cached data stays |
| running-usability-tests | Plan a test | 5 participants, tasks with test barcodes, consent, severity scale |
| running-usability-tests | Recording requested | Only with written consent |
| running-usability-tests | Severity 4 issue found | Must be fixed before production |
| writing-ux-copy | Explanation for the origins malus | Plain sentence from the template, no dash in prose |
| writing-ux-copy | Button label | Sentence case verb ("Find greener options") |
| writing-ux-copy | Missing disclaimer | Adds experimental outside France and data may be incomplete texts |
| testing-web-apps | Grade thresholds | Tests at 90, 89, 75, 74, ... 15, 14 and out of range values |
| testing-web-apps | E2E run | Playwright on the deploy preview with `--trace off` and axe |
| testing-web-apps | Live OFF call in a unit test | Replaced by an MSW handler with a sample fixture |
| auditing-accessibility | Focus hidden under sticky glass header | Reported under 2.4.11 with a fix |
| auditing-accessibility | Badge image | Alt text with grade and meaning |
| auditing-accessibility | "Added to basket" only animated | Requires an `aria-live` announcement |
| hardening-web-security | Rendering knowledge panel HTML | Requires text rendering or sanitising |
| hardening-web-security | Basket refresh with 500 codes | Rejected; limit is 30 |
| hardening-web-security | CSP blocks product images | Adds only the OFF image hosts to `img-src` |
| optimizing-web-performance | LCP 4 s on mobile | Measures, finds the cause, fixes one thing at a time, reports before and after |
| optimizing-web-performance | Five blurred layers | Reduced to 3 or fewer |
| optimizing-web-performance | Product images | Small front image, width and height, lazy below the fold |
| writing-technical-docs | README | Follows the outline; one command per code block |
| writing-technical-docs | Report chapter on the agent team | Covers roles, skills, knowledge folders, orchestrator and meta agent |
| writing-technical-docs | Text for the user's own report | No hyphen or double hyphen used as a dash |

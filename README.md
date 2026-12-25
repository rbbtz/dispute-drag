# Dispute Drag

**None of these 36 merchants breaks Visa's limit. Together they put their payment company over it. Fixing 4 brings it back under.**

**[Open the live demo](https://rbbtz.github.io/dispute-drag/)**

![A cargo ship sitting low in the water with its 0.5 percent load line below the surface](docs/screenshot.png)

The merchants are invented. The limits are real.

---

## The problem

Visa watches how many online payments end in a fraud report or a dispute. It holds the payment company behind the merchants to a tighter limit than the merchants themselves:

| Who | Limit |
|---|---|
| Payment company, above standard | 0.5% |
| Payment company, excessive | 0.7% |
| One merchant in the US, Canada, the EU or Asia Pacific | 1.5%, down from 2.2% on April 1, 2026 |

Each limit also needs at least 1,500 fraud reports and disputes in a month. Source: [Visa's fact sheet](https://corporate.visa.com/content/dam/VCOM/corporate/visa-perspectives/security-and-trust/documents/visa-acquirer-monitoring-program-fact-sheet-2025.pdf).

That leaves a gap. A merchant at 0.9 percent passes its own test and still pulls the whole portfolio over. A risk team that looks only for merchants above 1.5 percent will find nothing wrong.

## Who it is for

**Primary user:** a risk or operations manager at a payment company or marketplace.

**Job to be done:** when our ratio climbs, tell me which few merchants to call and what to ask them to do.

## What it does

| Feature | Why it is there |
|---|---|
| Measures each merchant's drag | A small merchant at 1.4% can matter less than a large one at 0.8% |
| Finds the shortest list to fix | A risk team can work with 4 merchants this month, not 36 |
| Drops actions a merchant does not need | Every extra ask makes a merchant less likely to act |
| Lets you set how well each action works | My rates are guesses. Your team has real ones. |
| Estimates the fees | "0.66 percent" gets less attention than "$44,700 this month" |
| Tests a new merchant | A good sale can push the whole portfolio over |
| Downloads the plan | The calls are made by someone else |
| Reads your own CSV | The file stays in the browser |

## How it works

**Drag** is a merchant's fraud reports and disputes minus what its sales allow at 0.5 percent. Drag adds up across merchants, and the portfolio is over the limit only when the total is above zero.

Because it adds up, the shortest list can be found exactly. The tool works out the most each merchant could improve, then takes the largest first. A test confirms this against every possible list on up to 60 random portfolios.

**Actions do not all work the same way.** This is the part teams get wrong:

- One case of fraud often counts twice, once as a fraud report and once as a dispute.
- Refunding early removes the dispute. The fraud report still counts.
- Proving the buyer is real with matching past orders removes both. Visa calls this Compelling Evidence 3.0.
- Tighter checks stop fraud before it happens. They also block some good sales, which pushes the ratio back up.

**Fees** follow Visa's published rates as [PayPal](https://paypal.com/us/brc/article/spring-2026-release-guide) and [Braintree](https://developer.paypal.com/braintree/articles/risk-and-security/compliance/network-updates/2026) describe them. In the sample they come to about $44,700 this month and nothing after the plan.

To check a portfolio each month:

```
node bin/dispute-drag.js portfolio.csv
```

It exits with an error when the portfolio is over the limit.

## Why it looks this way

Every cargo ship has a load line painted on its side. If the line is under water, the ship is carrying too much. That is how this limit works, so the portfolio is a ship and Visa's 0.5 percent is its load line. Containers are merchants that add too many events. Empty tanks in the hull are merchants with room to spare, drawn to the same scale. Fix a merchant and the ship rises.

The colors come from one set in _A Dictionary of Color Combinations_, which Sanzo Wada began in the 1930s. Every project of mine uses the same set.

## Limits

- The effect of each action is an assumption you set. I do not have data on real rates.
- The fee figure is an estimate. Confirm it against your own agreement with your bank.
- It looks at one month and does not forecast.
- Visa applies the exclusions depending on when it pulls the data, so the official number can differ.
- It uses the limits for the US, Canada, the EU and Asia Pacific. Other regions have different ones.
- It leaves out Visa's separate limit on card testing attacks.

## How I would measure it

These are proposed measures. The project has not been tested with users yet.

- **Outcome:** months the portfolio stays under 0.5 percent
- **Leading signal:** days from a rising ratio to the first merchant call
- **Guardrail:** good sales lost to tighter checks

## Run it

Download the folder and open `index.html`. There is nothing to install. Run the tests with Node 20 or later:

```
npm test
```

## About

I'm [Rob Betz](https://github.com/rbbtz), a product manager in Brooklyn. This is an independent project and is not connected to Visa.

MIT License.

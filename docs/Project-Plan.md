# CreatorExchange — project and validation plan
Working name, December 2026. Target initial market: Québec/Canada. Currency CAD. All cost and business metrics below are planning assumptions, not quotes or forecasts.

## Business
An opt-in marketplace for financing creator-owned businesses. Equity is the preferred concept; revenue-sharing securities are a possible alternative requiring review. Investors do not own people. Primary issuance funds the issuer; secondary trades pay selling holders. A hypothetical 0.5% aggregate commission on monthly notional of CAD 1M gives gross CAD 5K/month, before any expenses. Fees may be restricted by regulation or partners. Additional models: fundraising fees, creator reporting SaaS, white-label infrastructure. Consider liquidity, adverse selection, revenue volatility, conflicts, manipulation, disclosure, creator exit and insolvency. Social popularity is not a valuation method.

## MVP
Paper trading only, fictional creators; real-money disabled. Market overview, creator detail with interactive candlesticks/line and time filters, social buttons, chart stats, discovery reel that scrolls slowly with pause and reduced motion, watchlist, portfolio, demo order matching, fee ledger, mock issuance and creator intake. See separate Astra prompt for full acceptance criteria. React/TypeScript/Vite, static GitHub Pages, local persistence; no paid API. Intended GitHub repo Plutarque354/CreatorExchange, private until ready; repository has not been created.

## Roadmap
Week 1: Build UI and simulated trading vertical slice; interview 10 independent musicians and creators from existing network. Ask about actual funding needs, revenue disclosure, equity willingness, and what they would offer.
Weeks 2–3: Test with 20–30 potential users; compare current crowdfunding alternatives; record actual tasks completed and qualitative feedback. No payments or solicitation of real securities. Add paper-trading portfolio, consent workflow and demo offering.
Week 4: Measure demand and decide whether to continue. Proposed validation thresholds (not market benchmarks): 5 of 10 creators express specific, non-binding willingness to participate; 15 of 25 testers complete simulated trade; 8 return within a week; 3 creators willing to discuss financial disclosures. Record reasons for refusal. Conduct legal discovery in parallel.
Phase 2: Discuss issuer onboarding, fundraising and transfer constraints with securities lawyer and regulated partners. Consider first offering via existing regulated platform rather than operating exchange.
Phase 3: Only if approved and economically viable, develop server-authoritative ledger, security, custody/settlement integration and market surveillance; start with controlled pilot and restricted liquidity where legally required.

## Budget assumptions
Self-built static MVP: CAD 0–100/month hosting and basic tools; domain CAD 15–40/year optional. Contracted prototype: CAD 5k–20k indicative. Authenticated non-money pilot: CAD 20k–80k indicative if outsourced. Legal feasibility and partner engagement: CAD 5k–30k+ indicative; real regulated marketplace could exceed CAD 250k–1M+ depending on authorization, integrations, staffing and scope. Not quotes; do not commit before requirements and vendor estimates.

## Regulatory facts and sources
AMF identifies securities crowdfunding as subject to legal obligations and describes exemptions including Regulation 45-110: https://lautorite.qc.ca/en/professionals/securities-and-derivatives/securities-crowdfunding
AMF lists registered crowdfunding dealers including Equivesto and FrontFundr: https://lautorite.qc.ca/en/general-public/registers/list-of-equity-crowdfunding-portals
CSA registration requirement unless exemption applies: https://www.securities-administrators.ca/registration/
Marketplace classification guidance: https://www.osc.ca/sites/default/files/pdfs/irps/ni_20170201_21-101_unofficial-consolidation-forms-cp.pdf
AMF innovative firms: https://lautorite.qc.ca/en/professionals/fintech-financial-technology/firms-with-an-innovative-project
Consent alone is insufficient. Primary issuance exemption does not automatically permit secondary trading. Seek counsel on appropriate issuer structure, prospectus exemption, resale restrictions, dealer/marketplace registration, fees, advice, disclosures, privacy, custody, AML/KYC, cross-border and market integrity before real-money launch. Partner candidates are exploratory, not confirmed. Avoid portraying simulated quotes as live prices or recommending securities.

## GitHub
Confirmed authenticated owner Plutarque354. Create private repository CreatorExchange if available, initialize main, hand Astra the separate build prompt and repository URL. Work on feature branch, verify CI before merging; static public demo can be deployed only when intentionally authorized. Private repo GitHub Pages availability depends on account plan; local testing works regardless. No secrets in source. No real creator data.

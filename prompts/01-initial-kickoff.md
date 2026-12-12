# Prompt 1: kickoff (to Claude, Anthropic)

> I'm doing Incubyte's TDD kata: an Event Ticket Booking System (full stack). The assessment is attached. Please help me build it step by step using strict Red-Green-Refactor. I have about one day, so keep each step small and fast.
>
> Stack: Node.js + Express + TypeScript, Jest + Supertest, SQLite (a real database, not in-memory), JWT auth with admin and user roles. Frontend: React + Vite + Tailwind.
>
> How to work with me:
> - For each rule, first give me a FAILING test, then the minimal code to pass it, then a refactor.
> - After each step, give me a commit message (test:, feat: or refactor:) that ends with a Co-authored-by trailer for you.
> - Keep business rules in a service layer so they're easy to unit test.
> - Briefly explain each part, because I must understand every line for the interview.
> - Remind me about the README ("My AI Usage" section), test report, screenshots and the prompts/ folder.
>
> Start with project setup: folder structure, git init, package.json, TypeScript, Jest and Supertest config, and the first failing test for the register endpoint.

**Outcome:** The attachment did not upload, so Claude set up the project and did a first Red-Green-Refactor cycle on a `/health` endpoint, and asked for the assessment text.

# Prompt 2: build it all

> can we start the project

> y cant u only build the project

**Outcome:** Claude built the whole project in a sandbox, using real Red / Green / Refactor commits, based on an *assumed* spec (see README, "Assumptions").

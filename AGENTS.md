# KèoNè Agent Instructions

Read MOTA.md completely before coding.

Read all six installed skills:
- .agents/skills/csharp-expert/SKILL.md
- .agents/skills/entity-framework-core/SKILL.md
- .agents/skills/webapp-testing/SKILL.md
- .agents/skills/web-design-guidelines/SKILL.md
- .agents/skills/frontend-design/SKILL.md
- .agents/skills/aspnet-core/SKILL.md

Preserve all six skills and skills-lock.json.

Use frontend-design, web-design-guidelines and
webapp-testing where applicable.

The C#, EF Core and ASP.NET Core skills are
legacy references. Do not apply their technology
instructions to the new implementation.

New mandatory stack:
- Next.js 16
- React 19
- TypeScript
- Tailwind CSS v4
- shadcn/ui Base UI
- Prisma ORM 7 (@prisma/adapter-mssql, Code-First)
- Microsoft SQL Server 2022 Developer
- Better Auth (MSSQL dialect)
- Vercel

All business rules must follow MOTA.md.
Keep business logic on the server.
Never expose secrets.
Never fake test results.
Use one primary coding agent.

# Cattle — web app

The farm's notebook: animals, milking, health, tasks and dates, on the phone and without signal.
The backend is in its own repository (`API/functions`, Firebase Cloud Functions).

## Start

Needs [Bun](https://bun.com) 1.4 or later and Node 22 or later.

```bash
bun install
cp .env.example .env.develop   # and fill it in
bun run dev
```

To try it with a made-up farm and no Firebase project, see "Demo farm" in [CLAUDE.md](CLAUDE.md),
which also has every command, the architecture and the conventions.

## Before pushing

```bash
bun run lint:check && bun run test --run && bun run build:develop
```

A push to `develop` or `main` runs the same checks and **deploys** to staging or production.
Deploy the backend first: the web needs its operations.

## License

**All Rights Reserved** - This project is publicly visible for portfolio and demonstration purposes only.

### Usage Terms:
- ✅ **Viewing and learning** from the code is permitted
- ✅ **Forking for personal study** is allowed
- ❌ **Commercial use** requires explicit written permission
- ❌ **Redistribution** without attribution is prohibited
- ❌ **Copying substantial portions** without permission is not allowed

### Attribution Required:
If you use any part of this code, you must:
- Credit the original author
- Link back to this repository
- Clearly state what portions were derived from this work

**Contact**: For commercial licensing or usage permissions, please reach out through GitHub issues or repository contact information.

© 2025 - All rights reserved. This software is the intellectual property of the repository owner.

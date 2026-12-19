# Contributing to MUSICA

Thank you for contributing to **MUSICA**! This project is licensed under the **Apache License 2.0**.

---

## Branching Strategy

We use a 4-tier Git workflow to keep releases clean and reliable:

```text
feat/<feature-name>  ──▶  develop  ──▶  testing  ──▶  main
```

| Branch | Purpose |
|---|---|
| **`main`** | Production-ready stable code. Tagged releases (`v*`) are cut from `main`. |
| **`testing`** | QA / release-candidate staging branch. Features from `develop` are verified here before promotion to `main`. |
| **`develop`** | Main development integration branch. All feature and bugfix PRs target `develop`. |
| **`feat/<name>`** (or `fix/<name>`) | Short-lived branch created from `develop` for every new feature, enhancement, or fix. |

### Step-by-Step Feature Workflow

1. **Sync `develop` and branch off it:**
   ```bash
   git checkout develop
   git pull origin develop
   git checkout -b feat/your-feature-name
   ```
2. **Develop & test locally:**
   ```bash
   python3 -m musica_app.cli
   ```
   Verify all JS modules pass syntax checks:
   ```bash
   for f in musica_app/static/*.js; do node --check "$f"; done
   ```
3. **Push your feature branch & open a PR into `develop`:**
   ```bash
   git push -u origin feat/your-feature-name
   gh pr create --base develop --head feat/your-feature-name
   ```
4. **Promote `develop` → `testing` → `main`:**
   Once verified on `develop`, promote to `testing` for QA, and then merge `testing` into `main`.

---

## Building Local Release Packages

```bash
python3 packaging/build_release.py
```

- Builds `dist/musica-v<version>-universal.zip` on all platforms.
- Also builds `dist/MUSICA-v<version>-macOS.dmg` when run on macOS.
- Pushing a version tag (`git tag v2.1.0 && git push origin v2.1.0`) triggers `.github/workflows/release.yml` to build and publish the Universal ZIP, macOS `.dmg`, and Windows `.exe` installer automatically.

---

## License

By contributing to MUSICA, you agree that your contributions will be licensed under the **Apache License, Version 2.0** (see [LICENSE](LICENSE)).

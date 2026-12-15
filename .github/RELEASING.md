# Releasing DamPing

## Automatic flow

Every push to `main` that changes the `version` in `package.json` — or a manual run of **Actions → Release → Run workflow** — checks the version in `package.json`. A push that edits `package.json` without changing its `version` (for example a dependency bump) skips the release immediately:

1. Validates the matching sections in `CHANGELOG.md` and `CHANGELOG.en.md`.
2. Installs exactly from the lockfile and runs `npm run verify`.
3. Publishes `dsh-damping@<version>` to the public npm registry (`https://registry.npmjs.org/`) under `latest` (or `beta` for a prerelease version) if that version is not on npm yet.
4. Packs the prebuilt tarball and attaches it to the GitHub Release.
5. Renders bilingual release notes from the two changelogs and creates release/tag `v<version>` (GitHub creates the tag when it does not exist yet).

Re-running the workflow is safe: an existing GitHub Release is skipped, and an already published npm version is not published twice.

## One-time npm setup for the first publish

npm Trusted Publishing can only be configured after a package name exists. For the very first publish, either:

- run `npm login && npm publish --access public` locally once (after `npm ci && npm run verify`), or
- add an `NPM_TOKEN` repository secret (an npm granular or automation token with publish access) and run the Release workflow once.

Then open the package on npmjs.com → **Settings → Trusted publishing** → **GitHub Actions** and add:

- Organization or user: `ParsonByte`
- Repository: `dsh-damping`
- Workflow filename: `release.yml`

After that, delete the `NPM_TOKEN` secret; later releases use OIDC trusted publishing without any long-lived token.

## Cutting a release

1. Update `version` in `package.json`.
2. Add the same version section to `CHANGELOG.md` and `CHANGELOG.en.md` using the existing category headings in order.
3. Commit and push to `main` (or run the Release workflow manually).
4. Confirm the npm package shows the release version with a downloadable tarball, and the GitHub Release has the bilingual notes plus `dsh-damping-<version>.tgz`.

## Installing by name

Once published, users can open **Plugins → Add plugin** in DSH, type `dsh-damping`, install, and enable it — or run:

```sh
dsh plugin --profile <profile> add dsh-damping
```

To also appear in the community catalog used by the plugin market's Discover tab, add `data/plugins/ParsonByte__dsh-damping.yml` to `awesome-dsh-plugin/awesome-dsh-plugin`. That needs the `dsh-plugin` GitHub topic, a repository at least one day old, and an entry such as:

```yaml
url: https://github.com/ParsonByte/dsh-damping
name: ParsonByte/dsh-damping
category: ui
description:
  en: Replaces the composer model selector with a blue-violet stardust reasoning slider, model list, and agent teamwork switch; slider colors, glow, and stardust follow the selected effort.
  zh: 将输入框的模型选择器替换为蓝紫星尘推理滑条、模型列表与智能体团队协作开关；滑条颜色、流光与星尘随推理强度变化。
```

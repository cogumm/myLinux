import { carcaraApi, openExternal } from "../lib/api.js";
import { t } from "../lib/i18n.js";
import type { ViewMeta } from "../lib/types.js";

export function getSobreMeta(): ViewMeta {
  return {
    eyebrow: "myLinux",
    title: t("view.sobre.title"),
    lede: t("view.sobre.lede"),
  };
}

type Fact = { label: string; value: string };

function facts(): Fact[] {
  return [
    { label: t("sobre.fact.product.label"), value: t("sobre.fact.product.value") },
    { label: t("sobre.fact.target.label"), value: t("sobre.fact.target.value") },
    { label: t("sobre.fact.entry.label"), value: t("sobre.fact.entry.value") },
    { label: t("sobre.fact.author.label"), value: t("sobre.fact.author.value") },
    { label: t("sobre.fact.license.label"), value: t("sobre.fact.license.value") },
    { label: t("sobre.fact.repo.label"), value: t("sobre.fact.repo.value") },
  ];
}

type LinkItem = { label: string; href: string };

function links(): LinkItem[] {
  return [
    { label: "Ko-fi", href: "https://ko-fi.com/cogumm" },
    { label: "Telegram", href: "https://t.me/CoGUMm" },
    { label: t("sobre.link.mit"), href: "https://cogumm.mit-license.org/" },
    { label: "GitHub", href: "https://github.com/cogumm/myLinux" },
  ];
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function appendFacts(list: HTMLDListElement, rows: Fact[]): void {
  for (const fact of rows) {
    list.append(el("dt", undefined, fact.label), el("dd", undefined, fact.value));
  }
}

/** Compact identity view — fits stage pane without internal scroll. */
export function renderSobre(): HTMLElement {
  const about = el("div", "about");

  const hero = el("img", "about__hero") as HTMLImageElement;
  hero.src = "assets/logo_moderno_final.png";
  hero.width = 72;
  hero.height = 72;
  hero.alt = t("app.name");

  const lead = el("p", "about__lead", t("sobre.lead"));
  const banner = el("div", "about__banner");
  banner.append(hero, lead);

  const columns = el("div", "about__columns");

  const product = el("section", "about__col");
  const productTitle = el("h3", "about__col-title", t("sobre.section.product"));
  const list = el("dl", "about__facts");
  appendFacts(list, facts());
  product.append(productTitle, list);

  const host = el("section", "about__col");
  const hostTitle = el("h3", "about__col-title", t("sobre.section.host"));
  const health = el("dl", "about__facts about__facts--host");
  health.setAttribute("aria-busy", "true");
  host.append(hostTitle, health);

  columns.append(product, host);

  const note = el("p", "about__note muted", t("sobre.note"));

  const linkRow = el("div", "about__links");
  linkRow.setAttribute("role", "list");
  for (const item of links()) {
    const btn = el("button", "about__link") as HTMLButtonElement;
    btn.type = "button";
    btn.setAttribute("role", "listitem");
    btn.textContent = item.label;
    btn.title = item.href;
    btn.addEventListener("click", () => {
      void openExternal(item.href).then((result) => {
        if (!result.ok) {
          const detail = result.error ?? t("sobre.link.noBrowser");
          btn.title = `${item.href} — ${t("sobre.link.failed")}: ${detail}`;
          try {
            void navigator.clipboard.writeText(item.href);
            btn.textContent = `${item.label} ${t("sobre.link.copied")}`;
            window.setTimeout(() => {
              btn.textContent = item.label;
            }, 1800);
          } catch {
            /* ignore */
          }
        }
      });
    });
    linkRow.append(btn);
  }

  const footer = el("div", "about__footer");
  footer.append(note, linkRow);

  void carcaraApi()
    .getHostInfo?.()
    .then((info) => {
      if (!info) return;
      appendFacts(health, [
        { label: t("host.distro"), value: info.distro },
        { label: t("host.arch"), value: info.arch },
        {
          label: t("host.flatpak"),
          value: info.flatpak ? t("host.yes") : t("host.no"),
        },
        {
          label: t("host.snap"),
          value: info.snap ? t("host.yes") : t("host.no"),
        },
      ]);
      health.removeAttribute("aria-busy");
    })
    .catch(() => {
      health.removeAttribute("aria-busy");
    });

  about.append(banner, columns, footer);
  return about;
}

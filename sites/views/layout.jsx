// Top-level project layout. Extends Apostrophe's outerLayout (a Nunjucks
// template) and accepts these named props from page templates:
//
//   title       string used as the document <title>, overriding the
//               piece/page title. Templates with no page or piece in scope
//               (notFound.jsx) rely on this.
//   bodyClass   string appended to <body class>
//   pageTitle   JSX node rendered in place of the default page-title block
//   breadcrumbs JSX node rendered in place of the default breadcrumb trail
//   main        JSX node providing the page's main content
//
// Extending a Nunjucks template from JSX uses the bridge implemented in
// `jsxRender.js`: each prop becomes a {% block %} override on the
// underlying Nunjucks template.

import locales from './locales.jsx';
import Logo from './logo.jsx';

function defaultTitle(data) {
  const piece = data.piece && data.piece.title;
  const page = data.page && data.page.title;
  return piece || page;
}

function siteTitle(data) {
  return (data.global && data.global.siteTitle) || 'ApostropheCMS Demo';
}

function logoUrls(data, apos) {
  const logoAttachment = apos.image.first(data.global && data.global._siteLogo);
  const logoAttachmentDark = apos.image.first(data.global && data.global._siteLogoDark);
  return {
    logoAttachment,
    logoAttachmentDark,
    logoUrl: logoAttachment && apos.attachment.url(logoAttachment, { size: 'one-third' }),
    logoUrlDark: logoAttachmentDark && apos.attachment.url(logoAttachmentDark, { size: 'one-third' })
  };
}

// The site logo from global settings, used in the header and the footer.
// `fallback` renders when no logo is set. `data-site-logo` and the two URL
// attributes let modules/asset/ui/src/_dark-light-switch.js swap in the dark
// logo.
function SiteLogo({
  data, apos, id, fallback
}) {
  const {
    logoAttachment, logoAttachmentDark, logoUrl, logoUrlDark
  } = logoUrls(data, apos);
  if (!logoAttachment) {
    return fallback;
  }
  return (
    <img
      id={id}
      src={logoUrl}
      alt={data.global && data.global.siteTitle}
      width={apos.attachment.getWidth(logoAttachment) || '100'}
      height={apos.attachment.getHeight(logoAttachment) || '36'}
      data-site-logo
      data-dark-url={logoAttachmentDark ? logoUrlDark : undefined}
      data-light-url={logoUrl}
    />
  );
}

function NavLinks({ data }) {
  const homeSlug = data.home && data.home.slug;
  const pageSlug = data.page && data.page.slug;
  const children = (data.home && data.home._children) || [];
  return (
    <ul>
      <li>
        <a
          className={pageSlug === homeSlug ? 'active' : undefined}
          href={data.home && data.home._url}
        >
          {data.home && data.home.title}
        </a>
      </li>
      {children.map((page) => page.visibility === 'public' && (
        <li>
          <a
            className={pageSlug === page.slug ? 'active' : undefined}
            href={page._url}
          >
            {page.title}
          </a>
        </li>
      ))}
    </ul>
  );
}

function Breadcrumbs({ data }) {
  const ancestors = (data.page && data.page._ancestors) || [];
  if (!ancestors.length) {
    return null;
  }
  return (
    <div className="layout">
      <nav className="breadcrumb">
        {ancestors.map((page) => (
          <a href={page._url}>{page.title}</a>
        ))}
        <a
          className={!data.piece ? 'current-page' : undefined}
          href={data.page && data.page._url}
        >
          {data.page && data.page.title}
        </a>
        {data.piece && (
          <a className="current-page" href={data.piece._url}>{data.piece.title}</a>
        )}
      </nav>
    </div>
  );
}

function PageTitle({ data }) {
  const title = (data.piece && data.piece.title) || (data.page && data.page.title);
  return (
    <div className="page-title-wrapper">
      <h1 className="page-title">{title}</h1>
    </div>
  );
}

// Preload the webfonts so text paints in the real face rather than swapping
// in later (`font-display: swap` otherwise reflows the page mid-render).
//
// The filenames must match what the built CSS actually requests. Vite
// fingerprints the fonts referenced by `@font-face` in `_global.scss`, so the
// source path (`/modules/asset/fonts/poppins.subset.woff2`) is NOT the URL the
// browser asks for (`/assets/poppins.subset-DvBIGq--.woff2`). Preloading the
// source path downloads every font twice and warms nothing.
//
// So read the hashed names back out of the build manifest instead of hardcoding
// them. `entrypoints[].manifest.files.assets` is populated after a successful
// build; in dev it is empty and we emit no preloads, which is correct because
// the Vite dev server serves fonts unhashed.
//
// Note: `currentBuildManifest` is internal to @apostrophecms/asset, not
// documented public API. If a future release reshapes it, this degrades to
// rendering no preload tags rather than breaking the page.
function preloadedFonts(apos) {
  const entrypoints = apos.asset.currentBuildManifest?.entrypoints || [];
  const assets = entrypoints.flatMap((entrypoint) => entrypoint.manifest?.files?.assets || []);
  return [ ...new Set(assets) ].filter((asset) => asset.endsWith('.woff2'));
}

function ExtraHead({ apos }) {
  return (
    <>
      {preloadedFonts(apos).map((font) => (
        <link
          rel="preload"
          href={apos.asset.url(`/${font}`)}
          as="font"
          type="font/woff2"
          crossorigin
        />
      ))}
    </>
  );
}

// `button` and `notice` are the `headerButton` and `siteNotice` global
// fields. Both use the lib/link.js fields, so apos.helper.linkPath() resolves
// them like any other link. Each renders only once it has the text and a
// destination it needs.
function HeaderButton({
  button, apos, Template
}) {
  const path = button && apos.helper.linkPath(button);
  if (!button || !button.linkText || !path) {
    return null;
  }
  return (
    <Template
      templateName="link.jsx"
      label={button.linkText}
      path={path}
      target={button.linkTarget}
      linkClass="button button--primary nav-bar__button"
    />
  );
}

function SiteNotice({
  notice, apos, Template
}) {
  if (!notice || !notice.text) {
    return null;
  }
  const path = apos.helper.linkPath(notice);
  return (
    <div className="site-notice">
      <p>
        {notice.text}
        {path && notice.linkText && (
          <>
            {' '}
            <Template
              templateName="link.jsx"
              label={notice.linkText}
              path={path}
              target={notice.linkTarget}
              linkClass="site-notice__link"
            />
          </>
        )}
      </p>
    </div>
  );
}

function Header({
  data, apos, Template, __t
}) {
  return (
    <header className={(data.global && data.global.headerFullWidth) ? 'header header--full' : 'header'}>
      <div className="nav-bar">
        <h2>
          {/* Locale-aware: a hardcoded "/" sends visitors from /fr or /de to
              the English home page. data.home._url carries the locale prefix. */}
          <a href={(data.home && data.home._url) || '/'}>
            <SiteLogo
              data={data}
              apos={apos}
              id="nav-logo"
              fallback={data.global && data.global.siteTitle}
            />
          </a>
        </h2>
        <nav className="nav" role="navigation">
          <NavLinks data={data} />
        </nav>
        <div className="nav-bar__end">
          {locales(data, apos)}
          <HeaderButton
            button={data.global && data.global.headerButton}
            apos={apos}
            Template={Template}
          />
        </div>
        <button className="nav__mobile-button" data-mobile-trigger aria-controls="mobile-nav">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="lucide lucide-menu-icon lucide-menu"
          >
            <path d="M4 5h16" />
            <path d="M4 12h16" />
            <path d="M4 19h16" />
          </svg>
          <span>{__t('project:menu')}</span>
        </button>
      </div>
    </header>
  );
}

function MobileNav({
  data, apos, Template, __t
}) {
  return (
    <div className="mobile-nav" data-mobile-nav="hidden" aria-hidden="true">
      <button className="mobile-nav__close-trigger" data-mobile-close-trigger>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="lucide lucide-x-icon lucide-x"
        >
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </svg>
        <span>{__t('project:closeMenu')}</span>
      </button>
      <nav id="mobile-nav" className="mobile-nav__nav" role="navigation">
        <NavLinks data={data} />
      </nav>
      <div className="mobile-nav__locales">
        {locales(data, apos)}
      </div>
      <div className="mobile-nav__button">
        <HeaderButton
          button={data.global && data.global.headerButton}
          apos={apos}
          Template={Template}
        />
      </div>
    </div>
  );
}

// One editor-defined footer column: a heading and its links.
function FooterColumn({
  column, apos, Template
}) {
  const links = (column.links || [])
    .map((link) => ({
      link,
      path: apos.helper.linkPath(link)
    }))
    .filter(({ link, path }) => link.linkText && path);
  return (
    <div className="footer__column">
      <h4>{column.heading}</h4>
      {links.length > 0 && (
        <ul>
          {links.map(({ link, path }) => (
            <li>
              <Template
                templateName="link.jsx"
                label={link.linkText}
                path={path}
                target={link.linkTarget}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Footer({
  data, apos, Template, __t
}) {
  const global = data.global || {};
  const home = (data.home && data.home._url) || '/';
  const columns = global.footerColumns || [];
  // The built-in footer is an ApostropheCMS footer as a whole, so it keeps
  // the ApostropheCMS wordmark and its centered layout.
  if (!columns.length) {
    return (
      <footer className="footer">
        <div className="footer__section footer__top">
          <div className="footer__column footer__column--logo">
            <a href={home} className="footer__logo">
              <Logo />
            </a>
          </div>
          <DefaultFooterColumns __t={__t} />
        </div>
      </footer>
    );
  }
  // Once an editor adds columns of their own, the footer becomes the site's:
  // its logo and tagline, the columns, and a copyright line. It leaves out
  // ApostropheCMS links, since the site notice can say it's a demo. With no
  // site logo it shows the site title rather than the ApostropheCMS wordmark.
  const copyright = global.footerCopyright ||
    `© ${new Date().getFullYear()} ${global.siteTitle || ''}`.trim();
  return (
    <footer className="footer footer--site">
      <div className="footer__section footer__top">
        <div className="footer__column footer__column--brand">
          <a href={home} className="footer__logo">
            <SiteLogo data={data} apos={apos} fallback={global.siteTitle} />
          </a>
          {global.footerTagline && (
            <p className="footer__tagline">{global.footerTagline}</p>
          )}
        </div>
        {columns.map((column) => (
          <FooterColumn column={column} apos={apos} Template={Template} />
        ))}
      </div>
      <div className="footer__section footer__bottom">
        <span>{copyright}</span>
      </div>
    </footer>
  );
}

// The footer every site gets until an editor adds columns in Global Settings.
function DefaultFooterColumns({ __t }) {
  return (
    <>
      <div className="footer__column">
        <h4>{__t('project:footerExplore')}</h4>
        <ul>
          <li><a href="http://apostrophecms.com/?utm_source=demo" target="_blank" rel="noopener noreferrer">ApostropheCMS.com</a></li>
          <li><a href="https://docs.apostrophecms.org/?utm_source=demo" target="_blank" rel="noopener noreferrer">ApostropheCMS Docs</a></li>
          <li><a href="https://docs.apostrophecms.org/guide/development-setup.html?utm_source=demo" target="_blank" rel="noopener noreferrer">Getting Started</a></li>
          <li><a href="https://apostrophecms.com/assembly?utm_source=demo" target="_blank" rel="noopener noreferrer">ApostropheCMS Multisite</a></li>
          <li><a href="https://meetings.hubspot.com/tom-boutell/demo-meeting?utm_source=demo" target="_blank" rel="noopener noreferrer">Book a Call</a></li>
        </ul>
      </div>
      <div className="footer__column">
        <h4>{__t('project:footerProduct')}</h4>
        <ul>
          <li><a href="https://apostrophecms.com/extensions?license=pro&utm_source=demo" target="_blank" rel="noopener noreferrer">Pro Feature</a></li>
          <li><a href="https://apostrophecms.com/hosting?utm_source=demo" target="_blank" rel="noopener noreferrer">Hosting</a></li>
          <li><a href="https://apostrophecms.com/blog?category=product-updates&utm_source=demo" target="_blank" rel="noopener noreferrer">Changelog</a></li>
          <li><a href="https://apostrophecms.com/accessibility?utm_source=demo" target="_blank" rel="noopener noreferrer">Accessibility</a></li>
          <li><a href="https://apostrophecms.com/security?utm_source=demo" target="_blank" rel="noopener noreferrer">Security</a></li>
        </ul>
      </div>
      <div className="footer__column">
        <h4>{__t('project:footerSocialMedia')}</h4>
        <ul>
          <li><a href="https://bsky.app/profile/apostrophecms.com" target="_blank" rel="noopener noreferrer">Bluesky</a></li>
          <li><a href="https://x.com/apostrophecms" target="_blank" rel="noopener noreferrer">X / Twitter</a></li>
          <li><a href="https://discord.com/invite/HwntQpADJr" target="_blank" rel="noopener noreferrer">Join the Discord</a></li>
          <li><a href="https://youtube.com/c/apostrophecms" target="_blank" rel="noopener noreferrer">YouTube</a></li>
          <li><a href="https://www.linkedin.com/company/apostrophecms/" target="_blank" rel="noopener noreferrer">LinkedIn</a></li>
        </ul>
      </div>
    </>
  );
}

function ModeSwitch({ __t }) {
  return (
    <div className="mode-switch" data-mode-switch>
      <label htmlFor="light-dark-toggle">
        <span className="sr-only">{__t('project:toggleDarkMode')}</span>
        <input
          className="toggle-checkbox"
          type="checkbox"
          name="light-dark-toggle"
          id="light-dark-toggle"
          role="switch"
          aria-label={__t('project:toggleDarkMode')}
        />
        <div className="toggle-slot">
          <div className="sun-icon-wrapper">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              width="1em"
              height="1em"
              viewBox="0 0 24 24"
              className="sun-icon"
            >
              <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2">
                <circle cx="12" cy="12" r="5" />
                <path d="M12 1v2m0 18v2M4.22 4.22l1.42 1.42m12.72 12.72l1.42 1.42M1 12h2m18 0h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
              </g>
            </svg>
          </div>
          <div className="toggle-button" />
          <div className="moon-icon-wrapper">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              width="1em"
              height="1em"
              viewBox="0 0 24 24"
              className="moon-icon"
            >
              <path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12.79A9 9 0 1 1 11.21 3A7 7 0 0 0 21 12.79" />
            </svg>
          </div>
        </div>
      </label>
    </div>
  );
}

export default function (data, {
  Extend, Template, apos, __t
}) {
  // `data.title` is how a page template overrides the document title — the
  // JSX equivalent of Nunjucks `{% block title %}`.
  const title = data.title || defaultTitle(data);

  if (!title) {
    apos.util.log('Looks like you forgot to override the title block in a template that does not have access to an Apostrophe page or piece.');
  }

  return (
    <Extend
      templateName={data.outerLayout}
      title={title ? `${title} - ${siteTitle(data)}` : siteTitle(data)}
      bodyClass={data.bodyClass || ''}
      extraHead={<ExtraHead apos={apos} />}
      main={
        <>
          <SiteNotice
            notice={data.global && data.global.siteNotice}
            apos={apos}
            Template={Template}
          />
          <Header data={data} apos={apos} Template={Template} __t={__t} />
          <MobileNav data={data} apos={apos} Template={Template} __t={__t} />
          {data.breadcrumbs !== undefined ? data.breadcrumbs : <Breadcrumbs data={data} />}
          {data.pageTitle !== undefined ? data.pageTitle : <PageTitle data={data} />}
          <div className="layout">
            <main>
              {data.main}
            </main>
          </div>
          <Footer data={data} apos={apos} Template={Template} __t={__t} />
        </>
      }
      extraBody={<ModeSwitch __t={__t} />}
    />
  );
}

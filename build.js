/* Affisys Services – static site builder.
   Wraps each src/pages/*.html body in the shared layout (head, SEO, JSON-LD,
   header, breadcrumbs, footer) and writes clean URLs to dist/.
   Usage:  node build.js            (owner-review build, shows [CONFIRM] markers)
           node build.js --publish  (strips all markers and the review banner)   */
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const crypto = require("crypto");
const SRC = path.join(ROOT, "src");
const OUT = path.join(ROOT, "dist");
// --staging: same as --publish (no Confirm tags) but kept out of search engines (staging site affisource.com)
const STAGING = process.argv.includes("--staging");
const PUBLISH = process.argv.includes("--publish") || STAGING;
const NOINDEX_ALL = !PUBLISH || STAGING;

/* ------------------------------------------------------------------ */
/* Site configuration – every value marked TBC in the brief lives here */
/* ------------------------------------------------------------------ */
const SITE = {
  url: "https://www.affisysservices.com",
  name: "Affisys Services",
  legalName: "Affisys Services Private Limited",
  cin: "U70200KA2024PTC194652",
  tagline: "Amplify Your Processes with Simplified Solutions",
  emailSales: "support@affisysservices.com",
  emailCareers: "operations@affisysservices.com",
  whatsapp: "918971448225",
  whatsappDisplay: "+91 89714 48225",
  whatsappText: "Hi Affisys Services, I'd like to ask about your services",
  whatsappCareers: "919900087565",
  whatsappCareersDisplay: "+91 99000 87565",
  phoneMain: "+918042123796", phoneMainDisplay: "+91 80 4212 3796",
  phoneIn: "+918042123796", phoneInDisplay: "+91 80 4212 3796",
  phoneUk: "+447555181863", phoneUkDisplay: "+44 7555 181863",
  // Social profiles: icons and links appear automatically once a value is filled in.
  linkedin: "https://www.linkedin.com/company/affisys/",
  x: "",              // pending: owner will supply the X profile URL
  instagram: "https://www.instagram.com/affisysservices/",
  facebook: "https://www.facebook.com/Affisys/",
  address: {
    line: "Office No. 305, Third Floor, Centenary Building, 306/1, 1st Main Road, Chamrajpet",
    city: "Bengaluru", region: "Karnataka", postcode: "560018", country: "IN", countryName: "India"
  },
  // Runtime config read by main.js
  runtime: {
    gtmId: "",          // e.g. "GTM-XXXXXXX" – loads only after analytics consent
    // Microsoft Bookings page URL for the support@affisysservices.com calendar, e.g.
    // "https://outlook.office365.com/book/AffisysServices@affisysservices.com/". When set, every
    // "Book a Discovery Call" button opens it in a new tab (otherwise they email support@).
    bookingUrl: "https://bookings.cloud.microsoft/bookwithme/user/92c0f463b1034d99be99346adabd9fb4@affisysservices.com/meetingtype/m5TELPk22EKhFwbM_rgHPA2?anonymous&ismsaljsauthenabled&ep=mlink",
    enquiryEndpoint: "/api/form.php", // PHP mailer (src/api/form.php): enquiries go to support@affisysservices.com
    cvEndpoint: "/api/form.php"       // CVs go to operations@affisysservices.com
  }
};
// Director "Contact Affisys" buttons open an email to support@ (owner correction, Dec 2026).
const MAILTO = (subject) => `mailto:${SITE.emailSales}${subject ? "?subject=" + encodeURIComponent(subject) : ""}`;
const ENQUIRY = "/contact-us/#enquiry";
// Where every "Book a Discovery Call" button points
const BOOK = SITE.runtime.bookingUrl || MAILTO("Discovery call request");
const BOOK_ATTR = SITE.runtime.bookingUrl ? ' target="_blank" rel="noopener"' : "";
SITE.waLink = `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(SITE.whatsappText).replace(/'/g, "%27")}`;
SITE.fullAddress = `${SITE.address.line}, ${SITE.address.city}, ${SITE.address.region} ${SITE.address.postcode}, ${SITE.address.countryName}`;

/* ------------------------------------------------------------------ */
/* Icons – one line set, 2px stroke, rounded                           */
/* ------------------------------------------------------------------ */
const P = {
  scale: '<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7a3 3 0 0 0 6 0L5 7zM19 7l-3 7a3 3 0 0 0 6 0l-3-7z"/>',
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-6"/><path d="M16 8h4v4"/>',
  monitor: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/><path d="M7 12l2-2 2 2 3-3"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 9h6v6H9zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2.4.6 4 2.8 4 6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 11l2 2 4-4M9 17h6"/>',
  plug: '<path d="M9 2v6M15 2v6M6 8h12v3a6 6 0 0 1-12 0zM12 17v5"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.5-4.5"/>',
  cloud: '<path d="M7 18a5 5 0 0 1-.6-9.96A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z"/>',
  code: '<path d="M8 6l-6 6 6 6M16 6l6 6-6 6M14 4l-4 16"/>',
  zap: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  headset: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2" y="14" width="5" height="6" rx="2"/><rect x="17" y="14" width="5" height="6" rx="2"/>',
  pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>',
  award: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/>',
  book: '<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  pin: '<path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  refresh: '<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M3 21v-5h5M21 3v5h-5"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 2-1.6L22 7H6"/>',
  stethoscope: '<path d="M6 3v6a5 5 0 0 0 10 0V3"/><path d="M11 14v2a5 5 0 0 0 10 0v-2"/><circle cx="21" cy="12" r="2"/>',
  bank: '<path d="M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 21h18"/>',
  megaphone: '<path d="M3 11v2a1 1 0 0 0 1 1h3l7 5V5L7 10H4a1 1 0 0 0-1 1zM18 8a5 5 0 0 1 0 8"/>',
  layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3L21 2M17 6l3 3M14 9l2 2"/>',
  whatsapp: null, linkedin: null, x: null, instagram: null, facebook: null
};
const BRAND = {
  whatsapp: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5.3-.5c.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.2-.6-.4zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zm8.4-18.2A11.8 11.8 0 0 0 1.7 17.8L0 24l6.3-1.7a11.8 11.8 0 0 0 5.7 1.4A11.8 11.8 0 0 0 20.4 3.6z"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.4 20.5h-3.6v-5.6c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9v5.7H9.4V9h3.4v1.6h.1c.5-.9 1.6-1.8 3.4-1.8 3.6 0 4.3 2.4 4.3 5.5zM5.3 7.4a2.1 2.1 0 1 1 0-4.1 2.1 2.1 0 0 1 0 4.1zM7.1 20.5H3.6V9h3.5zM22.2 0H1.8C.8 0 0 .8 0 1.7v20.6c0 .9.8 1.7 1.8 1.7h20.4c1 0 1.8-.8 1.8-1.7V1.7C24 .8 23.2 0 22.2 0z"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.2 2.3h3.4l-7.4 8.4 8.7 11.5h-6.8l-5.3-7-6.1 7H1.3l7.9-9L.8 2.3h7l4.8 6.4zm-1.2 17.9h1.9L7 4.2H5z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M24 12a12 12 0 1 0-13.9 11.9v-8.4h-3V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z"/></svg>'
};
function svg(name) {
  if (BRAND[name]) return BRAND[name];
  if (!P[name]) throw new Error("Unknown icon: " + name);
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${P[name]}</svg>`;
}
/* The site is light-only (owner request): no theme toggle. */

/* Only socials with a URL filled in are shown anywhere on the site */
const SOCIALS = () => [["linkedin", "LinkedIn"], ["x", "X"], ["facebook", "Facebook"], ["instagram", "Instagram"]]
  .filter(([k]) => SITE[k]).map(([key, name]) => ({ key, name, url: SITE[key] }));
const iconBox = (name, cls = "") => `<span class="icon ${cls}">${svg(name)}</span>`;

/* Brand logos – transparent versions generated from the supplied pic1 (header/footer), pic2 and pic3
   artwork, with the black notches removed (owner correction). */
const IMG = "/assets/img/brand/";
const picture = (name, w, h, cls, alt = "", eager = false) =>
  `<picture class="${cls}"><source srcset="${IMG}${name}.webp" type="image/webp"><img src="${IMG}${name}.png" width="${w}" height="${h}" alt="${alt}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"></picture>`;
const LOGO = picture("logo-stacked", 720, 612, "logo-img", "Affisys Services", true);
const LOGO_FOOTER = picture("logo-stacked", 720, 612, "logo-img", "Affisys Services");
const MARK = (cls, eager = false) => picture("logo-mark", 900, 652, cls, "", eager);
const MARK_SM = cls => picture("logo-mark-sm", 240, 174, cls);

/* ------------------------------------------------------------------ */
/* Navigation & services                                               */
/* ------------------------------------------------------------------ */
const SERVICES = [
  { name: "Conveyancing Support", url: "/services/uk-conveyancing-support/", icon: "home" },
  { name: "Legal Process Outsourcing", url: "/services/legal-process-outsourcing/", icon: "scale" },
  { name: "BPO and KPO", url: "/services/bpo-kpo/", icon: "briefcase" },
  { name: "Digital Marketing and Web Design", url: "/services/digital-marketing-web-design/", icon: "trend" },
  { name: "IT Services and Automation", url: "/services/it-services-automation/", icon: "cpu" }
];

/* ------------------------------------------------------------------ */
/* Pages                                                               */
/* ------------------------------------------------------------------ */
/* No roles are open (brief section 16). To publish a role, add an entry like this and rebuild:
   { slug: "conveyancing-paralegal", title: "Conveyancing Paralegal", dept: "lpo", deptName: "LPO",
     location: "Bengaluru", exp: "1 to 4 years", summary: "Two-line summary of the role." }
   dept is one of: lpo, bpo, digital, it. Each role gets its own page with JobPosting schema. */
const JOBS = [];

const PAGES = [
  { file: "home", url: "/", title: "Affisys Services | Your Global Outsourcing Partner",
    description: "Your global outsourcing partner for conveyancing support, legal and business process outsourcing, digital marketing and IT services. Book a discovery call.", nav: "home" },
  { file: "about", url: "/about-us/", title: "About Affisys Services | Your Outsourcing Partner",
    description: "Meet the team behind Affisys Services: our mission, approach and the quality and security standards we work to.", nav: "about", crumbs: [["About Us"]] },
  { file: "services", url: "/services/", title: "Our Services | LPO, BPO/KPO, Digital and IT | Affisys",
    description: "Legal, business, digital and IT outsourcing under one roof. Dedicated specialists working to your procedures. Book a discovery call.", nav: "services", crumbs: [["Our Services"]] },
  { file: "uk-conveyancing-support", url: "/services/uk-conveyancing-support/", title: "Outsourced Conveyancing Support for Law Firms | Affisys",
    description: "Dedicated conveyancing support from file opening to post-completion, inside your case management system. Legal advice stays with your solicitors.", nav: "services", service: "Conveyancing Support",
    crumbs: [["Our Services", "/services/"], ["Conveyancing Support"]] },
  { file: "legal-process-outsourcing", url: "/services/legal-process-outsourcing/", title: "Legal Process Outsourcing (LPO) for Law Firms | Affisys",
    description: "Paralegal and legal administration support for law firms worldwide, delivered within your systems and SOPs. Book a discovery call.", nav: "services", service: "Legal Process Outsourcing",
    crumbs: [["Our Services", "/services/"], ["Legal Process Outsourcing"]] },
  { file: "bpo-kpo", url: "/services/bpo-kpo/", title: "BPO and KPO Services | Back-Office Outsourcing | Affisys",
    description: "Accounting, HR, customer support, data and research outsourcing delivered to your SOPs with assured quality. Book a discovery call.", nav: "services", service: "BPO and KPO Services",
    crumbs: [["Our Services", "/services/"], ["BPO and KPO"]] },
  { file: "digital-marketing-web-design", url: "/services/digital-marketing-web-design/", title: "Website Design and Digital Marketing Services | Affisys",
    description: "Modern, fast websites and data-driven marketing for law firms, B2B businesses and growing brands worldwide. Book a discovery call.", nav: "services", service: "Website Design and Digital Marketing",
    crumbs: [["Our Services", "/services/"], ["Digital Marketing and Web Design"]] },
  { file: "it-services-automation", url: "/services/it-services-automation/", title: "IT Services and Automation | Cloud, M365, RPA | Affisys",
    description: "Reliable software development, proactive managed IT, cloud and Microsoft 365 migrations and intelligent workflow automation for growing businesses worldwide.", nav: "services", service: "IT Services and Automation",
    crumbs: [["Our Services", "/services/"], ["IT Services and Automation"]] },
  { file: "careers", url: "/careers/", title: "Careers at Affisys Services | Jobs in Bengaluru",
    description: "Join a growing Bengaluru team delivering legal, business, digital and IT services for our global clients.", nav: "careers", crumbs: [["Careers"]] },
  { file: "contact", url: "/contact-us/", title: "Contact Affisys Services | Book a Discovery Call",
    description: "Book a 20-minute discovery call or send an enquiry. We reply within one business day.", nav: "contact", crumbs: [["Contact Us"]] },
  { file: "thank-you", url: "/thank-you/", title: "Thank You | Affisys Services", description: "Thank you for contacting Affisys Services.", noindex: true, bodyAttr: " data-thank-you", crumbs: [["Thank You"]] },
  { file: "careers-thank-you", url: "/careers/thank-you/", title: "Application Received | Affisys Services", description: "Thank you for applying to Affisys Services.", noindex: true, bodyAttr: " data-thank-you", crumbs: [["Careers", "/careers/"], ["Thank You"]] },
  { file: "privacy-policy", url: "/privacy-policy/", title: "Privacy Policy | Affisys Services", description: "How Affisys Services collects, uses and protects personal data.", crumbs: [["Privacy Policy"]] },
  { file: "terms-of-use", url: "/terms-of-use/", title: "Terms of Use | Affisys Services", description: "Terms governing the use of the Affisys Services website.", crumbs: [["Terms of Use"]] },
  { file: "data-security-policy", url: "/data-security-policy/", title: "Data Security Policy | Affisys Services", description: "How Affisys Services protects the confidentiality, integrity and availability of client and company data.", crumbs: [["Data Security Policy"]] },
  { file: "cyber-security-policy", url: "/cyber-security-policy/", title: "Cyber Security Policy | Affisys Services", description: "How Affisys Services protects its IT systems, networks and applications against cyber threats.", crumbs: [["Cyber Security Policy"]] },
  { file: "404", url: "/404.html", title: "Page Not Found | Affisys Services", description: "The page you were looking for could not be found.", noindex: true, outFile: "404.html" }
];

/* ------------------------------------------------------------------ */
/* Reusable blocks                                                     */
/* ------------------------------------------------------------------ */
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const tbc = note => PUBLISH ? "" : `<span class="tbc" tabindex="0" title="${esc(note || "Owner to confirm before publishing")}">Confirm</span>`;

const bookBtn = (label = "Book a Discovery Call", cls = "btn btn--primary", cta = "hero", arrow = true) =>
  `<a class="${cls}" href="${BOOK}"${BOOK_ATTR} data-cta="${cta}" data-book>${label}${arrow ? " " + svg("arrow") : ""}</a>`;

const ctas = (secondaryLabel, secondaryHref, label = "hero") => `<div class="btn-row">
  ${bookBtn("Book a Discovery Call", "btn btn--primary", label)}
  <a class="btn btn--secondary" href="${secondaryHref || ENQUIRY}" data-cta="${label}-secondary">${secondaryLabel || "Send an Enquiry"}</a>
</div>`;

const banner = (h2, text, btn = "Book a Discovery Call") => `<section class="cta-wrap" aria-labelledby="cta-${slug(h2)}">
  <div class="container">
    <div class="cta-card reveal">
      ${MARK_SM("cta-mark")}
      <div class="cta-copy">
        <span class="eyebrow">20-minute discovery call</span>
        <h2 id="cta-${slug(h2)}">${h2}</h2>
        <p>${text}</p>
      </div>
      <div class="cta-actions">
        ${bookBtn(btn, "btn btn--primary", "banner")}
        <a class="btn btn--secondary" href="${ENQUIRY}" data-cta="banner-secondary">Send an Enquiry</a>
      </div>
    </div>
  </div>
</section>`;

const COMPLIANCE_TEXT = "Affisys Services works as an administrative and paralegal support partner under the direct supervision of your qualified legal practitioners. Tasks are taught to us by your firm and documented in your Standard Operating Procedures (SOPs). Reserved legal activities, formal legal advice, court appearances and client account authorisations remain solely with your regulated firm. Affisys Services is not a law firm and does not give legal advice.";
const compliance = () => `<aside class="compliance" aria-labelledby="compliance-h"><h2 id="compliance-h">Compliance statement</h2><p>${COMPLIANCE_TEXT}</p></aside>`;

const TM = `<p class="tm-note">All product names are trademarks of their respective owners. Affisys Services is not affiliated with them.</p>`;

const steps = () => `<ol class="stepper">
  <li><span class="when">Day 1</span><h3>Discovery and scope alignment</h3><p>We listen to your challenges, identify tasks suited to delegation and align on your software stack.</p></li>
  <li><span class="when">Days 2 to 3</span><h3>Tailored proposal and NDA</h3><p>You receive a clear proposal with role profiles and pricing, backed by a mutual NDA to protect your workflows.</p></li>
  <li><span class="when">Typically 7 to 14 business days</span><h3>Task training, SOP set-up and launch</h3><p>Your team trains us on your templates and rules, we document everything as a step-by-step SOP and start live work with daily quality checks.</p></li>
</ol>`;

/* Hero artwork: the AS mark on a glass panel with rings and four floating value cards (animated) */
const HERO_CARDS = [
  ["award", "Domain Expertise", "Skilled professionals across diverse business functions."],
  ["checkCircle", "Quality You Can Trust", "Structured reviews, consistent standards and accountability."],
  ["sliders", "Flexible Delivery", "Dedicated teams, project-based support and scalable solutions."],
  ["globe", "Global Collaboration", "India-based delivery with global business-hours overlap."]
];
const heroArt = () => `<div class="hero-stage" aria-hidden="true">
  <div class="hero-glow"></div>
  <div class="hero-ring hero-ring--1"></div>
  <div class="hero-ring hero-ring--2"><span class="orbit-dot"></span></div>
  <div class="hero-glass">${MARK("hero-logo", true)}</div>
  ${HERO_CARDS.map((c, i) => `<div class="float-card fc-${i + 1}">${svg(c[0])}<span><strong>${c[1]}</strong>${c[2]}</span></div>`).join("\n  ")}
</div>`;

/* Section artwork: animated brand panel. The page icon sits in the centre and a set of
   related icons float around it (owner request: animate inner heroes with service icons). */
const ORBITS = {
  services: [["home", "Conveyancing"], ["scale", "LPO"], ["briefcase", "BPO and KPO"], ["trend", "Digital"], ["cpu", "IT"]],
  // Each service page floats its own sub-services (owner correction, Dec 2026)
  conveyancing: [["users", "Onboarding"], ["file", "Pre-Completion"], ["key", "Completion Support"], ["checkCircle", "Post-Completion"]],
  lpo: [["briefcase", "Employment Law"], ["globe", "Immigration Law"], ["edit", "Wills and Probate"], ["heart", "Family and Matrimonial"], ["award", "Intellectual Property"]],
  bpo: [["bank", "Finance and Accounting"], ["headset", "Customer Service"], ["users", "HR Services"], ["database", "Data Management"], ["cart", "Supply Chain"]],
  digital: [["layout", "Website Design"], ["search", "SEO and AI Search"], ["target", "B2B Lead Generation"], ["chat", "Social Media Marketing"], ["megaphone", "Digital Marketing"]],
  contact: [["mail", "Email us"], ["phone", "Call us"], ["whatsapp", "WhatsApp"], ["calendar", "Book a call"]],
  it: [["zap", "AI and Robotics"], ["code", "Software Development"], ["cloud", "Cloud Migration"], ["headset", "IT Support &amp; Helpdesk"], ["shield", "Cybersecurity"]],
  about: [["plug", "Plug and Play"], ["layers", "Quality Assurance"], ["shield", "Security and compliance by design"], ["globe", "Cross-time-zone agility"]],
  careers: [["globe", "Global exposure"], ["book", "Training"], ["trend", "Progression"], ["users", "One team"]]
};
const art = (icon, set) => {
  const chips = ORBITS[set] || [];
  return `<div class="art${chips.length ? " art--orbit art--n" + chips.length : ""}" aria-hidden="true">
  <div class="art-grid"></div>
  ${MARK_SM("art-mark")}
  <span class="art-ring art-ring--1"></span><span class="art-ring art-ring--2"></span>
  <span class="art-icon">${svg(icon)}</span>
  ${chips.map((c, i) => `<span class="art-chip art-chip--${i + 1}">${svg(c[0])}<em>${c[1]}</em></span>`).join("\n  ")}
</div>`;
};

function slug(s) { return String(s).toLowerCase().replace(/<[^>]+>/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40); }

/* Token expansion inside page files */
function expand(html) {
  return html
    // first, so it can sit inside other tokens: {{ctas:Label|{{mailto:Subject}}}}
    .replace(/\{\{mailto(?::([^}]*))?\}\}/g, (_, subj) => MAILTO(subj))
    .replace(/\{\{icon:([a-zA-Z]+)(?::([a-z\-]+))?\}\}/g, (_, n, c) => iconBox(n, c ? c.split("-").map(x => "icon--" + x).join(" ") : ""))
    .replace(/\{\{svg:([a-zA-Z]+)\}\}/g, (_, n) => svg(n))
    .replace(/\{\{tbc(?::([^}]*))?\}\}/g, (_, n) => tbc(n))
    .replace(/\{\{ctas(?::([^|}]*)\|([^}]*))?\}\}/g, (_, l, h) => ctas(l, h))
    .replace(/\{\{banner:([^|]*)\|([^|}]*)(?:\|([^}]*))?\}\}/g, (_, h, t, b) => banner(h, t, b || undefined))
    .replace(/\{\{compliance\}\}/g, compliance)
    .replace(/\{\{tm\}\}/g, TM)
    .replace(/\{\{steps\}\}/g, steps)
    .replace(/\{\{heroart\}\}/g, heroArt)
    .replace(/\{\{art:([a-zA-Z]+)(?::([a-z]+))?\}\}/g, (_, n, set) => art(n, set))
    .replace(/\{\{bookbtn(?::([^}]*))?\}\}/g, (_, l) => bookBtn(l || undefined))
    .replace(/\{\{socials\}\}/g, () => `<div class="socials socials--light">${SOCIALS().map(s => `<a href="${s.url}" rel="noopener" target="_blank" aria-label="Affisys Services on ${s.name} (opens in a new tab)">${BRAND[s.key]}</a>`).join("")}</div>`)
    .replace(/\{\{booklink\}\}/g, () => `href="${BOOK}"${BOOK_ATTR} data-book`)
    .replace(/\{\{site:([a-zA-Z]+)\}\}/g, (_, k) => SITE[k])
    .replace(/\{\{jobs\}\}/g, jobCards)
    .replace(/\{\{cvform\}\}/g, () => cvForm());
}

function jobCards() {
  if (!JOBS.length) return "";
  return JOBS.map(j => `<article class="card job" data-dept="${j.dept}">
  <div>
    <h3><a href="/careers/${j.slug}/">${j.title}</a></h3>
    <ul class="job-meta"><li>${svg("briefcase")}${j.deptName}</li><li>${svg("pin")}${j.location}</li><li>${svg("clock")}${j.exp}</li></ul>
    <p>${j.summary}</p>
  </div>
  <a class="btn btn--primary btn--sm" href="/careers/${j.slug}/#apply">Apply Now<span class="visually-hidden">: ${j.title}</span></a>
</article>`).join("\n");
}

/* ------------------------------------------------------------------ */
/* Structured data                                                     */
/* ------------------------------------------------------------------ */
const ORG_ID = SITE.url + "/#organization";
function schemaFor(page, faqs) {
  const graph = [];
  if (page.url === "/") {
    graph.push({
      "@type": "Organization", "@id": ORG_ID, name: SITE.name, legalName: SITE.legalName, url: SITE.url + "/",
      logo: SITE.url + "/assets/img/brand/logo-horizontal.png",
      identifier: { "@type": "PropertyValue", propertyID: "CIN", value: SITE.cin },
      ...(SOCIALS().length ? { sameAs: SOCIALS().map(s => s.url) } : {}),
      contactPoint: [{ "@type": "ContactPoint", contactType: "sales", email: SITE.emailSales, telephone: SITE.phoneUk, availableLanguage: ["en-GB"] }]
    });
    graph.push({ "@type": "WebSite", "@id": SITE.url + "/#website", url: SITE.url + "/", name: SITE.name, inLanguage: "en-GB", publisher: { "@id": ORG_ID } });
    graph.push({
      "@type": "ProfessionalService", "@id": SITE.url + "/#localbusiness", name: SITE.name, url: SITE.url + "/", image: SITE.url + "/assets/img/brand/logo-horizontal.png",
      telephone: SITE.phoneMain, email: SITE.emailSales,
      address: { "@type": "PostalAddress", streetAddress: SITE.address.line, addressLocality: SITE.address.city, addressRegion: SITE.address.region, postalCode: SITE.address.postcode, addressCountry: SITE.address.country },
      openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "09:00", closes: "18:00" }],
      parentOrganization: { "@id": ORG_ID }
    });
  }
  if (page.service) {
    graph.push({ "@type": "Service", name: page.service, serviceType: page.service, description: page.description, provider: { "@id": ORG_ID }, url: SITE.url + page.url });
  }
  if (page.crumbs) {
    const items = [["Home", "/"], ...page.crumbs.map(c => [c[0], c[1] || page.url])];
    graph.push({ "@type": "BreadcrumbList", itemListElement: items.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c[0], item: SITE.url + c[1] })) });
  }
  if (faqs.length) {
    graph.push({ "@type": "FAQPage", mainEntity: faqs.map(f => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) });
  }
  if (page.job) {
    const j = page.job;
    graph.push({
      "@type": "JobPosting", title: j.title, description: `<p>${j.summary}</p>`, datePosted: "2026-11-23", validThrough: "2027-01-31T23:59",
      employmentType: "FULL_TIME", hiringOrganization: { "@type": "Organization", name: SITE.name, sameAs: SITE.url, logo: SITE.url + "/assets/img/brand/logo-horizontal.png" },
      jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", streetAddress: SITE.address.line, addressLocality: SITE.address.city, addressRegion: SITE.address.region, postalCode: SITE.address.postcode, addressCountry: SITE.address.country } },
      experienceRequirements: j.exp, industry: j.deptName
    });
  }
  return graph.length ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph })}</script>` : "";
}

/* Pull FAQ Q&A pairs out of rendered HTML for FAQPage schema */
function extractFaqs(html) {
  const out = [];
  const re = /<details class="faq"[^>]*>\s*<summary>([\s\S]*?)<\/summary>\s*<div class="panel">([\s\S]*?)<\/div>\s*<\/details>/g;
  let m;
  while ((m = re.exec(html))) {
    const clean = s => s.replace(/<span class="tbc"[\s\S]*?<\/span>/g, "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    out.push({ q: clean(m[1]), a: clean(m[2]) });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */
function header(page) {
  const cur = n => page.nav === n ? ' aria-current="page"' : "";
  const subCur = u => page.url === u ? ' aria-current="page"' : "";
  return `<a class="skip-link" href="#main">Skip to content</a>
${PUBLISH ? "" : `<div class="review-banner" role="note">Owner review build: yellow <strong>Confirm</strong> tags mark statements that need sign-off before launch (brief section 6). <button type="button" data-toggle-tbc>Hide markers</button></div>`}
<header class="site-header">
  <div class="container header-inner">
    <a class="logo" href="/" title="Affisys Services home">${LOGO}</a>
    <nav class="primary-nav" aria-label="Main">
      <ul>
        <li><a href="/"${cur("home")}>Home</a></li>
        <li><a href="/about-us/"${cur("about")}>About Us</a></li>
        <li>
          <a class="nav-toggle-sub" href="/services/" aria-haspopup="true" aria-expanded="false" aria-controls="subnav-services"${page.nav === "services" ? ' data-current="true"' : ""}>Services ${svg("chevron")}</a>
          <ul class="subnav" id="subnav-services">
            <li><a class="subnav-all" href="/services/"${subCur("/services/")}>All Services</a></li>
            ${SERVICES.map(s => `<li><a href="${s.url}"${subCur(s.url)}>${s.name}</a></li>`).join("\n            ")}
          </ul>
        </li>
        <li><a href="/careers/"${cur("careers")}>Careers</a></li>
        <li><a href="/contact-us/"${cur("contact")}>Contact Us</a></li>
      </ul>
    </nav>
    <div class="header-actions">
      ${bookBtn("Book a Discovery Call", "btn btn--primary btn--sm header-cta", "header", false)}
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="mobile-nav" aria-label="Open menu">${svg("menu")}</button>
    </div>
  </div>
  <nav class="mobile-nav" id="mobile-nav" aria-label="Mobile">
    <div class="container">
      <ul>
        <li><a href="/">Home</a></li>
        <li><a href="/about-us/">About Us</a></li>
        <li><a class="mobile-nav-label" href="/services/">Our Services</a></li>
        ${SERVICES.map(s => `<li class="sub"><a href="${s.url}">${s.name}</a></li>`).join("\n        ")}
        <li><a href="/careers/">Careers</a></li>
        <li><a href="/contact-us/">Contact Us</a></li>
      </ul>
      ${bookBtn("Book a Discovery Call", "btn btn--primary", "header", false)}
    </div>
  </nav>
</header>`;
}

/* Breadcrumbs sit inside the page hero (top-left) so the dark hero runs edge to edge */
function withCrumbs(page, body) {
  const crumbs = breadcrumbs(page);
  if (!crumbs) return body;
  const marker = '<section class="hero hero--inner">';
  return body.includes(marker) ? body.replace(marker, marker + "\n" + crumbs) : crumbs + "\n" + body;
}

function breadcrumbs(page) {
  if (!page.crumbs) return "";
  const items = [["Home", "/"], ...page.crumbs];
  return `<nav class="breadcrumbs" aria-label="Breadcrumb"><div class="container"><ol>
  ${items.map((c, i) => i === items.length - 1 ? `<li><span aria-current="page">${c[0]}</span></li>` : `<li><a href="${c[1]}">${c[0]}</a></li>`).join("\n  ")}
</ol></div></nav>`;
}

function footer() {
  const socials = SOCIALS();
  return `<footer class="site-footer">
  <div class="container">
    <div class="footer-top">
      <div class="footer-brand">
        <a class="logo" href="/" title="Affisys Services home">${LOGO_FOOTER}</a>
        <p class="footer-tagline">${SITE.tagline}</p>
      </div>
      <div>
        <h2>Company</h2>
        <ul>
          <li><a href="/about-us/">About Us</a></li>
          <li><a href="/careers/">Careers</a></li>
          <li><a href="/contact-us/">Contact Us</a></li>
        </ul>
      </div>
      <div>
        <h2><a href="/services/">Our Services</a></h2>
        <ul>${SERVICES.map(s => `<li><a href="${s.url}">${s.name}</a></li>`).join("")}</ul>
      </div>
      <div>
        <h2>Contact</h2>
        <ul class="footer-contact">
          <li><span>Email:</span> <a href="mailto:${SITE.emailSales}">${SITE.emailSales}</a></li>
          <li><span>UK:</span> <a href="tel:${SITE.phoneUk}">${SITE.phoneUkDisplay}</a></li>
          <li><span>IN:</span> <a href="tel:${SITE.phoneIn}">${SITE.phoneInDisplay}</a></li>
          <li><span>WhatsApp:</span> <a href="${SITE.waLink}" rel="noopener" target="_blank">${SITE.whatsappDisplay}</a></li>
        </ul>
      </div>
      <details class="footer-policies">
        <summary><h2>Policies</h2>${svg("chevron")}</summary>
        <ul>
          <li><a href="/privacy-policy/">Privacy Policy</a></li>
          <li><a href="/terms-of-use/">Terms of Use</a></li>
          <li><a href="/data-security-policy/">Data Security Policy</a></li>
          <li><a href="/cyber-security-policy/">Cyber Security Policy</a></li>
          <li><button type="button" class="link-btn" data-open-cookies>Cookie settings</button></li>
        </ul>
      </details>
      ${socials.length ? `<div>
        <h2>Follow Us</h2>
        <div class="socials">${socials.map(s => `<a href="${s.url}" rel="noopener" target="_blank" aria-label="Affisys Services on ${s.name} (opens in a new tab)">${BRAND[s.key]}</a>`).join("")}</div>
      </div>` : ""}
    </div>
    <div class="footer-legal">
      <p>&copy; ${new Date().getFullYear()} ${SITE.legalName} (CIN ${SITE.cin}). All rights reserved.</p>
    </div>
  </div>
</footer>
<nav class="mobile-bar" aria-label="Quick actions">
  <a href="tel:${SITE.phoneMain}">${svg("phone")}Call</a>
  <a href="${SITE.waLink}" rel="noopener" target="_blank">${BRAND.whatsapp}WhatsApp</a>
  <a class="is-primary" href="${BOOK}"${BOOK_ATTR} data-cta="mobile-bar">${svg("calendar")}Book</a>
</nav>
<a class="wa-float" href="${SITE.waLink}" rel="noopener" target="_blank" aria-label="Message Affisys Services on WhatsApp (opens in a new tab)">${BRAND.whatsapp}</a>
<div class="cookie-banner" id="cookie-banner" role="dialog" aria-labelledby="cookie-h" aria-describedby="cookie-d" hidden>
  <h2 id="cookie-h">Your cookie choices</h2>
  <p id="cookie-d">We use essential cookies to run this site. With your permission we also use analytics and marketing cookies to understand how the site is used. See our <a href="/privacy-policy/">Privacy Policy</a>.</p>
  <div class="cookie-prefs" hidden>
    <label class="choice"><input type="checkbox" checked disabled> Essential (always on)</label>
    <label class="choice"><input type="checkbox" id="consent-analytics"> Analytics (Google Analytics 4)</label>
    <label class="choice"><input type="checkbox" id="consent-marketing"> Marketing</label>
  </div>
  <div class="cookie-actions">
    <button type="button" class="btn btn--secondary" data-cookie="reject">Reject</button>
    <button type="button" class="btn btn--secondary" data-cookie="manage">Manage</button>
    <button type="button" class="btn btn--secondary" data-cookie="accept">Accept</button>
  </div>
</div>`;
}

/* Version stamp on CSS/JS URLs: the host caches them for 7 days, so each change gets a new URL */
const ver = rel => crypto.createHash("md5").update(fs.readFileSync(path.join(SRC, rel))).digest("hex").slice(0, 8);
const V = { main: ver("assets/css/main.css"), polish: ver("assets/css/polish.css"), js: ver("assets/js/main.js") };

function layout(page, body) {
  const canonical = SITE.url + (page.url === "/404.html" ? "/" : page.url);
  const faqs = extractFaqs(body);
  return `<!doctype html>
<html lang="en-GB" class="no-js" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
${page.noindex || NOINDEX_ALL ? '<meta name="robots" content="noindex, nofollow">' : ""}
${page.url === "/404.html" ? "" : `<link rel="canonical" href="${canonical}">`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE.url}/assets/img/brand/og-image.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:locale" content="en_GB">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#FFFFFF">
<meta name="color-scheme" content="light">
<link rel="icon" href="/assets/img/brand/favicon.ico" sizes="any"><link rel="icon" href="/assets/img/brand/favicon-32.png" type="image/png" sizes="32x32"><link rel="apple-touch-icon" href="/assets/img/brand/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/manrope-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css?v=${V.main}">
<link rel="stylesheet" href="/assets/css/polish.css?v=${V.polish}">
<script>window.AFFISYS_CONFIG=${JSON.stringify(SITE.runtime)};</script>
${schemaFor(page, faqs)}
</head>
<body${page.bodyAttr || ""}>
${header(page)}
<main id="main" tabindex="-1">
${withCrumbs(page, body)}
</main>
${footer()}
<script src="/assets/js/main.js?v=${V.js}" defer></script>
</body>
</html>
`;
}

/* ------------------------------------------------------------------ */
/* Job detail pages (generated)                                        */
/* ------------------------------------------------------------------ */
function jobBody(j) {
  return `<section class="hero hero--inner">
  <div class="container">
    <span class="eyebrow">${j.deptName} &middot; Open position</span>
    <h1>${j.title}</h1>
    <ul class="job-meta" style="font-size:16px;margin-top:16px">
      <li>${svg("briefcase")}${j.deptName}</li><li>${svg("pin")}${j.location}</li><li>${svg("clock")}${j.exp} experience</li>
    </ul>
    <p class="lead">${j.summary}</p>
    <div class="btn-row"><a class="btn btn--primary" href="#apply">Apply Now ${svg("arrow")}</a><a class="btn btn--secondary" href="/careers/#openings">See all roles</a></div>
  </div>
</section>
<section class="section">
  <div class="container split" style="align-items:start">
    <div>
      <h2>About the role</h2>
      <p class="answer">${j.summary}</p>
      <p>You will work to documented client Standard Operating Procedures (SOPs), with training and mentoring from experienced team leads and a maker-checker review on every deliverable.</p>
      <p class="muted">Full responsibilities, requirements, working pattern and salary information will be added by the hiring team.${tbc("Supply full job description, shift pattern, salary range decision and closing date.")}</p>
      <h3>Our hiring process</h3>
      <ol>
        <li>Application review</li>
        <li>Initial HR and communication screen (15 to 20 minutes)</li>
        <li>Domain and practical assessment</li>
        <li>Final leadership interview and offer</li>
      </ol>
    </div>
    <div id="apply">${cvForm(j.title)}</div>
  </div>
</section>`;
}

function cvForm(role) {
  return `<form class="form-card" data-validate data-event="cv_submitted" data-success="/careers/thank-you/" data-endpoint-key="cvEndpoint" novalidate enctype="multipart/form-data" method="post" aria-labelledby="cv-form-h">
  <h2 id="cv-form-h" style="font-size:24px">${role ? "Apply for this role" : "Submit your CV"}</h2>
  <input type="hidden" name="form_type" value="cv">
  <input type="hidden" name="role" value="${esc(role || "General application")}">
  <div class="hp-field" aria-hidden="true"><label for="cv-website">Leave this empty</label><input id="cv-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>
  <input type="hidden" name="page_url"><input type="hidden" name="timestamp">
  <div class="form-grid">
    <div class="field"><label for="cv-name">Full name <span class="req" aria-hidden="true">*</span></label><input id="cv-name" name="name" type="text" autocomplete="name" required><p class="field-error" aria-live="polite"></p></div>
    <div class="field"><label for="cv-email">Email <span class="req" aria-hidden="true">*</span></label><input id="cv-email" name="email" type="email" autocomplete="email" required><p class="field-error" aria-live="polite"></p></div>
    <div class="field"><label for="cv-phone">Phone <span class="opt">(optional)</span></label><input id="cv-phone" name="phone" type="tel" autocomplete="tel"><p class="field-error" aria-live="polite"></p></div>
    <div class="field"><label for="cv-dept">Department</label>
      <select id="cv-dept" name="department"><option>Conveyancing Support</option><option>Legal Process Outsourcing</option><option>BPO and KPO</option><option>Digital Marketing and Web Design</option><option>IT Services and Automation</option><option>Not sure / general application</option></select></div>
    <div class="field full"><label for="cv-file">CV <span class="req" aria-hidden="true">*</span></label><input id="cv-file" name="cv" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" required aria-describedby="cv-file-hint"><p class="field-hint" id="cv-file-hint">PDF or DOCX, 5 MB maximum.</p><p class="field-error" aria-live="polite"></p></div>
    <div class="field full"><label for="cv-msg">Anything you would like to add? <span class="opt">(optional)</span></label><textarea id="cv-msg" name="message"></textarea></div>
  </div>
  <p class="form-privacy">We use your details only to assess your application and keep your CV for up to 12 months${tbc("CV retention period not stated in the brief; confirm. Equal opportunities statement: wording to follow if the owner wants one.")}, as set out in our <a href="/privacy-policy/">Privacy Policy</a>.</p>
  <button class="btn btn--primary" type="submit" data-label="Submit Application">Submit Application</button>
  <p class="form-status" role="status" aria-live="polite"></p>
  <p class="field-hint">Prefer email? Send your CV to <a href="mailto:${SITE.emailCareers}">${SITE.emailCareers}</a> or message our careers team on WhatsApp at <a href="https://wa.me/${SITE.whatsappCareers}" rel="noopener" target="_blank">${SITE.whatsappCareersDisplay}</a>.</p>
</form>`;
}

/* ------------------------------------------------------------------ */
/* Build                                                               */
/* ------------------------------------------------------------------ */
function write(rel, content) {
  const f = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, content);
}
function copyDir(from, to) {
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    e.isDirectory() ? copyDir(a, b) : fs.copyFileSync(a, b);
  }
}

fs.rmSync(OUT, { recursive: true, force: true });
copyDir(path.join(SRC, "assets"), path.join(OUT, "assets"));
copyDir(path.join(SRC, "api"), path.join(OUT, "api")); // PHP form mailer (runs on Hostinger)
// Self-hosted fonts (brief 3: self-host WOFF2, no Google request before consent)
fs.mkdirSync(path.join(OUT, "assets/fonts"), { recursive: true });
fs.copyFileSync(path.join(ROOT, "node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2"), path.join(OUT, "assets/fonts/manrope-latin-wght-normal.woff2"));
fs.copyFileSync(path.join(ROOT, "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2"), path.join(OUT, "assets/fonts/inter-latin-wght-normal.woff2"));
// Logo, favicons and OG image are static files in src/assets/img/brand (generated from pic1/pic2/pic3)

const built = [];
for (const page of PAGES) {
  const raw = fs.readFileSync(path.join(SRC, "pages", page.file + ".html"), "utf8");
  const body = expand(raw);
  const leftover = body.match(/\{\{[^}]+\}\}/);
  if (leftover) throw new Error(`Unexpanded token in ${page.file}: ${leftover[0]}`);
  write(page.outFile || path.join(page.url, "index.html"), layout(page, body));
  built.push(page);
}
for (const j of JOBS) {
  const page = { url: `/careers/${j.slug}/`, title: `${j.title} | Careers at Affisys`.slice(0, 60), description: `${j.summary}`.slice(0, 155), nav: "careers",
    crumbs: [["Careers", "/careers/"], [j.title]], job: j };
  write(path.join(page.url, "index.html"), layout(page, jobBody(j)));
  built.push(page);
}

const indexable = built.filter(p => !p.noindex);
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexable.map(p => `  <url><loc>${SITE.url}${p.url}</loc></url>`).join("\n")}
</urlset>
`);
write("robots.txt", !NOINDEX_ALL ? `User-agent: *\nAllow: /\nDisallow: /thank-you/\n\nSitemap: ${SITE.url}/sitemap.xml\n` : `# Review build – keep staging out of search\nUser-agent: *\nDisallow: /\n`);

console.log(`Built ${built.length} pages to dist/ (${STAGING ? "staging: no Confirm tags, noindex" : PUBLISH ? "publish" : "owner-review"} mode)`);

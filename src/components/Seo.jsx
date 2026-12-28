import { useEffect } from "react";
import { Helmet } from "react-helmet-async";

export const SITE_URL = "https://noahseeger.de";
export const SITE_NAME = "Noah Seeger";
export const HOME_TITLE = "Noah Seeger · Portfolio, iOS apps and notes";
export const DEFAULT_DESCRIPTION = "Portfolio of Noah Seeger, Mobile Media student at HdM Stuttgart. iOS apps like PicSwipe, Quanta and Birthday Calendar, plus notes on homelabbing, 3D printing and software.";

const HOME_URL = `${SITE_URL}/`;
const LOCALES = { de: "de_DE", en: "en_US" };

// One description of the person, reused by every page through the same @id.
const PERSON = {
  "@type": "Person",
  "@id": `${HOME_URL}#person`,
  name: SITE_NAME,
  url: HOME_URL,
  image: `${SITE_URL}/og/home.jpg`,
  description: "Mobile Media student at HdM Stuttgart who builds iOS apps like PicSwipe, Quanta and Birthday Calendar.",
  affiliation: {
    "@type": "CollegeOrUniversity",
    name: "Hochschule der Medien Stuttgart",
    alternateName: "HdM Stuttgart",
    url: "https://www.hdm-stuttgart.de/",
  },
  sameAs: [
    "https://github.com/NoahSeeger",
    "https://www.linkedin.com/in/noahseeger/",
    "https://x.com/thenoahsee",
    "https://apps.apple.com/us/developer/noah-seeger/id1830979732",
  ],
};

const WEBSITE = {
  "@type": "WebSite",
  "@id": `${HOME_URL}#website`,
  name: SITE_NAME,
  alternateName: "noahseeger.de",
  url: HOME_URL,
  inLanguage: ["en", "de"],
  publisher: { "@id": PERSON["@id"] },
};

function absoluteUrl(path = "/") {
  return new URL(path, HOME_URL).toString();
}

export function buildSchema({ title, description, canonical, type, image, article, lang }) {
  const page = { "@id": canonical, url: canonical, name: title, description, inLanguage: lang, isPartOf: { "@id": WEBSITE["@id"] } };
  let main;
  if (type === "article") {
    main = {
      "@type": "BlogPosting",
      "@id": `${canonical}#article`,
      headline: title,
      description,
      inLanguage: lang,
      url: canonical,
      mainEntityOfPage: canonical,
      isPartOf: { "@id": WEBSITE["@id"] },
      author: { "@id": PERSON["@id"] },
      publisher: { "@id": PERSON["@id"] },
      ...(image ? { image: absoluteUrl(image) } : {}),
      ...(article?.publishedTime ? { datePublished: article.publishedTime } : {}),
      ...(article?.publishedTime ? { dateModified: article.modifiedTime ?? article.publishedTime } : {}),
    };
  } else if (type === "profile") {
    main = { "@type": "ProfilePage", ...page, mainEntity: { "@id": PERSON["@id"] } };
  } else {
    main = { "@type": "CollectionPage", ...page, author: { "@id": PERSON["@id"] } };
  }
  return { "@context": "https://schema.org", "@graph": [main, WEBSITE, PERSON] };
}

export default function Seo({
  title = SITE_NAME,
  description = DEFAULT_DESCRIPTION,
  path = "/",
  image,
  type = "website",
  lang = "en",
  noindex = false,
  article,
}) {
  const canonical = absoluteUrl(path);
  const fullTitle = path === "/" ? HOME_TITLE : `${title} · ${SITE_NAME}`;
  const schema = buildSchema({ title: path === "/" ? HOME_TITLE : title, description, canonical, type, image, article, lang });
  const largeImage = image && type === "article";

  useEffect(() => {
    document.title = fullTitle;
    document.documentElement.lang = lang;
  }, [fullTitle, lang]);

  return (
    <Helmet>
      {/* In the browser the effect updates the existing title element instead. */}
      {import.meta.env.SSR && <title>{fullTitle}</title>}
      <meta name="description" content={description} />
      <meta name="author" content={SITE_NAME} />
      {!noindex && <link rel="canonical" href={canonical} />}
      <meta name="robots" content={noindex ? "noindex,follow" : "index,follow,max-image-preview:large"} />
      <meta property="og:type" content={type} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonical} />
      <meta property="og:locale" content={LOCALES[lang]} />
      {image && <meta property="og:image" content={absoluteUrl(image)} />}
      <meta name="twitter:card" content={largeImage ? "summary_large_image" : "summary"} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      {image && <meta name="twitter:image" content={absoluteUrl(image)} />}
      {type === "article" && article?.publishedTime && <meta property="article:published_time" content={article.publishedTime} />}
      {type === "article" && article?.modifiedTime && <meta property="article:modified_time" content={article.modifiedTime} />}
      {!noindex && <script type="application/ld+json">{JSON.stringify(schema).replace(/</g, "\\u003c")}</script>}
    </Helmet>
  );
}

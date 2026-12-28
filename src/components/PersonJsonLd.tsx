import { aboutFacts } from "@/data/about";
import { socialLinks } from "@/data/socials";
import { resolveSiteUrl } from "@/lib/site-url.mjs";

export function PersonJsonLd({ url = resolveSiteUrl().href }: { url?: string }) {
  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: aboutFacts.name,
    url,
    jobTitle: "Software engineer and AI researcher",
    description: aboutFacts.summary,
    worksFor: {
      "@type": "Organization",
      name: aboutFacts.studioName,
      url: "https://www.defendresolutions.com/",
    },
    sameAs: socialLinks.map((link) => link.href),
  };

  return (
    <script type="application/ld+json">
      {JSON.stringify(person).replace(/</g, "\\u003c")}
    </script>
  );
}

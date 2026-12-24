import { useEffect } from "react";

const SITE_URL = (process.env.REACT_APP_SITE_URL || "https://conceptualstudies.in").replace(/\/$/, "");
const BRAND = "Conceptual Studies";

export default function SEO({ title, description, path = "/", schema, image }) {
    const schemaJson = JSON.stringify(schema);

    useEffect(() => {
        const fullTitle = title ? `${title} | ${BRAND}` : `${BRAND} — Strong Concepts. Confident Results.`;
        document.title = fullTitle;

        const setMeta = (name, content, isProperty = false) => {
            if (!content) return;
            const attr = isProperty ? "property" : "name";
            let tag = document.querySelector(`meta[${attr}="${name}"]`);
            if (!tag) {
                tag = document.createElement("meta");
                tag.setAttribute(attr, name);
                document.head.appendChild(tag);
            }
            tag.setAttribute("content", content);
        };

        const desc = description || "Premium online commerce coaching across India by Komal Sejwal — Accountancy, Economics, Business Studies, Crash Courses and CUET preparation for Class 11 and Class 12.";
        const canonicalUrl = `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
        setMeta("description", desc);
        setMeta("og:title", fullTitle, true);
        setMeta("og:description", desc, true);
        setMeta("og:type", "website", true);
        setMeta("og:url", canonicalUrl, true);
        setMeta("og:site_name", BRAND, true);
        setMeta("twitter:card", "summary_large_image");
        setMeta("twitter:title", fullTitle);
        setMeta("twitter:description", desc);
        if (image) {
            const absoluteImage = image.startsWith("http") ? image : `${SITE_URL}${image.startsWith("/") ? image : `/${image}`}`;
            setMeta("og:image", absoluteImage, true);
            setMeta("twitter:image", absoluteImage);
        }

        let canonical = document.querySelector('link[rel="canonical"]');
        if (!canonical) {
            canonical = document.createElement("link");
            canonical.setAttribute("rel", "canonical");
            document.head.appendChild(canonical);
        }
        canonical.setAttribute("href", canonicalUrl);

        const existing = document.getElementById("page-schema");
        if (existing) existing.remove();
        if (schema) {
            const script = document.createElement("script");
            script.type = "application/ld+json";
            script.id = "page-schema";
            script.text = schemaJson;
            document.head.appendChild(script);
        }
    }, [title, description, path, image, schemaJson]);

    return null;
}

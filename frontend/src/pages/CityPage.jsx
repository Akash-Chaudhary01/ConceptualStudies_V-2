import { useParams, Navigate } from "react-router-dom";
import SEO from "../components/SEO";
import { PageHero, Breadcrumbs, CTABanner } from "./SubjectPage";
import DemoForm from "../components/DemoForm";
import { CITIES, SUBJECTS, WHY_US } from "../lib/content";
import { CheckCircle2, MapPin } from "lucide-react";

export default function CityPage() {
    const { city } = useParams();
    const data = CITIES.find((item) => item.slug === city);
    if (!data) return <Navigate to="/" replace />;

    const schema = {
        "@context": "https://schema.org",
        "@type": "Service",
        "name": `Online Commerce coaching for students in ${data.name}`,
        "serviceType": "Live online Commerce coaching",
        "provider": {
            "@type": "EducationalOrganization",
            "name": "Conceptual Studies",
            "url": "https://conceptualstudies.in",
        },
        "areaServed": { "@type": "City", "name": data.name },
        "description": `Live online Accountancy, Economics and Business Studies coaching for Class 11, Class 12 and CUET students in ${data.name}.`,
    };

    return (
        <>
            <SEO
                title={`Online Commerce Coaching in ${data.name} | Conceptual Studies`}
                description={`Live online Commerce coaching in ${data.name} for Class 11, Class 12 and CUET. Learn Accountancy, Economics and Business Studies with Komal Sejwal.`}
                path={`/cities/${data.slug}`}
                schema={schema}
            />
            <PageHero
                kicker={`${data.region} · Live online classes`}
                title={`Online Commerce Coaching in ${data.name}`}
                subtitle={`Accountancy, Economics and Business Studies for Class 11, Class 12 and CUET students in ${data.focus}.`}
            />
            <Breadcrumbs items={[{ to: "/", label: "Home" }, { label: data.name }]} />

            <section className="max-w-7xl mx-auto px-5 md:px-8 lg:px-12 py-16 md:py-20">
                <div className="grid lg:grid-cols-3 gap-10 lg:gap-14">
                    <div className="lg:col-span-2 prose-editorial">
                        <h2>Commerce coaching for students across {data.name}</h2>
                        <p>{data.localIntro || `Students in ${data.name} can join live online Commerce classes from home. Conceptual Studies teaches Accountancy, Economics and Business Studies for Class 11, Class 12 and CUET aspirants.`}</p>

                        <h3>Learning support for {data.name} students</h3>
                        <p>{data.localNeeds || "Classes combine concept explanation, worked examples, board-oriented practice, revision and regular doubt support."}</p>

                        <h3>How online classes work</h3>
                        <p>Students attend live interactive classes online. This is an online coaching service area, not a local classroom or branch. Conceptual Studies has its physical office in Faridabad, Haryana; students in {data.name} attend remotely.</p>
                        <ul>
                            <li>Live online classes for Accountancy, Economics and Business Studies</li>
                            <li>Board-focused practice for CBSE, ISC, HBSE and major State Boards</li>
                            <li>CUET Commerce preparation with objective practice</li>
                            <li>Class recordings for revision and catch-up</li>
                            <li>Regular assessments, feedback and doubt-clearing support</li>
                        </ul>

                        <h3>Discuss a study plan with Komal Sejwal</h3>
                        <p>{data.localSupport || "Book a free demo to discuss the student's current level, subject priorities and learning goals before deciding whether to enrol."}</p>

                        <h3>Subjects available</h3>
                        <ul>
                            {SUBJECTS.map((subject) => (
                                <li key={subject.slug}><strong>{subject.title}</strong> — {subject.summary}</li>
                            ))}
                        </ul>
                    </div>

                    <aside className="space-y-6 lg:sticky lg:top-24 h-fit">
                        <div className="bg-white border border-[#0F2744]/10 rounded-sm p-6">
                            <div className="flex items-center gap-2 text-xs tracking-[0.2em] uppercase text-[#D4A93A] font-semibold mb-3">
                                <MapPin className="w-3.5 h-3.5" /> Online service area · {data.name}
                            </div>
                            <h3 className="font-serif text-xl text-[#0F2744] mb-4">What students can expect</h3>
                            <ul className="space-y-2">
                                {WHY_US.slice(0, 5).map((item) => (
                                    <li key={item.title} className="flex items-start gap-2 text-sm">
                                        <CheckCircle2 className="w-4 h-4 text-[#D4A93A] mt-0.5 shrink-0" />
                                        <span className="text-[#0F2744] font-medium">{item.title}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <DemoForm compact />
                    </aside>
                </div>
            </section>

            <CTABanner text={`Looking for online Commerce coaching in ${data.name}? Start with a free demo.`} />
        </>
    );
}

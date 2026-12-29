import { useState } from "react";
import { Calculator, RotateCcw } from "lucide-react";

const SUBJECTS = [
    { key: "accountancy", label: "Accountancy", weight: 0.4 },
    { key: "economics", label: "Economics", weight: 0.3 },
    { key: "businessStudies", label: "Business Studies", weight: 0.3 },
];

function bandLabel(score) {
    if (score >= 90) return { label: "Strong current position", desc: "Your entered marks indicate a strong weighted baseline. Continue practising board-style questions and reviewing mistakes." };
    if (score >= 75) return { label: "Good progress", desc: "Your weighted baseline is encouraging. Use topic-wise practice and regular feedback to identify where marks can improve." };
    if (score >= 60) return { label: "Developing foundation", desc: "Review the topics where your marks are lower, strengthen core concepts and track progress through timed practice." };
    return { label: "Foundation needs attention", desc: "Start by identifying concept gaps in each subject, then build consistency with guided practice and revision." };
}

export default function ScorePredictor() {
    const [scores, setScores] = useState({ accountancy: 75, economics: 75, businessStudies: 75 });
    const [confidence, setConfidence] = useState("moderate");
    const [submitted, setSubmitted] = useState(false);

    const weightedScore = Math.round(SUBJECTS.reduce((sum, subject) => sum + scores[subject.key] * subject.weight, 0));
    const band = bandLabel(weightedScore);
    const reset = () => {
        setScores({ accountancy: 75, economics: 75, businessStudies: 75 });
        setConfidence("moderate");
        setSubmitted(false);
    };

    return (
        <section data-testid="score-predictor" className="bg-white py-20 md:py-24 border-y border-[#0F2744]/10">
            <div className="max-w-5xl mx-auto px-5 md:px-8 lg:px-12">
                <div className="grid md:grid-cols-2 gap-10 lg:gap-16 items-start">
                    <div>
                        <div className="text-xs tracking-[0.2em] uppercase text-[#D4A93A] font-semibold mb-3">Free Study Tool</div>
                        <h2 className="font-serif text-3xl md:text-4xl text-[#0F2744] leading-tight">Calculate your weighted Commerce score</h2>
                        <p className="mt-3 text-[#4A5568] leading-relaxed">Enter your current marks out of 100 in each subject. The tool calculates a weighted snapshot using the subject weights shown below; it does not forecast future board marks.</p>

                        <div className="mt-6 space-y-5">
                            {SUBJECTS.map((subject) => (
                                <div key={subject.key}>
                                    <div className="flex justify-between mb-1.5">
                                        <label htmlFor={`predictor-${subject.key}`} className="text-xs tracking-[0.18em] uppercase text-[#4A5568] font-semibold">{subject.label} ({subject.weight * 100}%)</label>
                                        <span className="text-sm text-[#0F2744] font-semibold">{scores[subject.key]}/100</span>
                                    </div>
                                    <input
                                        id={`predictor-${subject.key}`}
                                        type="range"
                                        min={0}
                                        max={100}
                                        step={1}
                                        value={scores[subject.key]}
                                        onChange={(event) => setScores({ ...scores, [subject.key]: Number(event.target.value) })}
                                        aria-label={`${subject.label} current marks out of 100`}
                                        aria-valuetext={`${scores[subject.key]} out of 100`}
                                        data-testid={`predictor-${subject.key}`}
                                        className="w-full accent-[#D4A93A]"
                                    />
                                </div>
                            ))}

                            <div>
                                <label className="text-xs tracking-[0.18em] uppercase text-[#4A5568] font-semibold">How confident do you currently feel?</label>
                                <div className="mt-2 grid grid-cols-3 gap-2">
                                    {["low", "moderate", "high"].map((level) => (
                                        <button
                                            key={level}
                                            type="button"
                                            onClick={() => setConfidence(level)}
                                            aria-pressed={confidence === level}
                                            data-testid={`predictor-conf-${level}`}
                                            className={`text-xs uppercase tracking-[0.12em] font-semibold py-2.5 rounded-sm border transition ${
                                                confidence === level
                                                    ? "bg-[#0F2744] text-white border-[#0F2744]"
                                                    : "bg-white text-[#4A5568] border-[#0F2744]/15 hover:border-[#0F2744]/40"
                                            }`}
                                        >
                                            {level}
                                        </button>
                                    ))}
                                </div>
                                <p className="mt-2 text-xs text-[#4A5568]">Confidence is a self-assessment only. It does not add marks or change the calculation.</p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSubmitted(true)}
                                data-testid="predictor-calc"
                                className="w-full bg-[#0F2744] text-white hover:bg-[#1E4F8C] transition rounded-sm py-3 text-sm font-medium flex items-center justify-center gap-2"
                            >
                                <Calculator className="w-4 h-4" /> Calculate Weighted Score
                            </button>
                        </div>
                    </div>

                    <div className="bg-gradient-to-br from-[#0F2744] to-[#1E4F8C] text-white rounded-sm p-6 md:p-10 relative overflow-hidden">
                        <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-[#D4A93A]/15 blur-2xl" />
                        <div className="relative">
                            <div className="text-xs tracking-[0.2em] uppercase text-[#D4A93A] font-semibold">{submitted ? "Your weighted current score" : "Example weighted score"}</div>
                            <div className="mt-3 font-serif text-6xl sm:text-7xl md:text-8xl leading-none">{weightedScore}<span className="text-2xl text-white/60">/100</span></div>
                            <div className="mt-2 text-sm text-white/70">Weighted baseline from your entered marks</div>

                            <div className="mt-8 border-t border-white/15 pt-5">
                                <div className="text-[10px] tracking-[0.25em] uppercase text-[#D4A93A] font-semibold">Current score band</div>
                                <div className="mt-1 font-serif text-2xl">{band.label}</div>
                                <p className="mt-2 text-sm text-white/80 leading-relaxed">{band.desc}</p>
                                <p className="mt-3 text-xs text-white/65">Your confidence selection: {confidence}. This is not used as a scoring multiplier.</p>
                            </div>

                            <div className="mt-5 rounded-sm border border-white/15 bg-white/5 p-4">
                                <div className="text-xs font-semibold uppercase tracking-[0.15em] text-[#D4A93A]">How the score is calculated</div>
                                <p className="mt-2 text-sm text-white/80 leading-relaxed">Accountancy × 40% + Economics × 30% + Business Studies × 30%. The weights total 100%.</p>
                                <p className="mt-2 text-xs text-white/65 leading-relaxed">This is an illustrative weighted calculation based on the marks you enter, not a statistically validated prediction or a promise of future results.</p>
                            </div>

                            <a href="/contact" data-testid="predictor-cta" className="mt-6 inline-flex items-center gap-2 bg-[#D4A93A] text-[#0F2744] font-semibold hover:bg-[#c2982f] transition rounded-sm px-6 py-3 text-sm">
                                Book a Free Demo
                            </a>
                            <button type="button" onClick={reset} className="mt-3 ml-3 text-xs text-white/60 hover:text-white inline-flex items-center gap-1" data-testid="predictor-reset"><RotateCcw className="w-3 h-3" /> Reset</button>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import SEO from "../components/SEO";
import { useAuth } from "../lib/auth";
import api from "../lib/api";
import { Loader2, LogOut, Trash2, Mail, Phone, MapPin, Plus, Pencil, X, Save } from "lucide-react";

const TABS = ["Leads", "Blog Posts", "Reviews"];
const EMPTY_POST = {
    slug: "",
    title: "",
    excerpt: "",
    content: "",
    category: "Accountancy",
    cover_image: "",
    read_time: "5 min read",
    meta_title: "",
    meta_description: "",
    published: false,
    author: "Komal Sejwal",
};

function slugify(value) {
    return value.toLowerCase().trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-");
}

export default function AdminDashboard() {
    const { user, loading: authLoading, logout } = useAuth();
    const [tab, setTab] = useState("Leads");
    const [leads, setLeads] = useState([]);
    const [posts, setPosts] = useState([]);
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [editingPost, setEditingPost] = useState(null);
    const [postEditorOpen, setPostEditorOpen] = useState(false);
    const [postForm, setPostForm] = useState(EMPTY_POST);
    const [savingPost, setSavingPost] = useState(false);
    const [postError, setPostError] = useState("");
    const [postSuccess, setPostSuccess] = useState("");
    const [reviewFormOpen, setReviewFormOpen] = useState(false);
    const [reviewForm, setReviewForm] = useState({ name: "", rating: 5, text: "", role: "", source: "Website" });
    const [savingReview, setSavingReview] = useState(false);
    const [reviewError, setReviewError] = useState("");

    const refresh = async () => {
        setLoading(true);
        try {
            const [l, p, r] = await Promise.all([
                api.get("/leads"),
                api.get("/blog?published_only=false"),
                api.get("/reviews"),
            ]);
            setLeads(l.data);
            setPosts(p.data);
            setReviews(r.data);
        } catch {
            // Authentication failures are handled by the auth guard.
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user && user.role === "admin") refresh();
    }, [user]);

    if (authLoading) return <div className="grid place-items-center h-screen text-[#4A5568]">Loading...</div>;
    if (!user || user.role !== "admin") return <Navigate to="/admin/login" replace />;

    const deleteLead = async (id) => {
        if (!window.confirm("Delete this lead?")) return;
        await api.delete(`/leads/${id}`);
        refresh();
    };
    const deletePost = async (id) => {
        if (!window.confirm("Delete this post?")) return;
        await api.delete(`/blog/${id}`);
        refresh();
    };
    const deleteReview = async (id) => {
        if (!window.confirm("Delete this review?")) return;
        await api.delete(`/reviews/${id}`);
        refresh();
    };

    const openNewPost = () => {
        setPostEditorOpen(true);
        setEditingPost(null);
        setPostForm(EMPTY_POST);
        setPostError("");
        setPostSuccess("");
    };

    const openEditPost = (post) => {
        setPostEditorOpen(true);
        setEditingPost(post.id);
        setPostForm({ ...EMPTY_POST, ...post });
        setPostError("");
        setPostSuccess("");
    };

    const closePostEditor = () => {
        setPostEditorOpen(false);
        setEditingPost(null);
        setPostForm(EMPTY_POST);
        setPostError("");
    };

    const updatePostField = (field, value) => {
        setPostForm((current) => ({
            ...current,
            [field]: value,
            ...(field === "title" && !editingPost && !current.slug ? { slug: slugify(value) } : {}),
        }));
    };

    const saveReview = async (event) => {
        event.preventDefault();
        setSavingReview(true);
        setReviewError("");
        try {
            await api.post("/reviews", {
                ...reviewForm,
                name: reviewForm.name.trim(),
                text: reviewForm.text.trim(),
                role: reviewForm.role.trim(),
                rating: Number(reviewForm.rating),
            });
            setReviewForm({ name: "", rating: 5, text: "", role: "", source: "Website" });
            setReviewFormOpen(false);
            await refresh();
        } catch (err) {
            const detail = err?.response?.data?.detail;
            setReviewError(typeof detail === "string" ? detail : "Could not save the review. Please try again.");
        } finally {
            setSavingReview(false);
        }
    };

    const savePost = async (event) => {
        event.preventDefault();
        setSavingPost(true);
        setPostError("");
        setPostSuccess("");
        const payload = {
            ...postForm,
            slug: slugify(postForm.slug || postForm.title),
            title: postForm.title.trim(),
            excerpt: postForm.excerpt.trim(),
            content: postForm.content,
            category: postForm.category.trim(),
            cover_image: postForm.cover_image.trim(),
            meta_title: postForm.meta_title.trim(),
            meta_description: postForm.meta_description.trim(),
        };
        try {
            if (editingPost) {
                await api.put(`/blog/${editingPost}`, payload);
                setPostSuccess("Blog post updated successfully.");
            } else {
                await api.post("/blog", payload);
                setPostSuccess("Blog post created successfully.");
            }
            await refresh();
            setPostEditorOpen(false);
            setEditingPost(null);
            setPostForm(EMPTY_POST);
        } catch (err) {
            const detail = err?.response?.data?.detail;
            setPostError(typeof detail === "string" ? detail : "Could not save the blog post. Please check your connection and try again.");
        } finally {
            setSavingPost(false);
        }
    };

    return (
        <>
            <SEO title="Admin Dashboard" path="/admin" />
            <div className="bg-[#FAFAFC] min-h-screen">
                <div className="max-w-7xl mx-auto px-5 md:px-8 lg:px-12 py-10">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <div className="text-xs tracking-[0.2em] uppercase text-[#D4A93A] font-semibold">Conceptual Studies</div>
                            <h1 className="font-serif text-3xl md:text-4xl text-[#0F2744]">Admin Dashboard</h1>
                            <p className="text-sm text-[#4A5568] mt-1">Welcome, {user.name}</p>
                        </div>
                        <button onClick={logout} data-testid="admin-logout" className="flex items-center gap-2 text-sm text-[#0F2744] border border-[#0F2744]/15 rounded-sm px-4 py-2 hover:bg-[#0F2744] hover:text-white transition">
                            <LogOut className="w-4 h-4" /> Logout
                        </button>
                    </div>

                    <div className="grid grid-cols-3 gap-4 mb-8">
                        <Stat label="Total Leads" value={leads.length} />
                        <Stat label="Blog Posts" value={posts.length} />
                        <Stat label="Reviews" value={reviews.length} />
                    </div>

                    <div className="flex gap-1 border-b border-[#0F2744]/10 mb-6">
                        {TABS.map((t) => (
                            <button
                                key={t}
                                data-testid={`admin-tab-${t.toLowerCase().replace(/\s+/g, "-")}`}
                                onClick={() => setTab(t)}
                                className={`px-5 py-3 text-sm font-medium border-b-2 transition ${
                                    tab === t ? "border-[#D4A93A] text-[#0F2744]" : "border-transparent text-[#4A5568] hover:text-[#0F2744]"
                                }`}
                            >
                                {t}
                            </button>
                        ))}
                    </div>

                    {loading ? (
                        <div className="text-center py-12 text-[#4A5568]"><Loader2 className="w-5 h-5 animate-spin inline" /></div>
                    ) : (
                        <>
                            {tab === "Leads" && (
                                <div className="grid gap-4">
                                    {leads.length === 0 ? <Empty>No leads yet.</Empty> : leads.map((l) => (
                                        <div key={l.id} data-testid={`admin-lead-${l.id}`} className="bg-white border border-[#0F2744]/8 rounded-sm p-5">
                                            <div className="flex items-start justify-between gap-4">
                                                <div>
                                                    <div className="flex items-center gap-3 mb-1">
                                                        <h3 className="font-serif text-xl text-[#0F2744]">{l.student_name}</h3>
                                                        <span className="text-[10px] tracking-[0.15em] uppercase bg-[#D4A93A]/15 text-[#B68E2C] px-2 py-0.5 rounded-sm font-semibold">{l.status || "new"}</span>
                                                    </div>
                                                    <div className="flex flex-wrap gap-4 text-xs text-[#4A5568] mb-2">
                                                        <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{l.phone}</span>
                                                        {l.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{l.email}</span>}
                                                        <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{l.city}</span>
                                                    </div>
                                                    <div className="text-sm text-[#0F2744]"><strong>{l.student_class}</strong> · {l.board} · {l.subject}</div>
                                                    {l.message && <p className="text-sm text-[#4A5568] mt-2 italic">"{l.message}"</p>}
                                                    <div className="text-[11px] text-[#4A5568] mt-2">{new Date(l.created_at).toLocaleString()}</div>
                                                </div>
                                                <button onClick={() => deleteLead(l.id)} data-testid={`admin-delete-lead-${l.id}`} className="text-red-600 hover:bg-red-50 rounded-sm p-2"><Trash2 className="w-4 h-4" /></button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {tab === "Blog Posts" && (
                                <div className="grid gap-5">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div>
                                            <h2 className="font-serif text-2xl text-[#0F2744]">Manage blog posts</h2>
                                            <p className="text-sm text-[#4A5568] mt-1">Create, edit, save drafts and publish articles.</p>
                                        </div>
                                        <button onClick={openNewPost} className="inline-flex items-center gap-2 bg-[#0F2744] text-white px-4 py-2.5 text-sm rounded-sm hover:bg-[#1E4F8C]">
                                            <Plus className="w-4 h-4" /> New blog post
                                        </button>
                                    </div>

                                    {postEditorOpen && (
                                        <form onSubmit={savePost} className="bg-white border border-[#0F2744]/15 rounded-sm p-5 md:p-7 space-y-4" data-testid="admin-blog-editor">
                                            <div className="flex items-center justify-between gap-3">
                                                <h3 className="font-serif text-2xl text-[#0F2744]">{editingPost ? "Edit blog post" : "New blog post"}</h3>
                                                <button type="button" onClick={closePostEditor} className="p-2 text-[#4A5568] hover:bg-gray-100 rounded-sm" aria-label="Close editor"><X className="w-5 h-5" /></button>
                                            </div>
                                            <div className="grid md:grid-cols-2 gap-4">
                                                <Field label="Title" required><input required value={postForm.title} onChange={(e) => updatePostField("title", e.target.value)} className={inputClass} /></Field>
                                                <Field label="URL slug" required><input required value={postForm.slug} onChange={(e) => updatePostField("slug", e.target.value)} className={inputClass} placeholder="example-blog-title" /></Field>
                                                <Field label="Category" required><input required value={postForm.category} onChange={(e) => updatePostField("category", e.target.value)} className={inputClass} /></Field>
                                                <Field label="Read time"><input value={postForm.read_time} onChange={(e) => updatePostField("read_time", e.target.value)} className={inputClass} /></Field>
                                                <Field label="Cover image URL" wide><input type="url" value={postForm.cover_image} onChange={(e) => updatePostField("cover_image", e.target.value)} className={inputClass} placeholder="https://..." /></Field>
                                                <Field label="Author"><input value={postForm.author} onChange={(e) => updatePostField("author", e.target.value)} className={inputClass} /></Field>
                                            </div>
                                            <Field label="Excerpt" required><textarea required rows={3} value={postForm.excerpt} onChange={(e) => updatePostField("excerpt", e.target.value)} className={inputClass} /></Field>
                                            <Field label="Article content (Markdown supported)" required><textarea required rows={16} value={postForm.content} onChange={(e) => updatePostField("content", e.target.value)} className={inputClass + " font-mono text-sm"} placeholder="# Article heading&#10;&#10;Write your article here..." /></Field>
                                            <div className="border-t border-[#0F2744]/10 pt-4 space-y-4">
                                                <h4 className="text-sm font-semibold text-[#0F2744]">SEO settings</h4>
                                                <Field label="Meta title"><input value={postForm.meta_title} onChange={(e) => updatePostField("meta_title", e.target.value)} className={inputClass} /></Field>
                                                <Field label="Meta description"><textarea rows={2} value={postForm.meta_description} onChange={(e) => updatePostField("meta_description", e.target.value)} className={inputClass} /></Field>
                                            </div>
                                            <label className="flex items-center gap-2 text-sm text-[#0F2744]">
                                                <input type="checkbox" checked={Boolean(postForm.published)} onChange={(e) => updatePostField("published", e.target.checked)} className="accent-[#0F2744]" />
                                                Publish this post (leave unchecked to save as draft)
                                            </label>
                                            {postError && <p role="alert" className="text-sm text-red-600">{postError}</p>}
                                            {postSuccess && <p role="status" className="text-sm text-green-700">{postSuccess}</p>}
                                            <div className="flex flex-wrap gap-3">
                                                <button type="submit" disabled={savingPost} className="inline-flex items-center gap-2 bg-[#0F2744] text-white px-5 py-3 text-sm rounded-sm disabled:opacity-60">
                                                    {savingPost ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                                    {savingPost ? "Saving..." : "Save blog post"}
                                                </button>
                                                <button type="button" onClick={closePostEditor} className="border border-[#0F2744]/20 text-[#0F2744] px-5 py-3 text-sm rounded-sm">Cancel</button>
                                            </div>
                                        </form>
                                    )}

                                    {posts.length === 0 ? <Empty>No blog posts yet. Select “New blog post” to create one.</Empty> : posts.map((p) => (
                                        <div key={p.id} data-testid={`admin-post-${p.id}`} className="bg-white border border-[#0F2744]/8 rounded-sm p-5 flex items-start justify-between gap-4">
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2 text-[10px] tracking-[0.2em] uppercase text-[#D4A93A] font-semibold mb-1">
                                                    <span>{p.category}</span>
                                                    <span className={p.published ? "text-green-700" : "text-amber-700"}>{p.published ? "Published" : "Draft"}</span>
                                                </div>
                                                <h3 className="font-serif text-xl text-[#0F2744]">{p.title}</h3>
                                                <p className="text-sm text-[#4A5568] mt-1 line-clamp-2">{p.excerpt}</p>
                                                <div className="text-[11px] text-[#4A5568] mt-2">{p.read_time} · {p.created_at ? new Date(p.created_at).toLocaleDateString() : ""}</div>
                                            </div>
                                            <div className="flex items-center gap-1 shrink-0">
                                                <button onClick={() => openEditPost(p)} aria-label={`Edit ${p.title}`} className="text-[#0F2744] hover:bg-blue-50 rounded-sm p-2"><Pencil className="w-4 h-4" /></button>
                                                <button onClick={() => deletePost(p.id)} data-testid={`admin-delete-post-${p.id}`} aria-label={`Delete ${p.title}`} className="text-red-600 hover:bg-red-50 rounded-sm p-2"><Trash2 className="w-4 h-4" /></button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {tab === "Reviews" && (
                                <div className="grid gap-4">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div>
                                            <h2 className="font-serif text-2xl text-[#0F2744]">Manage reviews</h2>
                                            <p className="text-sm text-[#4A5568] mt-1">Add a testimonial and display it on your website.</p>
                                        </div>
                                        <button onClick={() => { setReviewFormOpen((open) => !open); setReviewError(""); }} className="inline-flex items-center gap-2 bg-[#0F2744] text-white px-4 py-2.5 text-sm rounded-sm hover:bg-[#1E4F8C]">
                                            {reviewFormOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                                            {reviewFormOpen ? "Close form" : "Add review"}
                                        </button>
                                    </div>

                                    {reviewFormOpen && (
                                        <form onSubmit={saveReview} data-testid="admin-review-editor" className="bg-white border border-[#0F2744]/15 rounded-sm p-5 md:p-7 space-y-4">
                                            <h3 className="font-serif text-2xl text-[#0F2744]">Add a review</h3>
                                            <div className="grid md:grid-cols-2 gap-4">
                                                <Field label="Reviewer name" required><input required maxLength={100} value={reviewForm.name} onChange={(e) => setReviewForm((v) => ({ ...v, name: e.target.value }))} className={inputClass} /></Field>
                                                <Field label="Rating" required>
                                                    <select required value={reviewForm.rating} onChange={(e) => setReviewForm((v) => ({ ...v, rating: Number(e.target.value) }))} className={inputClass}>
                                                        {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} / 5 stars</option>)}
                                                    </select>
                                                </Field>
                                                <Field label="Student / parent category"><input maxLength={100} value={reviewForm.role} onChange={(e) => setReviewForm((v) => ({ ...v, role: e.target.value }))} className={inputClass} placeholder="e.g. Parent · Class 12" /></Field>
                                            </div>
                                            <Field label="Review text" required><textarea required rows={4} maxLength={2000} value={reviewForm.text} onChange={(e) => setReviewForm((v) => ({ ...v, text: e.target.value }))} className={inputClass} /></Field>
                                            {reviewError && <p role="alert" className="text-sm text-red-600">{reviewError}</p>}
                                            <button type="submit" disabled={savingReview} className="inline-flex items-center gap-2 bg-[#0F2744] text-white px-5 py-3 text-sm rounded-sm disabled:opacity-60">
                                                {savingReview ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                                {savingReview ? "Saving..." : "Save review"}
                                            </button>
                                        </form>
                                    )}

                                    {reviews.length === 0 ? <Empty>No reviews yet.</Empty> : reviews.map((r) => (
                                        <div key={r.id} data-testid={`admin-review-${r.id}`} className="bg-white border border-[#0F2744]/8 rounded-sm p-5 flex items-start justify-between gap-4">
                                            <div>
                                                <h3 className="font-serif text-xl text-[#0F2744]">{r.name} <span className="text-xs text-[#4A5568] font-sans">· {r.rating}/5</span></h3>
                                                <p className="text-sm text-[#0F2744] mt-1 italic">"{r.text}"</p>
                                                {r.role && <div className="text-[11px] tracking-[0.15em] uppercase text-[#4A5568] mt-2">{r.role}</div>}
                                            </div>
                                            <button onClick={() => deleteReview(r.id)} data-testid={`admin-delete-review-${r.id}`} className="text-red-600 hover:bg-red-50 rounded-sm p-2" aria-label={`Delete review by ${r.name}`}><Trash2 className="w-4 h-4" /></button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </>
    );
}

const inputClass = "mt-1.5 w-full border border-[#0F2744]/20 rounded-sm px-3 py-2.5 text-sm text-[#0F2744] focus:outline-none focus:ring-2 focus:ring-[#D4A93A]/50";
const Field = ({ label, required, wide, children }) => (
    <label className={wide ? "block md:col-span-2 text-xs tracking-[0.12em] uppercase font-semibold text-[#4A5568]" : "block text-xs tracking-[0.12em] uppercase font-semibold text-[#4A5568]"}>
        {label}{required ? " *" : ""}
        {children}
    </label>
);

const Stat = ({ label, value }) => (
    <div className="bg-white border border-[#0F2744]/8 rounded-sm p-5">
        <div className="text-xs tracking-[0.2em] uppercase text-[#4A5568] font-semibold">{label}</div>
        <div className="font-serif text-3xl text-[#0F2744] mt-1">{value}</div>
    </div>
);

const Empty = ({ children }) => <div className="text-center py-12 text-[#4A5568] bg-white border border-dashed border-[#0F2744]/15 rounded-sm">{children}</div>;

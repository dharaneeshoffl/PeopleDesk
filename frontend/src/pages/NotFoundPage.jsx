import { Link } from "react-router-dom";
export default function NotFoundPage() {
  return <div className="mx-auto max-w-lg py-24 text-center"><p className="text-sm font-bold tracking-widest text-teal-700">404 ERROR</p><h1 className="mt-3 text-4xl font-bold text-slate-950">Page not found</h1><p className="mt-3 text-sm text-slate-500">The page you requested doesn't exist or may have moved.</p><Link to="/" className="btn-primary mt-7">Back to dashboard</Link></div>;
}

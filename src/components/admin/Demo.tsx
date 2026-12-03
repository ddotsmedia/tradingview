import { Link } from "@/i18n/routing";
import { Icon } from "./icons";

// Banner shown while previewing sample data.
export function DemoBar({ href }: { href: string }) {
  return (
    <div className="ad-demo" role="status">
      <Icon name="system" size={18} />
      <span><b>Sample data preview.</b> These numbers are examples to show how the dashboard looks with real activity. Nothing is saved.</span>
      <Link href={href} className="ad-demo-x">Show real data</Link>
    </div>
  );
}

export function DemoToggle({ href, light }: { href: string; light?: boolean }) {
  return <Link href={href} className={light ? "btn btn-line btn-sm" : "ad-hero-btn"}><Icon name="dashboard" size={16} />Preview with sample data</Link>;
}
